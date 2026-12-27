import { block, ref, SELF_HOST_IDS as ids, type SeedModule } from './model.ts';
import { styles } from './styles.ts';

export const infrastructure: SeedModule[] = [
  { id: ids.packageModule, payload: { filePath: 'package.json', language: 'json',
    rawContent: JSON.stringify({ name: 'kolko-studio', private: true, type: 'module',
      dependencies: { react: '^19', 'react-dom': '^19' } }, null, 2) } },
  { id: ids.tsconfigModule, payload: { filePath: 'tsconfig.json', language: 'json',
    rawContent: JSON.stringify({ compilerOptions: { strict: true, jsx: 'react-jsx', module: 'ESNext',
      moduleResolution: 'bundler', noEmit: true, target: 'ES2022', lib: ['ES2022', 'DOM', 'DOM.Iterable'],
      types: [], skipLibCheck: true } }, null, 2) } },
  { id: ids.viteModule, payload: { filePath: 'vite.config.ts', language: 'ts', rawContent: `import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({ base: './', plugins: [react()] });
` } },
  { id: ids.htmlModule, payload: { filePath: 'index.html', language: 'html', rawContent: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Kolko v2.0</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
` } },
  { id: ids.stylesModule, payload: { filePath: 'src/styles.css', language: 'css', rawContent: styles } },
];

export const foundation: SeedModule[] = [
  { id: ids.typesModule, payload: { filePath: 'src/types.ts', language: 'ts' }, blocks: [
    block(ids.nodeType, 'V2Node', 'type', `export type V2Node = {
  id: string;
  kind: 'thing' | 'code_module' | 'code_block' | 'event' | 'link';
  title: string;
  contains_parent_count?: number;
  updated_at: number;
  payload: {
    text?: string; isIndex?: boolean; filePath?: string; language?: string; header?: string; rawContent?: string;
    symbolName?: string; template?: string; exported?: boolean; blockKind?: string;
    eventType?: string; status?: string; opSeq?: number; targetId?: string;
  };
};`),
    block(ids.linkType, 'V2Link', 'type', `export type V2Link = {
  id: string; source_id: string; target_id: string; predicate: string; order_index: number;
  slots: Record<string, unknown>;
};`),
    block(ids.opType, 'V2OpEntry', 'type', `export type V2OpEntry = {
  op_seq: number; op_type: string; target_id: string | null;
  payload: { op_seq?: number; name?: string; newName?: string; title?: string };
};`),
    block(ids.checkpointType, 'V2Checkpoint', 'type', `export type V2Checkpoint = {
  id: string; name: string; op_seq: number; description: string; created_at: number;
};`),
    block(ids.diagnosticType, 'V2Diagnostic', 'type', `export type V2Diagnostic = {
  code: string; message: string; nodeId: string | null; symbolName: string | null;
  filePath: string; line: number; column: number;
};`),
    block(ids.runnerType, 'V2RunnerStatus', 'type', `export type V2RunnerStatus = {
  runnerId: string; online: boolean; busy: boolean; lastHeartbeat: number; capabilities: string[];
};`),
    block(ids.stateType, 'V2State', 'type', `export type V2State = {
  opSeq: number;
  lastEditSeq: number;
  nodes: ${ref(ids.nodeType)}[];
  links: ${ref(ids.linkType)}[];
  opLog: ${ref(ids.opType)}[];
  checkpoints: ${ref(ids.checkpointType)}[];
  diagnostics: ${ref(ids.diagnosticType)}[];
  runner: ${ref(ids.runnerType)};
};`),
    block(ids.previewType, 'V2ExportPreview', 'type', `export type V2ExportPreview = {
  opSeq: number;
  files: Record<string, string>;
  sourceMap: Record<string, { nodeId: string; symbolName: string; startLine: number; endLine: number }[]>;
  warnings: string[];
};`),
    block(ids.actionType, 'StudioAction', 'type', `export type StudioAction =
  | { type: 'CreateNode'; title: string; kind?: 'thing' | 'code_block'; payload?: Record<string, unknown>;
      parentId?: string; parentPredicate?: string; orderIndex?: number; instanceOfId?: string }
  | { type: 'RenameSymbol'; nodeId: string; newName: string }
  | { type: 'UpdatePayload'; nodeId: string; payload: Record<string, unknown> }
  | { type: 'DeleteNode'; nodeId: string }
  | { type: 'CreateLink'; sourceId: string; targetId: string; predicate: string }
  | { type: 'NarrowLink'; linkId: string; predicate: string }
  | { type: 'UpdateLinkSlots'; linkId: string; slots: Record<string, unknown> }
  | { type: 'DeleteLink'; linkId: string }
  | { type: 'MoveNode'; nodeId: string; fromParentId: string; toParentId: string; predicate: string; orderIndex: number }
  | { type: 'ExtractCodeBlock'; sourceBlockId: string; startOffset: number; endOffset: number;
      newSymbolName: string; newBlockKind: 'const'; exported: boolean; extractedTemplate: string }
  | { type: 'CreateCheckpoint' | 'RestoreCheckpoint'; name: string }
  | { type: 'UndoOp'; op_seq: number };`),
    block(ids.studioPropsType, 'StudioProps', 'type', `export type StudioProps = {
  state: ${ref(ids.stateType)};
  nodes: Map<string, ${ref(ids.nodeType)}>;
  selected?: ${ref(ids.nodeType)};
  pending: string;
  select: (id: string) => boolean;
  send: (action: ${ref(ids.actionType)}) => Promise<boolean>;
};`),
    block(ids.childrenBlock, 'childrenOf', 'function', `export function childrenOf(state: ${ref(ids.stateType)}, id: string) {
  return state.links.filter(l => l.source_id === id &&
    (l.predicate === 'contains' || l.predicate === 'belongs_to_module'));
}`),
  ] },
  { id: ids.apiModule, payload: { filePath: 'src/api.ts', language: 'ts' }, blocks: [
    block(ids.requestBlock, 'request', 'function', `export async function request<T>(path: string, data?: object): Promise<T> {
  const response = await fetch('/api/v2/' + path, data && {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error ?? response.statusText);
  return result;
}`),
    block(ids.fetchStateBlock, 'fetchState', 'function', `export function fetchState() {
  return ${ref(ids.requestBlock)}<${ref(ids.stateType)}>('state');
}`),
    block(ids.dispatchActionBlock, 'dispatchAction', 'function', `export function dispatchAction(action: ${ref(ids.actionType)}) {
  return ${ref(ids.requestBlock)}<{ result: { id?: string; newBlockId?: string } }>('actions', action);
}`),
    block(ids.fetchPreviewBlock, 'fetchPreview', 'function', `export function fetchPreview(projectId: string) {
  return ${ref(ids.requestBlock)}<${ref(ids.previewType)}>('projects/' + projectId + '/preview');
}`),
    block(ids.runRunnerBlock, 'runRunner', 'function', `export function runRunner(task: 'export' | 'verify' | 'rebuild', projectId: string) {
  return ${ref(ids.requestBlock)}<{ ok?: boolean; opSeq: number; warnings?: string[]; diagnostics?: ${ref(ids.diagnosticType)}[] }>(
    'runner/' + task, { projectId });
}`),
  ] },
  { id: ids.brandingModule, payload: { filePath: 'src/branding.ts', language: 'ts' }, blocks: [
    block(ids.workspaceBannerBlock, 'WORKSPACE_BANNER', 'const',
      "export const WORKSPACE_BANNER = 'Kolko v2.0 — Self-Hosting Graph Studio';"),
    block(ids.formatHeaderTitleBlock, 'formatHeaderTitle', 'function', `export function formatHeaderTitle() {
  return ${ref(ids.workspaceBannerBlock)};
}`),
    block(ids.formatOpBadgeBlock, 'formatOpBadge', 'function', `export function formatOpBadge(seq: number) {
  return 'op_seq ' + seq;
}`),
  ] },
];
