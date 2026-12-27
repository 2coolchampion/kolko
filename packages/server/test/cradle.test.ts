import { once } from 'node:events';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { request, type IncomingMessage } from 'node:http';
import { createServer as tcpServer, Server } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { duplexPair } from 'node:stream';
import { json } from 'node:stream/consumers';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { createServer } from '../src/http.ts';
import { createV2Cradle } from '../src/v2-cradle.ts';

let dir: string, cliPath: string, cradle: ReturnType<typeof createV2Cradle>;
let occupied: Server, busyPort: number;

beforeEach(async () => {
  dir = mkdtempSync(join(tmpdir(), 'kolko-cradle-'));
  cliPath = join(dir, 'mock cli.mjs');
  vi.stubEnv('KOLKO_V2_DATA_DIR', undefined);
  occupied = tcpServer().listen(0, '127.0.0.1');
  try {
    await once(occupied, 'listening');
    const address = occupied.address();
    if (!address || typeof address === 'string') throw Error('Missing TCP port');
    busyPort = address.port;
    writeFileSync(cliPath, `
      import { createServer } from 'node:http';
      createServer((req, res) => res.end(JSON.stringify({
        ok: req.url === '/api/v2/health', dir: process.env.KOLKO_V2_DATA_DIR,
      }))).listen(Number(process.env.KOLKO_V2_PORT), '127.0.0.1');
    `);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EPERM') throw error;
    // Keep spawning and stopping real children when the sandbox blocks TCP.
    busyPort = 43210;
    let next = busyPort + 1;
    vi.spyOn(Server.prototype, 'listen').mockImplementation(function (this: Server, preferred: unknown) {
      const port = next++;
      this.address = () => ({ address: '127.0.0.1', port, family: 'IPv4' });
      process.nextTick(() => {
        if (preferred === busyPort) this.emit('error', Object.assign(Error(), { code: 'EADDRINUSE' }));
        else this.emit('listening');
      });
      return this;
    });
    writeFileSync(cliPath, `
      import { writeFileSync } from 'node:fs';
      writeFileSync(process.env.KOLKO_V2_PORT, process.env.KOLKO_V2_DATA_DIR);
      setInterval(() => {}, 1000);
    `);
    vi.stubGlobal('fetch', async (url: string) => {
      const { port, pathname } = new URL(url);
      return Response.json({ ok: pathname === '/api/v2/health', dir: readFileSync(join(dir, port), 'utf8') });
    });
  }
  cradle = createV2Cradle({ v1DataDir: dir, repoRoot: dir, cliPath, port: 0 });
});

afterEach(async () => {
  occupied.close();
  await cradle?.stop();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  rmSync(dir, { recursive: true, force: true });
});

test('concurrent and repeated launches share one healthy, isolated process until stop', async () => {
  const dataDir = join(dir, 'v2-workspace');
  const stopped = { status: 'stopped', url: null, port: null, pid: null, error: null, dataDir };
  expect(cradle.getStatus()).toEqual(stopped);
  const starting = cradle.launch();
  expect(cradle.getStatus().status).toBe('starting');
  const [first, second] = await Promise.all([starting, cradle.launch()]);
  expect(first).toEqual({ status: 'running', url: 'http://127.0.0.1:' + first.port,
    port: expect.any(Number), dataDir, pid: expect.any(Number), error: null });
  expect(second).toEqual(first);
  expect(await cradle.launch()).toEqual(first);
  expect(await (await fetch(first.url + '/api/v2/health')).json()).toEqual({ ok: true, dir: dataDir });
  expect(await cradle.stop()).toEqual(stopped);
  expect(() => process.kill(first.pid!, 0)).toThrow(/ESRCH/);
});

test('a personal v1 workspace defaults to the separate repo sandbox', () => {
  for (const v1DataDir of [join(dir, '.kolko-data'), join(dir, '.kolko-data', 'nested')]) {
    const personal = createV2Cradle({ v1DataDir, repoRoot: dir, cliPath });
    expect(personal.getStatus().dataDir).toBe(join(dir, '.kolko-v2-sandbox'));
  }
});

test('rejects a v2 override inside personal data, including through a symlink', async () => {
  const personal = join(dir, '.kolko-data');
  const alias = join(dir, 'alias');
  mkdirSync(personal);
  symlinkSync(personal, alias);
  for (const path of [personal, alias]) {
    vi.stubEnv('KOLKO_V2_DATA_DIR', join(path, 'sub'));
    cradle = createV2Cradle({ v1DataDir: dir, repoRoot: dir, cliPath });
    expect(await cradle.launch()).toMatchObject({ status: 'error', pid: null, error: expect.stringMatching(/isolated/) });
  }
});

test('rejects v1 storage and aliases before spawning', async () => {
  const db = join(dir, 'kolko.db');
  writeFileSync(db, 'v1');
  symlinkSync(dir, join(dir, 'alias'));
  const linked = join(dir, 'linked');
  mkdirSync(linked);
  symlinkSync(db, join(linked, 'kolko-v2.db'));
  for (const v2DataDir of [dir, db, linked, join(dir, 'blobs', 'v2'), join(dir, 'alias'), join(dir, 'alias/blobs/v2')]) {
    const unsafe = createV2Cradle({ v1DataDir: dir, repoRoot: dir, cliPath, v2DataDir });
    try {
      expect(await unsafe.launch()).toMatchObject({ status: 'error', pid: null, error: expect.stringMatching(/isolated/) });
    } finally { await unsafe.stop(); }
  }
  expect(readFileSync(db, 'utf8')).toBe('v1');
});

test('a busy requested port falls back to a free port', async () => {
  const result = await cradle.launch({ port: busyPort });
  expect(result.status).toBe('running');
  expect(result.port).not.toBe(busyPort);
});

test('stop reaps even a child that ignores SIGTERM', async () => {
  writeFileSync(cliPath, "process.on('SIGTERM', () => {});\n" + readFileSync(cliPath, 'utf8'));
  const { pid } = await cradle.launch();
  expect(pid).toBeTruthy();
  expect((await cradle.stop()).status).toBe('stopped');
  expect(() => process.kill(pid!, 0)).toThrow(/ESRCH/);
});

test('a missing CLI or working directory reports a prompt launch error', async () => {
  const missing = join(dir, 'missing');
  for (const options of [{ cliPath: missing, repoRoot: dir }, { cliPath, repoRoot: missing }]) {
    cradle = createV2Cradle({ v1DataDir: dir, ...options });
    expect(await cradle.launch()).toMatchObject({
      status: 'error', pid: null, error: expect.stringMatching(/MODULE_NOT_FOUND|ENOENT/),
    });
  }
}, 2000);

test('startup failures preserve recent diagnostics and can be retried', async () => {
  const script = readFileSync(cliPath);
  writeFileSync(cliPath, "console.error('bootstrap failed'); process.exitCode = 1;");
  const failed = await cradle.launch();
  expect(failed).toMatchObject({ status: 'error', error: expect.stringContaining('bootstrap failed'), pid: null });
  writeFileSync(cliPath, script);
  expect((await cradle.launch()).status).toBe('running');
});

test('stopping during bootstrap kills a stubborn build process even after the CLI exits', async () => {
  writeFileSync(cliPath, `
    import { spawn } from 'node:child_process';
    spawn(process.execPath, ['-e', \`
      process.on('SIGTERM', () => {});
      require('node:fs').writeFileSync('build.pid', String(process.pid));
      setTimeout(() => {}, 10000);
    \`], { stdio: 'ignore' });
  `);
  const pending = cradle.launch();
  const pid = await vi.waitFor(() => {
    const pid = Number(readFileSync(join(dir, 'build.pid'), 'utf8'));
    if (!Number.isInteger(pid) || pid <= 0) throw Error('Waiting for build PID');
    return pid;
  });
  try {
    await cradle.stop();
    expect((await pending).status).toBe('stopped');
    await vi.waitFor(() => expect(() => process.kill(pid, 0)).toThrow(/ESRCH/));
  } catch (failure) {
    try { process.kill(pid, 'SIGKILL'); }
    catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ESRCH') throw error; }
    throw failure;
  }
});

test('stopping a pending launch cancels it and leaves no process', async () => {
  writeFileSync(cliPath, 'setInterval(() => {}, 1000);');
  const pending = cradle.launch();
  const pid = await vi.waitFor(() => {
    const pid = cradle.getStatus().pid;
    if (!pid) throw Error('Waiting for CLI');
    return pid;
  });
  await Promise.all([cradle.stop(), cradle.stop()]);
  expect((await pending).status).toBe('stopped');
  expect(() => process.kill(pid, 0)).toThrow(/ESRCH/);
});

test('only local requests can control v2, and closing v1 reaps its child', async () => {
  const app = createServer({ dataDir: dir, v2Cradle: cradle });
  async function send(action: string, origin?: string, host = '127.0.0.1:5173') {
    const response = await new Promise<IncomingMessage>((resolve, reject) => {
      request({
        path: '/api/bootstrap/v2/' + action, method: action === 'status' ? 'GET' : 'POST',
        headers: { host, ...(origin && { origin }) },
        createConnection() {
          const [client, server] = duplexPair();
          app.server.emit('connection', server);
          return client;
        },
      }, resolve).on('error', reject).end();
    });
    return { code: response.statusCode, data: await json(response) };
  }

  try {
    expect(await send('status')).toEqual({ code: 200, data: cradle.getStatus() });
    expect((await send('launch', 'http://example.org')).code).toBe(403);
    expect((await send('launch', 'https://127.0.0.1:5173')).code).toBe(403);
    expect((await send('launch', 'http://example.org', 'example.org')).code).toBe(403);
    expect(cradle.getStatus().status).toBe('stopped');
    expect(await send('launch', 'http://127.0.0.1:5173')).toMatchObject({ code: 200, data: { status: 'running' } });
    expect((await send('stop', 'http://127.0.0.1:8888')).code).toBe(403);
    expect(await send('stop')).toMatchObject({ code: 200, data: { status: 'stopped' } });
    expect(await send('launch')).toMatchObject({ code: 200, data: { status: 'running' } });
  } finally {
    const { pid } = cradle.getStatus();
    await Promise.all([app.close(), app.close()]);
    expect(cradle.getStatus().status).toBe('stopped');
    if (pid) expect(() => process.kill(pid, 0)).toThrow(/ESRCH/);
  }
});

test('unexpected child exit clears the link and permits a fresh launch', async () => {
  const { pid } = await cradle.launch();
  process.kill(pid!, 'SIGKILL');
  await vi.waitFor(() => expect(cradle.getStatus()).toMatchObject({
    status: 'error', pid: null, url: null, port: null, error: expect.stringContaining('SIGKILL'),
  }));
  expect((await cradle.launch()).status).toBe('running');
});
