import ts from 'typescript';
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { bootstrapV2Workspace, compileProject, createLocalRunner, dispatchAction, openV2Store,
  ONTOLOGY_IDS, seedSelfHostingProject, SELF_HOST_IDS as ids, SELF_HOST_PROJECT_ID as projectId } from '../src/index.ts';
import { graph, workspace } from './fixture.ts';

test('seed creates a single checkpoint and an editable declaration graph with clean one-way imports', () => {
  const { store } = graph();
  seedSelfHostingProject(store);
  const seq = store.getCurrentOpSeq();
  seedSelfHostingProject(store);
  expect(store.getCurrentOpSeq()).toBe(seq);
  expect(store.listCheckpoints()).toMatchObject([{ name: 'bootstrap-v2.0', op_seq: seq - 1,
    description: 'Initial self-hosting Kolko v2.0 snapshot' }]);
  expect(store.listLinks({ sourceId: projectId, predicate: 'instance_of' })[0]?.target_id).toBe(ONTOLOGY_IDS.System);
  expect(store.listLinks({ sourceId: ids.workspaceBannerBlock, predicate: 'realizes' })[0]?.target_id).toBe(ids.workspaceGoal);
  expect(store.listNodes().some(n => n.title === 'Orphans')).toBe(false);
  expect(store.getNode(ids.appBlock)?.payload.template).toContain('{{ref:' + ids.formatHeaderTitleBlock + '}}');
  const { files, sourceMap, warnings } = compileProject(store, projectId);
  expect(warnings).toEqual([]);
  expect(files['src/App.tsx']).toContain("import { formatHeaderTitle, formatOpBadge } from './branding';");
  expect(files['src/App.tsx']).toContain('formatHeaderTitle()');
  expect(files['src/components/CodeBlockEditor.tsx']).toMatch(/import type .* from '\.\.\/types';/);
  expect(files['src/main.tsx']).toContain("import { App } from './App';");
  for (const [path, content] of Object.entries(files)) {
    if (!path.startsWith('src/') || !/\.tsx?$/.test(path)) continue;
    expect(sourceMap[path]?.length).toBeGreaterThan(0);
    expect(content).not.toMatch(/\{\{ref:[\da-f-]+\}\}|(?:\/\/|\/\*)[^\n]*(?:kolko|missing-ref)/i);
  }
});

function liveAssets(dist: string) {
  const assets = join(dist, 'assets');
  const files = readdirSync(assets).sort();
  const html = readFileSync(join(dist, 'index.html'), 'utf8');
  const js = files.find(file => file.endsWith('.js'));
  expect(js).toBeDefined();
  expect(html).toContain('./assets/' + js);
  return { html, js: readFileSync(join(assets, js!), 'utf8'),
    assets: files.map(file => [file, readFileSync(join(assets, file))]) };
}

test('self-edit, verify, publish, reject broken code and restore the last checkpoint', async () => {
  const { dir, store } = graph();
  seedSelfHostingProject(store);
  const distDir = join(dir, 'dist');
  const runner = createLocalRunner(store, { exportDir: join(dir, 'export'), distDir });
  async function publish() {
    const seq = store.getCurrentOpSeq();
    const result = await runner.buildAndReload(projectId);
    if (!result.ok) throw new Error(JSON.stringify(result.diagnostics));
    expect(result.distDir).toBe(distDir);
    expect(store.listNodes({ kind: 'event' }).map(n => n.payload)).toEqual(expect.arrayContaining([
      expect.objectContaining({ eventType: 'verification', status: 'valid', opSeq: seq }),
      expect.objectContaining({ eventType: 'build', status: 'valid', opSeq: seq }),
    ]));
    return liveAssets(distDir);
  }
  const original = 'Kolko v2.0 — Self-Hosting Graph Studio';
  expect((await publish()).js).toContain(original);
  dispatchAction(store, { type: 'CreateCheckpoint', name: 'before-self-edit' });
  const caller = store.getNode(ids.appBlock)?.payload.template;
  dispatchAction(store, { type: 'RenameSymbol', nodeId: ids.formatHeaderTitleBlock, newName: 'formatStudioTitle' });
  const edited = 'Kolko v2.0 — Self-Edited Live!';
  const nodeId = ids.workspaceBannerBlock;
  dispatchAction(store, { type: 'UpdatePayload', nodeId,
    payload: { template: "export const WORKSPACE_BANNER = '" + edited + "';" } });
  expect(store.getNode(ids.appBlock)?.payload.template).toBe(caller);
  const app = compileProject(store, projectId).files['src/App.tsx'];
  expect(app).toContain("import { formatOpBadge, formatStudioTitle } from './branding';");
  expect(app).toContain('formatStudioTitle()');
  expect(app).not.toContain('formatHeaderTitle');
  const working = await publish();
  expect(working.js).toContain(edited);
  expect(working.js).not.toContain(original);

  const edit = dispatchAction(store, { type: 'UpdatePayload', nodeId,
    payload: { template: "export const WORKSPACE_BANNER: number = 'broken';" } });
  const failure = await runner.buildAndReload(projectId);
  expect(failure.ok).toBe(false);
  if (failure.ok) throw new Error('Invalid source was published');
  expect(failure.diagnostics).toContainEqual(expect.objectContaining({ code: 'TS2322', nodeId }));
  const reader = openV2Store(dir);
  try {
    expect(reader.getNode(failure.eventId)?.payload).toMatchObject({
      eventType: 'verification', status: 'invalid', opSeq: edit.op_seq, targetId: projectId,
    });
    expect(reader.getLatestDiagnostics(projectId)).toEqual(failure.diagnostics);
  } finally { reader.close(); }
  expect(liveAssets(distDir)).toEqual(working);

  dispatchAction(store, { type: 'RestoreCheckpoint', name: 'before-self-edit' });
  const restored = await publish();
  expect(restored.js).toContain(original);
  expect(restored.js).not.toContain(edited);
  expect(store.getLatestDiagnostics(projectId)).toEqual([]);
  expect(compileProject(store, projectId).files['src/App.tsx']).toContain('formatHeaderTitle()');
}, 90000);

test('restoring the bootstrap checkpoint still permits verification with the embedded runner', async () => {
  const { dir, store } = graph();
  seedSelfHostingProject(store);
  const runner = createLocalRunner(store, { exportDir: join(dir, 'export') });
  dispatchAction(store, { type: 'RestoreCheckpoint', name: 'bootstrap-v2.0' });
  const result = await runner.buildAndReload(projectId);
  expect(result.ok).toBe(true);
  expect(store.getNode(runner.getStatus().runnerId)?.title).toBe('Local Runner');
}, 30000);

test('first boot builds from SQLite and subsequent starts keep edits and the active bundle', async () => {
  const dataDir = workspace();
  const options = { dataDir, distDir: join(dataDir, 'live'), exportDir: join(dataDir, 'source') };
  const first = await bootstrapV2Workspace(options);
  let seq: number;
  try {
    expect(first.projectId).toBe(projectId);
    expect(liveAssets(options.distDir).js).toContain('Self-Hosting Graph Studio');
    expect(readFileSync(join(options.exportDir, '.kolko-sourcemap.json'), 'utf8')).toContain(ids.appBlock);
    seq = dispatchAction(first.store, { type: 'UpdatePayload', nodeId: ids.workspaceBannerBlock,
      payload: { template: 'export const WORKSPACE_BANNER: string = false;' } }).op_seq;
  } finally { await Promise.all([first.close(), first.close()]); }
  const restart = await bootstrapV2Workspace(options);
  try {
    expect(restart.store.getCurrentOpSeq()).toBe(seq);
    expect(restart.store.getNode(ids.workspaceBannerBlock)?.payload.template).toContain('false');
  } finally { await restart.close(); }
  await expect(bootstrapV2Workspace({ dataDir, seed: false })).rejects.toThrow(/bootstrap.*TS2322/i);
}, 30000);

// Exercise the generated React modules with the same dependencies as the local build.
function studio() {
  const { dir, store } = graph();
  seedSelfHostingProject(store);
  const exportDir = join(dir, 'export');
  const runner = createLocalRunner(store, { exportDir });
  const { files } = runner.exportProject(projectId);
  const output = join(exportDir, 'render');
  mkdirSync(join(output, 'components'), { recursive: true });
  writeFileSync(join(output, 'package.json'), '{"type":"commonjs"}');
  for (const [fileName, source] of Object.entries(files)) {
    if (!/^src\/.*\.tsx?$/.test(fileName)) continue;
    const { outputText } = ts.transpileModule(source, { fileName, compilerOptions: {
      target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX,
    } });
    writeFileSync(join(output, fileName.slice(4).replace(/\.tsx?$/, '.js')), outputText);
  }
  const load = createRequire(join(output, 'main.js'));
  const { createElement } = load('react');
  const { renderToStaticMarkup } = load('react-dom/server');
  function render(name: string, extra = {}): string {
    const state = { ...store.getStateSnapshot(), runner: runner.getStatus() };
    const nodes = new Map(state.nodes.map(node => [node.id, node]));
    const component = load('./components/' + name)[name];
    return renderToStaticMarkup(createElement(component, { state, nodes, projectId, pending: '', ...extra }));
  }
  return { store, render, computeNavProjection: load('./components/GraphNavigator').computeNavProjection };
}

test('fresh studio navigation has zero orphans and excludes links and events from indexes', () => {
  const { store, computeNavProjection, render } = studio();
  const link = store.listLinks()[0]!;
  dispatchAction(store, { type: 'CreateNode', kind: 'event', title: 'Build', payload: {
    isIndex: true, eventType: 'build', status: 'valid', summary: 'passed', opSeq: store.getCurrentOpSeq(),
  } });
  dispatchAction(store, { type: 'UpdatePayload', nodeId: link.id, payload: { isIndex: true } });
  const { roots, orphans } = computeNavProjection(store.listNodes());
  expect(orphans).toEqual([]);
  expect(roots).toHaveLength(3);
  expect(render('GraphNavigator')).toContain('aria-label="Orphans (0)"');
  const inspector = render('NodeInspector', { selected: store.getNode(link.id) });
  expect(inspector).not.toContain('RenameSymbol');
  expect(inspector).not.toContain('type="checkbox"');
  expect(inspector).toContain('<optgroup label="Links &amp; Events">');
});

test('editor groups repeated pills and keeps an unsaved draft while actions are pending', () => {
  const { store, render } = studio();
  const selected = store.getNode(ids.appBlock);
  const pill = '{{ref:' + ids.workspaceBannerBlock + '}}';
  const editor = render('CodeBlockEditor', { selected, draft: pill + pill, pending: 'verify' });
  expect(editor.match(/class="pill"/g)).toHaveLength(1);
  expect(editor).toContain('Unsaved');
  expect(editor).toMatch(/<button[^>]*disabled[^>]*>Save Template/);
});

test('runner distinguishes graph edits from events and renders unmapped build errors as text', () => {
  const { store, render } = studio();
  const opSeq = store.getCurrentOpSeq();
  dispatchAction(store, { type: 'RecordEvent', eventType: 'verification', status: 'valid',
    opSeq, targetId: projectId, summary: 'passed' });
  dispatchAction(store, { type: 'RecordEvent', eventType: 'build', status: 'invalid',
    opSeq, targetId: projectId, summary: 'failed', diagnostics: [
      { filePath: '', line: 0, column: 0, code: 'vite', message: 'build failed', nodeId: null, symbolName: null },
    ] });
  const result = render('RunnerControlBar');
  expect(result).toContain('tsc · Valid');
  expect(result).toContain('Build · Invalid');
  expect(result).toContain('<div class="invalid">vite');
  const edit = dispatchAction(store, { type: 'CreateNode', title: 'edit' });
  expect(render('RunnerControlBar')).toContain('tsc · Stale');
  dispatchAction(store, { type: 'UndoOp', op_seq: edit.op_seq });
  const history = render('SemanticHistoryBar');
  expect(history).toContain('Showing latest 100');
  expect(history).toContain('<small>op_seq ' + edit.op_seq + '</small>');
});
