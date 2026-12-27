import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { lstatSync, realpathSync } from 'node:fs';
import { createServer } from 'node:net';
import { basename, dirname, join, resolve, sep } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

interface CradleOptions {
  v1DataDir: string;
  repoRoot: string;
  port?: number;
  v2DataDir?: string;
  cliPath?: string;
}

export interface V2CradleStatus {
  status: 'stopped' | 'starting' | 'running' | 'error';
  url: string | null;
  port: number | null;
  dataDir: string;
  pid: number | null;
  error: string | null;
}

// Resolve existing ancestors too, before the CLI creates a new workspace.
function canonical(path: string): string {
  if (lstatSync(path, { throwIfNoEntry: false })) return realpathSync(path);
  return join(canonical(dirname(path)), basename(path));
}

function checkIsolation(v1DataDir: string, dataDir: string) {
  const unsafe = Error('Kolko v2 needs an isolated workspace outside the v1 database and blobs.');
  const protectedPath = (path: string) => path.split(sep).some(part => part === '.kolko-data' || part === 'kolko.db');
  if (protectedPath(dataDir)) throw unsafe;
  const v1 = canonical(resolve(v1DataDir));
  const v2 = canonical(dataDir);
  const blobs = canonical(join(v1, 'blobs'));
  if (v2 === v1 || v1.startsWith(v2 + sep) || protectedPath(v2) || (v2 + sep).startsWith(blobs + sep)) throw unsafe;
  const entry = (name: string) => lstatSync(join(v2, name), { throwIfNoEntry: false });
  const db = entry('kolko-v2.db');
  if (entry('kolko.db') || (db && (!db.isFile() || db.nlink > 1)) ||
      entry('dist')?.isSymbolicLink() || entry('export')?.isSymbolicLink()) throw unsafe;
}

function signalGroup(pid: number, signal: NodeJS.Signals | 0) {
  try { return process.kill(-pid, signal); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ESRCH') return false;
    throw error;
  }
}

async function freePort(preferred: number): Promise<number> {
  const probe = createServer().listen(preferred, '127.0.0.1');
  try {
    await once(probe, 'listening');
  } catch (error) {
    if (preferred && (error as NodeJS.ErrnoException).code === 'EADDRINUSE') return freePort(0);
    throw error;
  }
  const address = probe.address();
  await new Promise<void>(done => probe.close(() => done()));
  if (!address || typeof address === 'string') throw Error('Missing TCP port');
  return address.port;
}

async function waitForHealth(url: string, signal: AbortSignal) {
  const deadline = AbortSignal.any([signal, AbortSignal.timeout(45_000)]);
  while (!deadline.aborted) {
    try {
      const response = await fetch(url + '/api/v2/health', { signal: deadline, redirect: 'error' });
      const body = await response.json();
      if (response.ok && body && typeof body === 'object' && 'ok' in body && body.ok === true) return;
    } catch { /* The CLI may still be building or binding its port. */ }
    await sleep(100, undefined, { signal: deadline }).catch(() => {});
  }
  throw Error('Kolko v2 did not become healthy within 45 seconds');
}

export function createV2Cradle(options: CradleOptions) {
  const { repoRoot, v1DataDir } = options;
  const workspace = options.v2DataDir ?? process.env.KOLKO_V2_DATA_DIR;
  const dataDir = workspace ? resolve(workspace) : resolve(v1DataDir).split(sep).includes('.kolko-data')
    ? resolve(repoRoot, '.kolko-v2-sandbox')
    : resolve(v1DataDir, 'v2-workspace');
  const cliPath = options.cliPath ?? resolve(repoRoot, 'packages/v2/src/server/cli.ts');
  const stopped: V2CradleStatus = { status: 'stopped', url: null, port: null, dataDir, pid: null, error: null };
  let state = stopped;
  let starting: Promise<V2CradleStatus> | undefined;
  let stopping: Promise<V2CradleStatus> | undefined;
  let controller: AbortController | undefined;
  let terminate: (() => Promise<void>) | undefined;

  function getStatus() { return { ...state }; }

  async function start(preferred: number, startup: AbortController) {
    const { signal } = startup;
    let tail = '';
    function failure(error: unknown): V2CradleStatus {
      const message = error instanceof Error ? error.message : String(error);
      return { ...stopped, status: 'error', error: [message, tail.trim()].join('\n').trim() };
    }
    try {
      checkIsolation(v1DataDir, dataDir);
      const port = await freePort(preferred);
      signal.throwIfAborted();
      const url = 'http://127.0.0.1:' + port;
      const { KOLKO_DATA_DIR, ...env } = process.env;
      const child = spawn(process.execPath, [cliPath], {
        cwd: repoRoot, detached: true, stdio: ['ignore', 'pipe', 'pipe'],
        env: { ...env, KOLKO_V2_DATA_DIR: dataDir, KOLKO_V2_PORT: String(port) },
      });
      state = { ...state, port, pid: child.pid ?? null };
      for (const stream of [child.stdout, child.stderr]) {
        stream.setEncoding('utf8').on('data', chunk => { tail = (tail + chunk).slice(-4096); });
      }
      const closed = new Promise<void>(done => {
        child.once('error', error => {
          startup.abort(error);
          done();
        });
        child.once('exit', (code, exitSignal) => {
          startup.abort(Error('Kolko v2 exited with ' + (exitSignal ?? code)));
          if (state.status === 'running') {
            state = stopping ? stopped : failure(signal.reason);
            terminate = undefined;
          }
        });
        child.once('close', done);
      });
      terminate = async () => {
        const { pid } = child;
        if (pid === undefined) return;
        if (signalGroup(pid, 'SIGTERM')) {
          // A build can outlive the CLI and close its inherited pipes early.
          const deadline = performance.now() + 2000;
          while (signalGroup(pid, 0)) {
            if (performance.now() >= deadline) {
              signalGroup(pid, 'SIGKILL');
              break;
            }
            await sleep(50);
          }
        }
        await closed;
      };
      await waitForHealth(url, signal);
      signal.throwIfAborted();
      state = { ...state, status: 'running', url };
    } catch (error) {
      const reason = signal.reason ?? error;
      await terminate?.();
      terminate = undefined;
      state = stopping ? stopped : failure(reason);
    }
    return getStatus();
  }

  function launch({ port }: { port?: number } = {}): Promise<V2CradleStatus> {
    if (stopping) return stopping;
    if (starting) return starting;
    if (state.status === 'running') return Promise.resolve(getStatus());
    state = { ...stopped, status: 'starting' };
    controller = new AbortController();
    starting = start(port ?? options.port ?? Number(process.env.KOLKO_V2_PORT ?? 0), controller)
      .finally(() => { starting = undefined; });
    return starting;
  }

  function stop() {
    if (stopping) return stopping;
    controller?.abort();
    stopping = (async () => {
      await starting;
      await terminate?.();
      terminate = undefined;
      state = stopped;
      return getStatus();
    })().finally(() => { stopping = undefined; });
    return stopping;
  }

  return { getStatus, launch, stop };
}
