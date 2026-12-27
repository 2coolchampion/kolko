import { existsSync, mkdirSync, readFileSync, realpathSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { ONTOLOGY_IDS, compileProject, createLocalRunner, dispatchAction, mapDiagnosticToNode,
  openV2Store, writeExportToDisk } from '../src/index.ts';
import { graph } from './fixture.ts';

function project() {
  const g = graph();
  const id = g.thing('Project');
  const src = g.thing('Source', id);
  const main = g.module(src, 'src/main.ts');
  const lib = g.module(src, 'src/format.ts');
  g.module(id, 'tsconfig.json', '{"compilerOptions":{"strict":true,"types":[],"skipLibCheck":true},"include":["src"]}');
  const format = g.block(lib, 'format', 'export function format(value: string) {\n  return value;\n}', 'function');
  const caller = g.block(main, 'title', `export const title = {{ref:${format}}}("Hi");`);
  return { ...g, id, src, main, lib, format, caller };
}

test('UUID references follow a rename and a cross-folder move, with exact line ranges', () => {
  const { store, id, main, src, module, block, format, caller } = project();
  const other = module(src, 'shared/tools.tsx');
  const type = block(other, 'Label', 'export type Label = string;', 'type');
  const before = store.getCurrentOpSeq();
  const initial = compileProject(store, id);
  expect(store.getCurrentOpSeq()).toBe(before);
  expect(initial.files['src/main.ts']).toContain("import { format } from './format';");
  expect(mapDiagnosticToNode(initial.sourceMap, 'src/format.ts', 3)).toEqual({
    nodeId: format, symbolName: 'format', startLine: 1, endLine: 3,
  });
  dispatchAction(store, { type: 'RenameSymbol', nodeId: format, newName: 'render' });
  dispatchAction(store, { type: 'MoveNode', nodeId: format, toParentId: other, predicate: 'belongs_to_module' });
  dispatchAction(store, { type: 'UpdatePayload', nodeId: main, payload: { header: '// First\n// Second' } });
  const template = `export const title: {{ref:${type}}} = {{ref:${format}}}({{ref:${format}}}("Hi"));`;
  dispatchAction(store, { type: 'UpdatePayload', nodeId: caller, payload: { template } });
  const result = compileProject(store, id);
  const code = result.files['src/main.ts']!;
  expect(code).toContain("import type { Label } from '../shared/tools';");
  expect(code.match(/import \{ render \}/g)).toHaveLength(1);
  expect(code).toContain('export const title: Label = render(render("Hi"));');
  expect(code).not.toMatch(/kolko|ref:|format/i);
  expect(result.files['shared/tools.tsx']).toContain('export function render(');
  expect(mapDiagnosticToNode(result.sourceMap, 'src/main.ts', code.split('\n').indexOf('export const title: Label = render(render("Hi"));') + 1)?.nodeId).toBe(caller);
  expect(mapDiagnosticToNode(result.sourceMap, 'src/main.ts', 1)).toBeNull();
  dispatchAction(store, { type: 'DeleteNode', nodeId: format });
  const broken = compileProject(store, id);
  expect(broken.warnings.join()).toContain(format);
  expect(broken.files['src/main.ts']).toContain('/* missing-ref:' + format + ' */');
});

test('sidecar tracks stale files and export cannot write outside its directory via symlinks or traversal', () => {
  const { dir, store, id, lib, format } = project();
  const out = join(dir, 'out');
  mkdirSync(out);
  symlinkSync(dir, join(out, 'node_modules'));
  symlinkSync(dir, join(out, 'outside'));
  writeFileSync(join(dir, 'safe'), 'original');
  const result = compileProject(store, id);
  writeExportToDisk(result, out);
  const map = JSON.parse(readFileSync(join(out, '.kolko-sourcemap.json'), 'utf8'));
  expect(mapDiagnosticToNode(map, 'src/format.ts', 2)?.nodeId).toBe(format);
  for (const path of ['../safe', '/safe', 'x/../safe', 'x//safe', 'node_modules/safe', 'outside/safe', 'x\\..\\safe']) {
    expect(() => writeExportToDisk({ ...result, files: { [path]: 'bad' } }, out)).toThrow();
  }
  expect(readFileSync(join(dir, 'safe'), 'utf8')).toBe('original');
  dispatchAction(store, { type: 'DeleteNode', nodeId: lib });
  writeExportToDisk(compileProject(store, id), out);
  expect(existsSync(join(out, 'src/format.ts'))).toBe(false);
  expect(existsSync(join(out, 'node_modules/safe'))).toBe(true);
});

test('local tsc checks exported files and pins each mapped error to the graph revision durably', async () => {
  const { dir, store, id, caller } = project();
  const options = { exportDir: join(dir, 'out') };
  const runner = createLocalRunner(store, options);
  const seq = store.getCurrentOpSeq();
  const duplicate = createLocalRunner(store, options);
  expect(duplicate.getStatus().runnerId).toBe(runner.getStatus().runnerId);
  expect(store.getCurrentOpSeq()).toBe(seq);
  const valid = await runner.verifyProject(id);
  expect(valid.diagnostics).toEqual([]);
  expect(valid.ok).toBe(true);
  expect(valid.opSeq).toBe(seq);
  const edit = dispatchAction(store, { type: 'UpdatePayload', nodeId: caller,
    payload: { template: 'export const title: number = "broken";\nconst count: boolean = 0;' } });
  const result = await runner.verifyProject(id);
  expect(result.ok).toBe(false);
  expect(result.diagnostics).toMatchObject([
    { filePath: 'src/main.ts', line: 1, code: 'TS2322', nodeId: caller, symbolName: 'title' },
    { filePath: 'src/main.ts', line: 2, code: 'TS2322', nodeId: caller },
  ]);
  const reader = openV2Store(dir);
  try {
    expect(reader.getLatestDiagnostics(id)).toEqual(result.diagnostics);
    expect(reader.getNodeDetail(caller)?.verificationEvents).toMatchObject([{ id: result.eventId,
      payload: { eventType: 'verification', status: 'invalid', opSeq: edit.op_seq, targetId: id } }]);
  } finally { reader.close(); }
}, 20000);

test('Vite only publishes a complete build and keeps the last working UI after either gate fails', async () => {
  const { dir, store, id, module, caller } = project();
  const index = module(id, 'index.html', '<p>Works</p><script type="module" src="/src/main.ts"></script>');
  const distDir = join(dir, 'live');
  const bundles: string[] = [];
  const runner = createLocalRunner(store, { exportDir: join(dir, 'export'), distDir,
    onBundleReady: path => bundles.push(path) });
  const result = await runner.buildAndReload(id);
  expect(result).toMatchObject({ ok: true, distDir });
  expect(store.getNode(result.eventId)?.payload.eventType).toBe('build');
  const page = () => readFileSync(join(distDir, 'index.html'), 'utf8');
  expect(page()).toContain('Works');
  dispatchAction(store, { type: 'UpdatePayload', nodeId: index,
    payload: { rawContent: '<script type="module" src="/missing.ts"></script>' } });
  expect((await runner.buildAndReload(id)).ok).toBe(false);
  dispatchAction(store, { type: 'UpdatePayload', nodeId: caller, payload: { template: 'const x: number = false;' } });
  expect((await runner.buildAndReload(id)).ok).toBe(false);
  expect(page()).toContain('Works');
  expect(bundles).toEqual([distDir]);
}, 30000);

test('multiple parents, mixed predicates, raw content and self-references preserve block order and line ranges', () => {
  const { store, thing, module, block } = graph();
  const id = thing('Project');
  const folder = thing('Folder', id);
  const mod = module(folder, 'src/test.ts');
  dispatchAction(store, { type: 'CreateLink', sourceId: id, targetId: mod, predicate: 'contains' });
  const first = block(mod, 'say', '');
  const second = dispatchAction(store, { type: 'CreateNode', kind: 'code_block', title: 'value', parentId: mod, orderIndex: 2,
    payload: { template: 'const value = 2;\n', exported: false, symbolName: 'value', blockKind: 'const' } }).result.id;
  dispatchAction(store, { type: 'UpdatePayload', nodeId: first,
    payload: { template: `export const {{ref:${first}}} =\r\n  "{{ref:${folder}}}";` } });
  module(id, 'style.css', 'p {}');
  const result = compileProject(store, id);
  expect(result.files['style.css']).toBe('p {}');
  expect(result.files['src/test.ts']).toBe('export const say =\n  "Folder";\n\nconst value = 2;\n');
  expect(result.sourceMap['src/test.ts']).toMatchObject([
    { nodeId: first, startLine: 1, endLine: 2 }, { nodeId: second, startLine: 4, endLine: 4 },
  ]);
});

test('verification repairs deleted infrastructure and a stale dependency symlink', async () => {
  const { dir, store, id } = project();
  const exportDir = join(dir, 'out');
  const runner = createLocalRunner(store, { exportDir });
  mkdirSync(exportDir);
  symlinkSync(dir, join(exportDir, 'node_modules'));
  const tools = store.listNodes().filter(n => ['TypeScript', 'Local Runner', 'Vite build'].includes(n.title));
  expect(tools).toHaveLength(3);
  for (const node of tools) dispatchAction(store, { type: 'DeleteNode', nodeId: node.id });
  dispatchAction(store, { type: 'DeleteNode', nodeId: ONTOLOGY_IDS.CoreOntology });
  const result = await runner.verifyProject(id);
  expect(result.ok).toBe(true);
  for (const node of tools) expect(store.getNode(node.id)).toMatchObject({ deleted_at: null, contains_parent_count: 1 });
  expect(realpathSync(join(exportDir, 'node_modules'))).not.toBe(realpathSync(dir));
}, 20000);

test('busy and closing runners never re-register tools or record a cancelled build', async () => {
  const { dir, store, id } = project();
  const runner = createLocalRunner(store, { exportDir: join(dir, 'out') });
  const build = runner.buildAndReload(id);
  dispatchAction(store, { type: 'DeleteNode', nodeId: runner.getStatus().runnerId });
  const seq = store.getCurrentOpSeq();
  await expect(runner.verifyProject(id)).rejects.toThrow('Runner busy');
  await expect(runner.buildAndReload(id)).rejects.toThrow('Runner busy');
  const cancelled = expect(build).rejects.toThrow('Runner closed');
  await runner.close();
  await cancelled;
  expect(runner.getStatus()).toMatchObject({ online: false, busy: false });
  expect(store.getCurrentOpSeq()).toBe(seq);
});

test('tsc resolves repeated UUIDs with duplicate imported and local symbol names', async () => {
  const { dir, store, id, src, main, module, block, caller, format } = project();
  const other = block(module(src, 'src/other.ts'), 'format', 'export const format = (n: number) => n;');
  block(main, 'format', 'export function format() { return true; }', 'function');
  const template = `export const title = [{{ref:${format}}}("a"), {{ref:${other}}}(1), {{ref:${format}}}("b"), format()];`;
  dispatchAction(store, { type: 'UpdatePayload', nodeId: caller, payload: { template } });
  const result = await createLocalRunner(store, { exportDir: join(dir, 'out') }).verifyProject(id);
  expect(result.diagnostics).toEqual([]);
  expect(result.exportResult.files['src/main.ts']).toContain('format_2("a"), format_3(1), format_2("b"), format()');
}, 20000);

test('export warns about unowned and private references and normalizes line endings before mapping', () => {
  const { store, id, main, caller, format, block, thing } = project();
  const outside = block(thing('Not in project'), 'outside', 'const outside = 0;');
  dispatchAction(store, { type: 'UpdatePayload', nodeId: format, payload: { exported: false } });
  dispatchAction(store, { type: 'UpdatePayload', nodeId: main, payload: { header: '// header\r' } });
  dispatchAction(store, { type: 'UpdatePayload', nodeId: caller,
    payload: { template: `const title =\r\n {{ref:${format}}}({{ref:${outside}}});\r` } });
  const { files, sourceMap, warnings } = compileProject(store, id);
  expect(warnings.join()).toContain(outside);
  expect(warnings.join()).toContain(format);
  expect(files['src/main.ts']).not.toContain('\r');
  expect(sourceMap['src/main.ts']).toMatchObject([{ startLine: 5, endLine: 6 }]);
});

test('export switches a managed path between a file and directory without removing unrelated files', () => {
  const { dir, store, id, module } = project();
  const out = join(dir, 'out');
  const nodeId = module(id, 'entry.ts', 'export {};');
  const write = () => writeExportToDisk(compileProject(store, id), out);
  const rename = (newName: string) => dispatchAction(store, { type: 'RenameSymbol', nodeId, newName });
  write();
  rename('entry.ts/deep/index.ts');
  write();
  expect(readFileSync(join(out, 'entry.ts/deep/index.ts'), 'utf8')).toBe('export {};');
  rename('entry.ts');
  write();
  expect(readFileSync(join(out, 'entry.ts'), 'utf8')).toBe('export {};');
  rename('entry.ts/index.ts');
  write();
  writeFileSync(join(out, 'entry.ts/keep'), 'mine');
  rename('entry.ts');
  expect(write).toThrow('Invalid export destination');
  expect(readFileSync(join(out, 'entry.ts/keep'), 'utf8')).toBe('mine');
});

test('export rejects case variants of the reserved parent and malformed sidecars as input errors', () => {
  const { dir, store, id } = project();
  const out = join(dir, 'out');
  const result = compileProject(store, id);
  const invalid = expect.objectContaining({ status: 400, code: 'invalid_input' });
  expect(() => writeExportToDisk({ ...result, files: { '.KOLKO-SOURCEMAP.JSON/main.ts': '' } }, out)).toThrow(invalid);
  for (const json of ['{', 'null', '[]', '{"file":"wrong"}', '{"file":[null]}', '{"../escape":[]}']) {
    writeFileSync(join(out, '.kolko-sourcemap.json'), json);
    expect(() => writeExportToDisk(result, out)).toThrow(invalid);
  }
});

test('verification retains diagnostics without linking to a block deleted while tsc runs', async () => {
  const { dir, store, id, caller } = project();
  const runner = createLocalRunner(store, { exportDir: join(dir, 'out') });
  dispatchAction(store, { type: 'UpdatePayload', nodeId: caller, payload: { template: 'const x: number = false;' } });
  const checking = runner.verifyProject(id);
  dispatchAction(store, { type: 'DeleteNode', nodeId: caller });
  const result = await checking;
  expect(result.diagnostics).toMatchObject([{ nodeId: caller, code: 'TS2322' }]);
  expect(store.listLinks({ sourceId: result.eventId, predicate: 'targets' })).toMatchObject([{ target_id: id }]);
}, 20000);
