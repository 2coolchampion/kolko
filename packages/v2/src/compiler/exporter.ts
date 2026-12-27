import { existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, renameSync,
  rmdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, posix, resolve, sep } from 'node:path';
import { check, conflict, missing, V2StoreError, type V2Store } from '../kernel/store.ts';
import { referencePattern, type CodeBlockPayload, type CodeModulePayload, type KolkoNode,
  type SourceMapEntry } from '../types.ts';

export type ExportResult = {
  projectId: string;
  opSeq: number;
  files: Record<string, string>;
  sourceMap: Record<string, SourceMapEntry[]>;
  warnings: string[];
};

export function mapDiagnosticToNode(sourceMap: ExportResult['sourceMap'], filePath: string, line: number) {
  return sourceMap[filePath]?.find(e => e.startLine <= line && line <= e.endLine) ?? null;
}

function normalizeLines(text: string) {
  return text.replace(/\r\n?/g, '\n');
}

function relativeImport(from: string, to: string) {
  const relative = posix.relative(posix.dirname(from), to).replace(/\.tsx?$/, '');
  return relative.startsWith('../') ? relative : './' + relative;
}

function modulesUnder(store: V2Store, projectId: string) {
  const project = store.getNode(projectId);
  if (!project || project.deleted_at !== null) missing('Unknown project');
  const pending = new Set([projectId]);
  const modules = [];
  for (const id of pending) {
    const node = store.getNode(id)!;
    const blocks = new Map<string, KolkoNode>();
    for (const link of store.listLinks({ sourceId: id })) {
      if (link.predicate !== 'contains' && link.predicate !== 'belongs_to_module') continue;
      const child = store.getNode(link.target_id)!;
      if (child.kind === 'code_block') blocks.set(child.id, child);
      else if (link.predicate === 'contains') pending.add(child.id);
    }
    if (node.kind === 'code_module') modules.push({ payload: node.payload as CodeModulePayload, blocks });
  }
  return modules;
}

export function compileProject(store: V2Store, projectId: string): ExportResult {
  const modules = modulesUnder(store, projectId);
  const owners = new Map<string, string>();
  for (const { payload, blocks } of modules) {
    for (const id of blocks.keys()) if (!owners.has(id)) owners.set(id, payload.filePath);
  }

  const files: ExportResult['files'] = Object.create(null);
  const sourceMap: ExportResult['sourceMap'] = Object.create(null);
  const warnings = new Set<string>();
  for (const { payload: { filePath, header, rawContent }, blocks } of modules) {
    if (Object.hasOwn(files, filePath)) conflict('Duplicate module path ' + filePath);
    const entries: SourceMapEntry[] = sourceMap[filePath] = [];
    if (!blocks.size && rawContent !== undefined) {
      files[filePath] = normalizeLines(rawContent);
      continue;
    }
    const imports = new Map<string, { types: Set<string>; values: Set<string> }>();
    const used = new Set([...blocks.values()].map(block => String(block.payload.symbolName)));
    const aliases = new Map<string, string>();
    function resolveReference(_: string, id: string) {
      const target = store.getNode(id);
      if (!target || target.deleted_at !== null) {
        warnings.add(`${filePath}: missing reference ${id}`);
        return `/* missing-ref:${id} */`;
      }
      if (target.kind !== 'code_block') return target.title;
      const { symbolName, blockKind, exported } = target.payload as CodeBlockPayload;
      if (blocks.has(id)) return symbolName;
      const owner = owners.get(id);
      if (!owner) {
        warnings.add(`${filePath}: reference ${id} (${symbolName}) is outside the project`);
        return symbolName;
      }
      if (!exported) warnings.add(`${filePath}: ${symbolName} (${id}) is not exported by ${owner}`);
      const existing = aliases.get(id);
      if (existing) return existing;
      let alias = symbolName;
      for (let suffix = 2; used.has(alias); suffix++) alias = symbolName + '_' + suffix;
      aliases.set(id, alias);
      used.add(alias);
      const type = blockKind === 'type' || blockKind === 'interface';
      const path = relativeImport(filePath, owner).replaceAll("'", "\\'");
      const group = imports.get(path) ?? { types: new Set<string>(), values: new Set<string>() };
      (type ? group.types : group.values).add(alias === symbolName ? symbolName : symbolName + ' as ' + alias);
      imports.set(path, group);
      return alias;
    }
    const chunks = [...blocks.values()].map(({ id, payload }) => {
      const { symbolName, template } = payload as CodeBlockPayload;
      return { nodeId: id, symbolName, code: normalizeLines(template.replace(referencePattern, resolveReference)) };
    });
    const lines: string[] = [];
    for (const path of [...imports.keys()].sort()) {
      const { types, values } = imports.get(path)!;
      if (values.size) lines.push(`import { ${[...values].sort().join(', ')} } from '${path}';`);
      if (types.size) lines.push(`import type { ${[...types].sort().join(', ')} } from '${path}';`);
    }
    let content = [header && normalizeLines(header), lines.join('\n')].filter(Boolean).join('\n');
    let line = content.split(/[\n\u2028\u2029]/).length;
    for (const { code, nodeId, symbolName } of chunks) {
      if (content || entries.length) {
        content += '\n\n';
        line += 2;
      }
      const startLine = line;
      content += code;
      line += code.split(/[\n\u2028\u2029]/).length - 1;
      const endLine = /[\n\u2028\u2029]$/.test(code) ? line - 1 : line;
      entries.push({ nodeId, symbolName, startLine, endLine });
    }
    files[filePath] = content && !content.endsWith('\n') ? content + '\n' : content;
  }
  return { projectId, opSeq: store.getCurrentOpSeq(), files, sourceMap, warnings: [...warnings] };
}

const sidecar = '.kolko-sourcemap.json';

function validatePaths(files: string[]) {
  const paths = new Set(files.map(file => file.toLowerCase()));
  check(paths.size === files.length && !paths.has(sidecar), 'duplicate export path');
  for (const file of files) {
    check(!/[\\:\0-\x1f]/.test(file) && file.split('/').every(part => part && part !== '.' && part !== '..' &&
      part.toLowerCase() !== 'node_modules'), 'export path');
    for (let parent = posix.dirname(file); parent !== '.'; parent = posix.dirname(parent)) {
      check(!paths.has(parent.toLowerCase()) && parent.toLowerCase() !== sidecar, 'conflicting export path');
    }
  }
}

function outputPath(root: string, file: string, removing?: Set<string>) {
  const path = resolve(root, file);
  check(path.startsWith(root + sep), 'export path');
  let current = root;
  for (const part of file.split('/')) {
    current = join(current, part);
    if (removing?.has(current)) break;
    const stat = lstatSync(current, { throwIfNoEntry: false });
    if (!stat) break;
    check(current === path ? stat.isFile() : stat.isDirectory(), 'export destination');
  }
  return path;
}

function previousFiles(manifest: string) {
  if (!existsSync(manifest)) return [];
  const text = readFileSync(manifest, 'utf8');
  let map: unknown;
  try { map = JSON.parse(text); }
  catch { throw new V2StoreError(400, 'invalid_input', 'Invalid export source map'); }
  check(map && typeof map === 'object' && !Array.isArray(map), 'export source map');
  for (const entries of Object.values(map)) {
    check(Array.isArray(entries) && entries.every(entry => entry && typeof entry.nodeId === 'string' &&
      typeof entry.symbolName === 'string' && Number.isSafeInteger(entry.startLine) &&
      Number.isSafeInteger(entry.endLine)), 'export source map');
  }
  const files = Object.keys(map);
  validatePaths(files);
  return files;
}

export function writeExportToDisk(result: ExportResult, targetDir: string) {
  mkdirSync(targetDir, { recursive: true });
  const root = realpathSync(targetDir);
  const manifest = outputPath(root, sidecar);
  const files = Object.keys(result.files);
  validatePaths(files);

  // Preflight both shapes before deleting anything. Only prune directories emptied by stale outputs.
  const stale = previousFiles(manifest).filter(file => !Object.hasOwn(result.files, file))
    .map(file => outputPath(root, file));
  const removing = new Set(stale);
  const parents = new Set<string>();
  for (const path of stale) {
    for (let parent = dirname(path); parent !== root; parent = dirname(parent)) parents.add(parent);
  }
  const deepestFirst = [...parents].sort((a, b) => b.length - a.length);
  for (const parent of deepestFirst) {
    if (existsSync(parent) && readdirSync(parent).every(name => removing.has(join(parent, name)))) removing.add(parent);
  }
  for (const file of files) outputPath(root, file, removing);
  const staging = mkdtempSync(join(root, '.kolko-export-'));
  try {
    const outputs = [...Object.entries(result.files), [sidecar, JSON.stringify(result.sourceMap, null, 2)] as const];
    for (const [file, text] of outputs) {
      const temp = join(staging, file);
      mkdirSync(dirname(temp), { recursive: true });
      writeFileSync(temp, text, { flag: 'wx' });
    }
    for (const path of stale) rmSync(path, { force: true });
    for (const parent of deepestFirst) {
      if (removing.has(parent) && !readdirSync(parent).length) rmdirSync(parent);
    }
    for (const [file] of outputs) {
      const path = join(root, file);
      mkdirSync(dirname(path), { recursive: true });
      renameSync(join(staging, file), path);
    }
  } finally { rmSync(staging, { recursive: true, force: true }); }
}
