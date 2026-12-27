import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, posix, resolve, sep } from 'node:path';
import { check, conflict, missing, type V2Store } from '../kernel/store.ts';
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
      files[filePath] = rawContent;
      continue;
    }
    const imports = new Map<string, { types: Set<string>; values: Set<string> }>();
    function resolveReference(_: string, id: string) {
      const target = store.getNode(id);
      if (!target || target.deleted_at !== null) {
        warnings.add(`${filePath}: missing reference ${id}`);
        return `/* missing-ref:${id} */`;
      }
      if (target.kind !== 'code_block') return target.title;
      const { symbolName, blockKind } = target.payload as CodeBlockPayload;
      const owner = owners.get(id);
      if (owner && !blocks.has(id)) {
        const type = blockKind === 'type' || blockKind === 'interface';
        const path = relativeImport(filePath, owner).replaceAll("'", "\\'");
        const group = imports.get(path) ?? { types: new Set<string>(), values: new Set<string>() };
        (type ? group.types : group.values).add(symbolName);
        imports.set(path, group);
      }
      return symbolName;
    }
    const chunks = [...blocks.values()].map(({ id, payload }) => {
      const { symbolName, template } = payload as CodeBlockPayload;
      return { nodeId: id, symbolName, code: template.replace(referencePattern, resolveReference) };
    });
    const lines: string[] = [];
    for (const path of [...imports.keys()].sort()) {
      const { types, values } = imports.get(path)!;
      if (values.size) lines.push(`import { ${[...values].sort().join(', ')} } from '${path}';`);
      if (types.size) lines.push(`import type { ${[...types].sort().join(', ')} } from '${path}';`);
    }
    let content = [header, lines.join('\n')].filter(Boolean).join('\n');
    let line = content.split(/\r\n|[\r\n\u2028\u2029]/).length;
    for (const { code, nodeId, symbolName } of chunks) {
      if (content || entries.length) {
        content += '\n\n';
        line += 2;
      }
      const startLine = line;
      content += code;
      line += code.split(/\r\n|[\r\n\u2028\u2029]/).length - 1;
      const endLine = /[\r\n\u2028\u2029]$/.test(code) ? line - 1 : line;
      entries.push({ nodeId, symbolName, startLine, endLine });
    }
    files[filePath] = content && !content.endsWith('\n') ? content + '\n' : content;
  }
  return { projectId, opSeq: store.getCurrentOpSeq(), files, sourceMap, warnings: [...warnings] };
}

const sidecar = '.kolko-sourcemap.json';

function outputPath(root: string, file: string) {
  const segments = file.split('/');
  check(!/[\\:\0-\x1f]/.test(file) && segments.every(part => part && part !== '.' && part !== '..' &&
    part.toLowerCase() !== 'node_modules'), 'export path');
  const path = resolve(root, file);
  check(path.startsWith(root + sep), 'export path');
  let current = root;
  for (const part of segments) {
    current = join(current, part);
    const stat = lstatSync(current, { throwIfNoEntry: false });
    if (stat) check(current === path ? stat.isFile() : stat.isDirectory(), 'export destination');
  }
  return path;
}

export function writeExportToDisk(result: ExportResult, targetDir: string) {
  mkdirSync(targetDir, { recursive: true });
  const root = realpathSync(targetDir);
  const manifest = outputPath(root, sidecar);
  const files = Object.keys(result.files);
  const paths = new Set(files.map(file => file.toLowerCase()));
  check(paths.size === files.length && !paths.has(sidecar), 'duplicate export path');
  for (const file of files) {
    outputPath(root, file);
    let parent = posix.dirname(file);
    while (parent !== '.') {
      check(!paths.has(parent.toLowerCase()) && parent !== sidecar, 'conflicting export path');
      parent = posix.dirname(parent);
    }
  }

  // Only previously exported paths belong to us. Leave dependencies and unrelated files alone.
  const prior = existsSync(manifest) ? Object.keys(JSON.parse(readFileSync(manifest, 'utf8'))) : [];
  const stale = prior.filter(file => !Object.hasOwn(result.files, file)).map(file => outputPath(root, file));
  const staging = mkdtempSync(join(root, '.kolko-export-'));
  try {
    const outputs = [...Object.entries(result.files), [sidecar, JSON.stringify(result.sourceMap, null, 2)] as const];
    for (const [file, text] of outputs) {
      const temp = join(staging, file);
      mkdirSync(dirname(temp), { recursive: true });
      writeFileSync(temp, text, { flag: 'wx' });
    }
    for (const path of stale) rmSync(path, { force: true });
    for (const [file] of outputs) {
      const path = join(root, file);
      mkdirSync(dirname(path), { recursive: true });
      renameSync(join(staging, file), path);
    }
  } finally { rmSync(staging, { recursive: true, force: true }); }
}
