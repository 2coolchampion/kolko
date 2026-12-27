import { execFile, type ChildProcess } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readlinkSync, renameSync, rmSync, symlinkSync, unlinkSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { compileProject, mapDiagnosticToNode, writeExportToDisk, type ExportResult } from '../compiler/exporter.ts';
import { dispatchAction } from '../kernel/actions.ts';
import { ONTOLOGY_IDS, seedCoreOntology } from '../kernel/ontology.ts';
import { check, conflict, missing, type V2Store } from '../kernel/store.ts';
import type { CompilerDiagnostic, EventPayload } from '../types.ts';

export interface LocalRunnerOptions {
  exportDir: string;
  distDir?: string;
  repoRoot?: string;
  onBundleReady?: (distDir: string) => void;
}
export interface RunnerStatus {
  runnerId: string;
  capabilities: string[];
  online: boolean;
  lastHeartbeat: number;
  busy: boolean;
}

const runnerId = '00000000-0000-4000-8000-000000000101';
const tscId = '00000000-0000-4000-8000-000000000102';
const viteId = '00000000-0000-4000-8000-000000000103';

function diagnosticsFor(output: string, result: ExportResult, cwd: string) {
  const diagnostics: CompilerDiagnostic[] = [];
  for (const text of output.split(/\r?\n/)) {
    const match = /^(?:(.+)\((\d+),(\d+)\): )?error (TS\d+): (.*)$/.exec(text);
    if (!match) {
      const previous = diagnostics.at(-1);
      if (previous) previous.message += '\n' + text;
      continue;
    }
    const [, file, row, col, code, message] = match;
    const filePath = file ? relative(cwd, resolve(cwd, file)).replaceAll('\\', '/') : '';
    const line = Number(row ?? 0);
    const block = mapDiagnosticToNode(result.sourceMap, filePath, line);
    diagnostics.push({ filePath, line, column: Number(col ?? 0), code: code!, message: message!,
      nodeId: block?.nodeId ?? null, symbolName: block?.symbolName ?? null });
  }
  return diagnostics.length ? diagnostics : [toolError('tsc', output)];
}

function toolError(code: string, message: string): CompilerDiagnostic {
  return { filePath: '', line: 0, column: 0, code, message, nodeId: null, symbolName: null };
}

export function createLocalRunner(store: V2Store, options: LocalRunnerOptions) {
  const root = resolve(options.repoRoot ?? join(import.meta.dirname, '../../../..'));
  const exportDir = resolve(options.exportDir);
  const distDir = resolve(options.distDir ?? join(exportDir, '../dist'));
  check([root, exportDir].every(path => path !== distDir && !path.startsWith(distDir + sep)), 'distDir');
  const locations = ['web', '', 'packages/v2', 'packages/server'].map(dir => join(root, dir, 'node_modules'));
  function locate(path: string) {
    return locations.map(dir => join(dir, path)).find(file => existsSync(file)) ?? missing('Missing local ' + path);
  }
  const modules = locations.find(dir => existsSync(dir)) ?? missing('Missing workspace dependencies');
  const capabilities = ['os:' + process.platform, 'node:' + process.versions.node, 'fs-write', 'shell:tsc', 'shell:vite'];
  function register(id: string, title: string, instanceOfId: string, capabilities: string[]) {
    const node = store.getNode(id);
    const parentId = ONTOLOGY_IDS.CoreOntology;
    if (!node) {
      dispatchAction(store, { type: 'CreateNode', id, title, payload: { capabilities }, instanceOfId, parentId });
      return;
    }
    if (!store.listLinks({ sourceId: parentId, targetId: id, predicate: 'contains' }).length) {
      dispatchAction(store, { type: 'CreateLink', sourceId: parentId, targetId: id, predicate: 'contains' });
    }
    if (JSON.stringify(node.payload.capabilities) !== JSON.stringify(capabilities)) {
      dispatchAction(store, { type: 'UpdatePayload', nodeId: id, payload: { capabilities } });
    }
  }
  function registerTools() {
    seedCoreOntology(store, [ONTOLOGY_IDS.Runner, ONTOLOGY_IDS.Verifier, runnerId, tscId, viteId]);
    register(runnerId, 'Local Runner', ONTOLOGY_IDS.Runner, capabilities);
    register(tscId, 'TypeScript', ONTOLOGY_IDS.Verifier, ['shell:tsc']);
    register(viteId, 'Vite build', ONTOLOGY_IDS.Verifier, ['shell:vite']);
  }
  registerTools();

  let closed = false;
  let active: ChildProcess | undefined;
  let job: ReturnType<typeof Promise.withResolvers<void>> | undefined;

  function checkIdle() {
    if (job) conflict('Runner busy');
    if (closed) conflict('Runner closed');
  }
  async function exclusive<T>(work: () => Promise<T>) {
    checkIdle();
    job = Promise.withResolvers<void>();
    try {
      registerTools();
      return await work();
    } finally {
      job.resolve();
      job = undefined;
    }
  }
  async function run(file: string, args: string[]) {
    if (closed) conflict('Runner closed');
    const result = await new Promise<{ ok: boolean; output: string }>(done => {
      active = execFile(file, args, { cwd: exportDir, env: { ...process.env, NODE_PATH: modules, NO_COLOR: '1' },
        maxBuffer: 16 * 1024 * 1024, timeout: 120000 }, (error, stdout, stderr) => {
        active = undefined;
        done({ ok: !error, output: [stdout, stderr].join('\n').trim() || error?.message || '' });
      });
    });
    if (closed) conflict('Runner closed');
    return result;
  }
  async function close() {
    closed = true;
    const child = active;
    if (child && !child.killed) {
      child.kill();
      const force = setTimeout(() => child.kill('SIGKILL'), 2000);
      child.once('close', () => clearTimeout(force));
    }
    await job?.promise;
  }
  function getStatus(): RunnerStatus {
    return { runnerId, online: !closed, capabilities: [...capabilities], lastHeartbeat: Date.now(), busy: !!job };
  }
  function exportProject(projectId: string) {
    checkIdle();
    return writeProject(projectId);
  }
  function writeProject(projectId: string) {
    const result = compileProject(store, projectId);
    writeExportToDisk(result, exportDir);
    const deps = join(exportDir, 'node_modules');
    if (lstatSync(deps, { throwIfNoEntry: false })?.isSymbolicLink() && resolve(exportDir, readlinkSync(deps)) !== modules) {
      unlinkSync(deps);
    }
    if (!lstatSync(deps, { throwIfNoEntry: false })) symlinkSync(modules, deps, 'dir');
    return result;
  }

  function record(eventType: EventPayload['eventType'], result: ExportResult, ok: boolean, diagnostics: CompilerDiagnostic[]) {
    const verifierId = eventType === 'build' ? viteId : tscId;
    const summary = `${eventType} ${ok ? 'passed' : 'failed'} at op ${result.opSeq}`;
    return dispatchAction(store, { type: 'RecordEvent', eventType, targetId: result.projectId, verifierId,
      opSeq: result.opSeq, status: ok ? 'valid' : 'invalid', summary, diagnostics }).result.id;
  }
  async function verify(projectId: string) {
    const exportResult = writeProject(projectId);
    const { ok, output } = await run(process.execPath, [locate('typescript/bin/tsc'),
      '--noEmit', '--pretty', 'false', '-p', join(exportDir, 'tsconfig.json')]);
    const diagnostics = ok ? [] : diagnosticsFor(output, exportResult, exportDir);
    const eventId = record('verification', exportResult, ok, diagnostics);
    return { ok, opSeq: exportResult.opSeq, diagnostics, eventId, exportResult };
  }

  async function build(projectId: string) {
    const verification = await verify(projectId);
    if (!verification.ok) return { ...verification, ok: false as const };
    const { exportResult, opSeq } = verification;
    function failure(message: string) {
      const diagnostics = [toolError('vite', message)];
      const eventId = record('build', exportResult, false, diagnostics);
      return { ok: false as const, diagnostics, opSeq, eventId, exportResult };
    }
    if (!Object.hasOwn(exportResult.files, 'vite.config.ts') && !Object.hasOwn(exportResult.files, 'index.html')) {
      return failure('No Vite entry point');
    }
    mkdirSync(dirname(distDir), { recursive: true });
    const staging = mkdtempSync(join(dirname(distDir), '.kolko-build-'));
    const outputDir = join(staging, 'bundle');
    try {
      const build = await run(process.execPath, [locate('vite/bin/vite.js'), 'build', '--outDir', outputDir]);
      if (!build.ok) return failure(build.output);
      if (!existsSync(join(outputDir, 'index.html'))) return failure('No index.html in Vite output');

      // Build alongside the active directory so failed builds cannot empty the live UI.
      const previous = join(staging, 'previous');
      if (existsSync(distDir)) renameSync(distDir, previous);
      let eventId: string;
      try {
        renameSync(outputDir, distDir);
        eventId = record('build', exportResult, true, []);
      } catch (error) {
        if (existsSync(distDir)) renameSync(distDir, outputDir);
        if (existsSync(previous)) renameSync(previous, distDir);
        throw error;
      }
      options.onBundleReady?.(distDir);
      return { ok: true as const, opSeq, distDir, eventId };
    } finally {
      rmSync(staging, { recursive: true, force: true });
    }
  }

  return {
    getStatus, exportProject, close,
    verifyProject: (projectId: string) => exclusive(() => verify(projectId)),
    buildAndReload: (projectId: string) => exclusive(() => build(projectId)),
  };
}
