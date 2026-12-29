import { ONTOLOGY_IDS } from '../kernel/ontology.ts';
import { block, ref, SELF_HOST_IDS as ids, type SeedModule } from './model.ts';
import { styles } from './styles.ts';

export const infrastructure: SeedModule[] = [
  {
    id: ids.packageModule,
    payload: {
      filePath: 'package.json',
      language: 'json',
      rawContent: JSON.stringify(
        {
          name: 'kolko-studio',
          private: true,
          type: 'module',
          dependencies: { react: '^19', 'react-dom': '^19' },
        },
        null,
        2,
      ),
    },
  },
  {
    id: ids.tsconfigModule,
    payload: {
      filePath: 'tsconfig.json',
      language: 'json',
      rawContent: JSON.stringify(
        {
          compilerOptions: {
            strict: true,
            jsx: 'react-jsx',
            module: 'ESNext',
            moduleResolution: 'bundler',
            noEmit: true,
            target: 'ES2022',
            lib: ['ES2022', 'DOM', 'DOM.Iterable'],
            types: [],
            skipLibCheck: true,
          },
        },
        null,
        2,
      ),
    },
  },
  {
    id: ids.viteModule,
    payload: {
      filePath: 'vite.config.ts',
      language: 'ts',
      rawContent: `import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({ base: './', plugins: [react()] });
`,
    },
  },
  {
    id: ids.htmlModule,
    payload: {
      filePath: 'index.html',
      language: 'html',
      rawContent: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>kolko v2.0</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`,
    },
  },
  {
    id: ids.stylesModule,
    payload: { filePath: 'src/styles.css', language: 'css', rawContent: styles },
  },
];

export const foundation: SeedModule[] = [
  {
    id: ids.typesModule,
    payload: { filePath: 'src/types.ts', language: 'ts' },
    blocks: [
      block(
        ids.nodeType,
        'V2Node',
        'type',
        `export type V2Node = {
  id: string;
  kind: 'thing' | 'code_module' | 'code_block' | 'event' | 'link';
  title: string;
  contains_parent_count?: number;
  created_at: number;
  updated_at: number;
  deleted_at: number | null;
  payload: Record<string, unknown>;
};`,
      ),
      block(
        ids.linkType,
        'V2Link',
        'type',
        `export type V2Link = {
  id: string;
  source_id: string;
  target_id: string;
  predicate: string;
  order_index: number;
  slots: Record<string, unknown>;
  created_at?: number;
  updated_at?: number;
  deleted_at?: number | null;
};`,
      ),
      block(
        ids.opType,
        'V2OpEntry',
        'type',
        `export type V2OpEntry = {
  op_seq: number;
  op_type: string;
  target_id: string | null;
  payload: Record<string, unknown>;
};`,
      ),
      block(
        ids.checkpointType,
        'V2Checkpoint',
        'type',
        `export type V2Checkpoint = {
  id: string;
  name: string;
  op_seq: number;
  description: string;
  created_at: number;
};`,
      ),
      block(
        ids.diagnosticType,
        'V2Diagnostic',
        'type',
        `export type V2Diagnostic = {
  code: string;
  message: string;
  nodeId: string | null;
  symbolName: string | null;
  filePath: string;
  line: number;
  column: number;
};`,
      ),
      block(
        ids.runnerType,
        'V2RunnerStatus',
        'type',
        `export type V2RunnerStatus = {
  runnerId: string;
  online: boolean;
  busy: boolean;
  lastHeartbeat: number;
  capabilities: string[];
};`,
      ),
      block(
        ids.stateType,
        'V2State',
        'type',
        `export type V2State = {
  opSeq: number;
  lastEditSeq: number;
  nodes: ${ref(ids.nodeType)}[];
  links: ${ref(ids.linkType)}[];
  opLog: ${ref(ids.opType)}[];
  checkpoints: ${ref(ids.checkpointType)}[];
  diagnostics: ${ref(ids.diagnosticType)}[];
  runner: ${ref(ids.runnerType)};
  activeStaticDir?: string | null;
};`,
      ),
      block(
        ids.previewType,
        'V2ExportPreview',
        'type',
        `export type V2ExportPreview = {
  projectId: string;
  opSeq: number;
  files: Record<string, string>;
  sourceMap: Record<string, { nodeId: string; symbolName: string; startLine: number; endLine: number }[]>;
  warnings: string[];
};`,
      ),
      block(
        ids.studioActionType,
        'StudioAction',
        'type',
        `export type StudioAction =
  | { type: 'CreateNode'; id?: string; title: string; kind?: 'thing' | 'code_module' | 'code_block' | 'event';
      payload?: Record<string, unknown>; parentId?: string;
      parentPredicate?: 'contains' | 'belongs_to_module' | 'has_step';
      orderIndex?: number; instanceOfId?: string }
  | { type: 'RenameSymbol'; nodeId: string; newName: string }
  | { type: 'UpdatePayload'; nodeId: string; payload: Record<string, unknown>; replace?: boolean }
  | { type: 'DeleteNode'; nodeId: string }
  | { type: 'RestoreNode'; nodeId: string }
  | { type: 'CreateLink'; id?: string; sourceId: string; targetId: string; predicate?: string;
      orderIndex?: number; slots?: Record<string, unknown> }
  | { type: 'NarrowLink'; linkId: string; predicate: string }
  | { type: 'UpdateLinkSlots'; linkId: string; slots: Record<string, unknown> }
  | { type: 'DeleteLink'; linkId: string }
  | { type: 'MoveNode'; nodeId: string; fromParentId?: string; toParentId: string;
      predicate?: string; orderIndex?: number }
  | { type: 'ExtractCodeBlock'; sourceBlockId: string; startOffset: number; endOffset: number;
      newSymbolName: string; newBlockKind: 'function' | 'type' | 'interface' | 'const' | 'component' | 'class' | 'statement' | 'raw';
      exported: boolean; moduleId?: string; replacementTemplate?: string; extractedTemplate?: string }
  | { type: 'CreateCheckpoint'; name: string; description?: string }
  | { type: 'RestoreCheckpoint'; name: string }
  | { type: 'UndoOp'; op_seq: number };`,
      ),
      block(
        ids.relationTypeDefType,
        'RelationTypeDef',
        'type',
        `export type RelationTypeDef = {
  predicate: string;
  nodeId: string;
  isHierarchical: boolean;
  inverseLabel: string;
  description: string;
  edgeCount: number;
};`,
      ),
      block(
        ids.subgraphLensType,
        'SubgraphLensContract',
        'type',
        `export type SubgraphLensContract = {
  lensNodeId: string;
  ownerNodeId: string;
  ownerTitle: string;
  name: string;
  description: string;
  predicates: string[];
};`,
      ),
      block(
        ids.graphActionStepType,
        'GraphActionStep',
        'type',
        `export type GraphActionStep = {
  stepNodeId: string;
  title: string;
  description: string;
  orderIndex: number;
  runnerTask?: 'export' | 'verify' | 'rebuild' | 'checkpoint' | 'preview';
};`,
      ),
      block(
        ids.graphPipelineType,
        'GraphPipeline',
        'type',
        `export type GraphPipeline = {
  pipelineNodeId: string;
  title: string;
  description: string;
  task?: 'export' | 'verify' | 'rebuild' | 'checkpoint' | 'preview';
  steps: ${ref(ids.graphActionStepType)}[];
};`,
      ),
      block(
        ids.rightRailPillType,
        'RightRailPill',
        'type',
        `export type RightRailPill = {
  highlightKey: string;
  roleLabel: string;
  valueLabel: string;
  targetNodeId?: string;
};`,
      ),
      block(
        ids.traversalDirectionType,
        'TraversalDirection',
        'type',
        `export type TraversalDirection = 'outbound' | 'inbound';`,
      ),
      block(
        ids.outlinerChildItemType,
        'OutlinerChildItem',
        'type',
        `export type OutlinerChildItem = {
  nodeId: string;
  node: ${ref(ids.nodeType)};
  branchKey: string;
  depth: number;
  path: string[];
  incoming: {
    edgeId: string;
    predicate: string;
    predicateNodeId: string | null;
    relationLabel: string;
    direction: ${ref(ids.traversalDirectionType)};
  } | null;
  pills: ${ref(ids.rightRailPillType)}[];
  filteredChildCount: number;
  totalEdgeCount: number;
  canExpand: boolean;
  matchesSearch: boolean;
};`,
      ),
      block(
        ids.relationGroupType,
        'RelationGroup',
        'type',
        `export type RelationGroup = {
  groupKey: string;
  predicate: string;
  predicateNodeId: string | null;
  direction: ${ref(ids.traversalDirectionType)};
  relationLabel: string;
  items: ${ref(ids.outlinerChildItemType)}[];
};`,
      ),
      block(
        ids.viewOrderingType,
        'ViewOrdering',
        'type',
        `export type ViewOrdering =
  | { mode: 'grouped' }
  | { mode: 'flat'; sortBy: 'title' | 'updated' | 'links' | 'kind'; direction: 'asc' | 'desc' };`,
      ),
      block(
        ids.runnerRequestType,
        'RunnerRequest',
        'type',
        `export type RunnerRequest = {
  targetNodeId: string;
  pipelineNodeId?: string;
  initialTab?: 'pipelines' | 'preview' | 'history';
};`,
      ),
      block(
        ids.themeModeType,
        'ThemeMode',
        'type',
        `export type ThemeMode = 'light' | 'dark';`,
      ),
    ],
  },
  {
    id: ids.apiModule,
    payload: { filePath: 'src/api.ts', language: 'ts' },
    blocks: [
      block(
        ids.requestBlock,
        'request',
        'function',
        `export async function request<T>(path: string, data?: object): Promise<T> {
  const response = await fetch('/api/v2/' + path, data ? {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  } : undefined);
  let result: { error?: string } & T;
  try {
    result = await response.json();
  } catch {
    throw new Error(response.statusText || ('HTTP ' + response.status));
  }
  if (!response.ok) throw new Error(result.error ?? (response.statusText || ('HTTP ' + response.status)));
  return result;
}`,
      ),
      block(
        ids.fetchStateBlock,
        'fetchState',
        'function',
        `export function fetchState() {
  return ${ref(ids.requestBlock)}<${ref(ids.stateType)}>('state');
}`,
      ),
      block(
        ids.dispatchActionBlock,
        'dispatchAction',
        'function',
        `export function dispatchAction(action: ${ref(ids.studioActionType)}) {
  return ${ref(ids.requestBlock)}<{ op_seq?: number; result?: { id?: string; newBlockId?: string } }>('actions', action);
}`,
      ),
      block(
        ids.fetchPreviewBlock,
        'fetchPreview',
        'function',
        `export function fetchPreview(projectId: string) {
  return ${ref(ids.requestBlock)}<${ref(ids.previewType)}>('projects/' + encodeURIComponent(projectId) + '/preview');
}`,
      ),
      block(
        ids.runRunnerBlock,
        'runRunner',
        'function',
        `export function runRunner(task: 'export' | 'verify' | 'rebuild', projectId: string) {
  return ${ref(ids.requestBlock)}<{
    ok?: boolean;
    opSeq: number;
    eventId?: string;
    distDir?: string;
    files?: Record<string, string>;
    warnings?: string[];
    diagnostics?: ${ref(ids.diagnosticType)}[];
  }>('runner/' + task, { projectId });
}`,
      ),
    ],
  },
  {
    id: ids.brandingModule,
    payload: { filePath: 'src/branding.ts', language: 'ts' },
    blocks: [
      block(
        ids.workspaceBannerBlock,
        'WORKSPACE_BANNER',
        'const',
        "export const WORKSPACE_BANNER = 'kolko';",
      ),
      block(
        ids.formatHeaderTitleBlock,
        'formatHeaderTitle',
        'function',
        `export function formatHeaderTitle() {
  return ${ref(ids.workspaceBannerBlock)};
}`,
      ),
      block(
        ids.formatOpBadgeBlock,
        'formatOpBadge',
        'function',
        `export function formatOpBadge(opSeq: number) {
  return 'op_seq ' + opSeq;
}`,
      ),
    ],
  },
  {
    id: ids.graphModelModule,
    payload: { filePath: 'src/graphModel.ts', language: 'ts' },
    realizes: ids.outlinerFeature,
    blocks: [
      block(
        ids.ontologyRefsBlock,
        'ONTOLOGY_REFS',
        'const',
        `export const ONTOLOGY_REFS = {
  Thing: '${ONTOLOGY_IDS.Thing}',
  Information: '${ONTOLOGY_IDS.Information}',
  Goal: '${ONTOLOGY_IDS.Goal}',
  System: '${ONTOLOGY_IDS.System}',
  Feature: '${ONTOLOGY_IDS.Feature}',
  Event: '${ONTOLOGY_IDS.Event}',
  Action: '${ONTOLOGY_IDS.Action}',
  Process: '${ONTOLOGY_IDS.Process}',
  CodeModule: '${ONTOLOGY_IDS.CodeModule}',
  CodeBlock: '${ONTOLOGY_IDS.CodeBlock}',
  CoreOntology: '${ONTOLOGY_IDS.CoreOntology}',
  RelationType: '${ONTOLOGY_IDS.RelationType}',
  FilterLens: '${ONTOLOGY_IDS.FilterLens}',
  StateMachine: '${ONTOLOGY_IDS.StateMachine}',
  Pipeline: '${ONTOLOGY_IDS.Pipeline}',
  ActionStep: '${ONTOLOGY_IDS.ActionStep}',
} as const;`,
      ),
      block(
        ids.graphIndexType,
        'GraphIndex',
        'type',
        `export type GraphIndex = {
  state: ${ref(ids.stateType)};
  nodes: Map<string, ${ref(ids.nodeType)}>;
  links: ${ref(ids.linkType)}[];
  linkById: Map<string, ${ref(ids.linkType)}>;
  outgoing: Map<string, ${ref(ids.linkType)}[]>;
  incoming: Map<string, ${ref(ids.linkType)}[]>;
  relationTypes: Map<string, ${ref(ids.relationTypeDefType)}>;
  subtypesByParent: Map<string, Set<string>>;
  hasParent: Set<string>;
  isInstanceOf: (nodeId: string, conceptId: string) => boolean;
};`,
      ),
      block(
        ids.outlinerOptionsType,
        'OutlinerChildrenOptions',
        'type',
        `export type OutlinerChildrenOptions = {
  branchKey?: string;
  path?: string[];
  depth?: number;
  prevParentId?: string | null;
  viaEdgeId?: string | null;
  direction?: 'both' | 'outbound' | 'inbound';
  enabledPredicates?: ReadonlySet<string> | null;
  ordering?: ${ref(ids.viewOrderingType)};
  searchQuery?: string;
};`,
      ),
      block(
        ids.refPillMatchType,
        'RefPillMatch',
        'type',
        `export type RefPillMatch = {
  id: string;
  count: number;
  firstOffset: number;
};`,
      ),
      block(
        ids.isInstanceOfBlock,
        'isInstanceOf',
        'function',
        `export function isInstanceOf(index: ${ref(ids.graphIndexType)}, nodeId: string, conceptId: string): boolean {
  const outs = index.outgoing.get(nodeId) ?? [];
  const queue: string[] = [];
  for (const link of outs) {
    if (link.predicate === 'instance_of') {
      if (link.target_id === conceptId) return true;
      queue.push(link.target_id);
    }
  }
  const visited = new Set<string>();
  while (queue.length > 0) {
    const current = queue.shift()!;
    if (current === conceptId) return true;
    if (visited.has(current)) continue;
    visited.add(current);
    for (const link of index.outgoing.get(current) ?? []) {
      if (link.predicate === 'subtype_of' && !visited.has(link.target_id)) {
        queue.push(link.target_id);
      }
    }
  }
  return false;
}`,
      ),
      block(
        ids.buildGraphIndexBlock,
        'buildGraphIndex',
        'function',
        `export function buildGraphIndex(state: ${ref(ids.stateType)}): ${ref(ids.graphIndexType)} {
  const nodes = new Map<string, ${ref(ids.nodeType)}>();
  for (const node of state.nodes) {
    if (node.deleted_at === null || node.deleted_at === undefined) nodes.set(node.id, node);
  }
  const links: ${ref(ids.linkType)}[] = [];
  const linkById = new Map<string, ${ref(ids.linkType)}>();
  const outgoing = new Map<string, ${ref(ids.linkType)}[]>();
  const incoming = new Map<string, ${ref(ids.linkType)}[]>();
  const subtypesByParent = new Map<string, Set<string>>();
  const hasParent = new Set<string>();

  for (const link of state.links) {
    if (link.deleted_at !== null && link.deleted_at !== undefined) continue;
    if (!nodes.has(link.source_id) || !nodes.has(link.target_id)) continue;
    links.push(link);
    linkById.set(link.id, link);
    const outArr = outgoing.get(link.source_id);
    if (outArr) outArr.push(link);
    else outgoing.set(link.source_id, [link]);
    const inArr = incoming.get(link.target_id);
    if (inArr) inArr.push(link);
    else incoming.set(link.target_id, [link]);
    if (link.predicate === 'subtype_of') {
      const set = subtypesByParent.get(link.target_id);
      if (set) set.add(link.source_id);
      else subtypesByParent.set(link.target_id, new Set([link.source_id]));
    }
    if (link.predicate === 'contains' || link.predicate === 'belongs_to_module' || link.predicate === 'has_step') {
      hasParent.add(link.target_id);
    }
  }

  for (const list of outgoing.values()) {
    list.sort((a, b) => a.order_index - b.order_index || a.predicate.localeCompare(b.predicate));
  }
  for (const list of incoming.values()) {
    list.sort((a, b) => a.order_index - b.order_index || a.predicate.localeCompare(b.predicate));
  }

  // Discover RelationType nodes strictly via instance_of -> RelationType (no hidden booleans)
  const relationTypes = new Map<string, ${ref(ids.relationTypeDefType)}>();
  const edgeCounts = new Map<string, number>();
  for (const link of links) {
    edgeCounts.set(link.predicate, (edgeCounts.get(link.predicate) ?? 0) + 1);
  }
  for (const link of links) {
    if (link.predicate === 'instance_of' && link.target_id === ${ref(ids.ontologyRefsBlock)}.RelationType) {
      const pNode = nodes.get(link.source_id);
      if (!pNode) continue;
      relationTypes.set(pNode.title, {
        predicate: pNode.title,
        nodeId: pNode.id,
        isHierarchical: pNode.payload.isHierarchical === true,
        inverseLabel: typeof pNode.payload.inverseLabel === 'string'
          ? pNode.payload.inverseLabel
          : pNode.title + ' (in)',
        description: typeof pNode.payload.text === 'string' ? pNode.payload.text : '',
        edgeCount: edgeCounts.get(pNode.title) ?? 0,
      });
    }
  }

  const index: ${ref(ids.graphIndexType)} = {
    state,
    nodes,
    links,
    linkById,
    outgoing,
    incoming,
    relationTypes,
    subtypesByParent,
    hasParent,
    isInstanceOf: (nodeId, conceptId) => ${ref(ids.isInstanceOfBlock)}(index, nodeId, conceptId),
  };
  return index;
}`,
      ),
      block(
        ids.getRootIndexIdsBlock,
        'getRootIndexIds',
        'function',
        `export function getRootIndexIds(index: ${ref(ids.graphIndexType)}): string[] {
  const roots: ${ref(ids.nodeType)}[] = [];
  for (const node of index.nodes.values()) {
    if (node.kind === 'link' || node.kind === 'event') continue;
    if (node.payload.isIndex === true) roots.push(node);
  }
  roots.sort((a, b) => a.title.localeCompare(b.title));
  return roots.map(n => n.id);
}`,
      ),
      block(
        ids.getOrphanIdsBlock,
        'getOrphanIds',
        'function',
        `export function getOrphanIds(index: ${ref(ids.graphIndexType)}): string[] {
  const orphans: ${ref(ids.nodeType)}[] = [];
  for (const node of index.nodes.values()) {
    if (node.kind === 'link' || node.kind === 'event') continue;
    if (node.payload.isIndex === true) continue;
    const count = typeof node.contains_parent_count === 'number' ? node.contains_parent_count : 0;
    if (count === 0 && !index.hasParent.has(node.id)) orphans.push(node);
  }
  orphans.sort((a, b) => a.title.localeCompare(b.title));
  return orphans.map(n => n.id);
}`,
      ),
      block(
        ids.getNearestSubgraphLensesBlock,
        'getNearestSubgraphLenses',
        'function',
        `export function getNearestSubgraphLenses(
  index: ${ref(ids.graphIndexType)},
  focusNodeId: string | null,
): ${ref(ids.subgraphLensType)}[] {
  if (!focusNodeId || !index.nodes.has(focusNodeId)) return [];
  const visited = new Set<string>();
  const queue: string[] = [focusNodeId];

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (visited.has(current)) continue;
    visited.add(current);

    const lensLinks = (index.outgoing.get(current) ?? []).filter(l => l.predicate === 'defines_lens');
    const contracts: ${ref(ids.subgraphLensType)}[] = [];
    if (lensLinks.length > 0) {
      const owner = index.nodes.get(current);
      for (const link of lensLinks) {
        const lensNode = index.nodes.get(link.target_id);
        if (!lensNode) continue;
        if (!index.isInstanceOf(lensNode.id, ${ref(ids.ontologyRefsBlock)}.FilterLens)) continue;
        const rawPreds = lensNode.payload.predicates;
        const predicates = Array.isArray(rawPreds)
          ? rawPreds.filter((p): p is string => typeof p === 'string')
          : [];
        contracts.push({
          lensNodeId: lensNode.id,
          ownerNodeId: current,
          ownerTitle: owner?.title ?? current.slice(-6),
          name: lensNode.title,
          description: typeof lensNode.payload.text === 'string' ? lensNode.payload.text : '',
          predicates,
        });
      }
      if (contracts.length > 0) return contracts;
    }

    for (const inc of index.incoming.get(current) ?? []) {
      if (inc.predicate === 'contains' || inc.predicate === 'belongs_to_module' || inc.predicate === 'has_step') {
        if (!visited.has(inc.source_id)) queue.push(inc.source_id);
      }
    }
  }
  return [];
}`,
      ),
      block(
        ids.getNodePipelinesBlock,
        'getNodePipelines',
        'function',
        `function readPipeline(index: ${ref(ids.graphIndexType)}, pipelineNodeId: string): ${ref(ids.graphPipelineType)} | null {
  const node = index.nodes.get(pipelineNodeId);
  if (!node) return null;
  const stepLinks = (index.outgoing.get(pipelineNodeId) ?? [])
    .filter(l => l.predicate === 'has_step')
    .sort((a, b) => a.order_index - b.order_index);
  const steps: ${ref(ids.graphActionStepType)}[] = [];
  for (const sl of stepLinks) {
    const sn = index.nodes.get(sl.target_id);
    if (!sn) continue;
    const rawStepTask = sn.payload.runnerTask;
    const runnerTask =
      rawStepTask === 'export' || rawStepTask === 'verify' || rawStepTask === 'rebuild' ||
      rawStepTask === 'checkpoint' || rawStepTask === 'preview'
        ? rawStepTask
        : undefined;
    steps.push({
      stepNodeId: sn.id,
      title: sn.title,
      description: typeof sn.payload.text === 'string' ? sn.payload.text : '',
      orderIndex: sl.order_index,
      runnerTask,
    });
  }
  const rawTask = node.payload.runnerTask;
  const task =
    rawTask === 'export' || rawTask === 'verify' || rawTask === 'rebuild' ||
    rawTask === 'checkpoint' || rawTask === 'preview'
      ? rawTask
      : undefined;
  return {
    pipelineNodeId: node.id,
    title: node.title,
    description: typeof node.payload.text === 'string' ? node.payload.text : '',
    task,
    steps,
  };
}

export function getNodePipelines(index: ${ref(ids.graphIndexType)}, nodeId: string): ${ref(ids.graphPipelineType)}[] {
  if (!index.nodes.has(nodeId)) return [];
  const seen = new Set<string>();
  const pipelineIds: string[] = [];
  if (index.isInstanceOf(nodeId, ${ref(ids.ontologyRefsBlock)}.StateMachine)) {
    seen.add(nodeId);
    pipelineIds.push(nodeId);
  }
  for (const link of index.outgoing.get(nodeId) ?? []) {
    if (link.predicate !== 'has_routine' || seen.has(link.target_id)) continue;
    if (index.isInstanceOf(link.target_id, ${ref(ids.ontologyRefsBlock)}.StateMachine)) {
      seen.add(link.target_id);
      pipelineIds.push(link.target_id);
    }
  }
  const result: ${ref(ids.graphPipelineType)}[] = [];
  for (const pid of pipelineIds) {
    const pipeline = readPipeline(index, pid);
    if (pipeline) result.push(pipeline);
  }
  return result;
}`,
      ),
      block(
        ids.getAllPipelinesBlock,
        'getAllPipelines',
        'function',
        `export function getAllPipelines(index: ${ref(ids.graphIndexType)}): ${ref(ids.graphPipelineType)}[] {
  const result: ${ref(ids.graphPipelineType)}[] = [];
  for (const node of index.nodes.values()) {
    if (!index.isInstanceOf(node.id, ${ref(ids.ontologyRefsBlock)}.StateMachine)) continue;
    const stepLinks = (index.outgoing.get(node.id) ?? [])
      .filter(l => l.predicate === 'has_step')
      .sort((a, b) => a.order_index - b.order_index);
    const steps: ${ref(ids.graphActionStepType)}[] = [];
    for (const sl of stepLinks) {
      const sn = index.nodes.get(sl.target_id);
      if (!sn) continue;
      const rawStepTask = sn.payload.runnerTask;
      const runnerTask =
        rawStepTask === 'export' || rawStepTask === 'verify' || rawStepTask === 'rebuild' ||
        rawStepTask === 'checkpoint' || rawStepTask === 'preview'
          ? rawStepTask
          : undefined;
      steps.push({
        stepNodeId: sn.id,
        title: sn.title,
        description: typeof sn.payload.text === 'string' ? sn.payload.text : '',
        orderIndex: sl.order_index,
        runnerTask,
      });
    }
    const rawTask = node.payload.runnerTask;
    const task =
      rawTask === 'export' || rawTask === 'verify' || rawTask === 'rebuild' ||
      rawTask === 'checkpoint' || rawTask === 'preview'
        ? rawTask
        : undefined;
    result.push({
      pipelineNodeId: node.id,
      title: node.title,
      description: typeof node.payload.text === 'string' ? node.payload.text : '',
      task,
      steps,
    });
  }
  result.sort((a, b) => a.title.localeCompare(b.title));
  return result;
}`,
      ),
      block(
        ids.deriveRightRailPillsBlock,
        'deriveRightRailPills',
        'function',
        `export function deriveRightRailPills(
  index: ${ref(ids.graphIndexType)},
  node: ${ref(ids.nodeType)},
): ${ref(ids.rightRailPillType)}[] {
  const pills: ${ref(ids.rightRailPillType)}[] = [];
  if (node.kind === 'link') {
    const edge = index.linkById.get(node.id);
    if (edge) {
      pills.push({
        highlightKey: 'section:reified-link',
        roleLabel: 'Predicate',
        valueLabel: edge.predicate,
      });
    }
  }
  const outgoing = index.outgoing.get(node.id) ?? [];
  const inst = outgoing.find(l => l.predicate === 'instance_of');
  if (inst) {
    const target = index.nodes.get(inst.target_id);
    if (target) {
      pills.push({
        highlightKey: 'rel:' + inst.id,
        roleLabel: 'Type',
        valueLabel: target.title,
        targetNodeId: target.id,
      });
    }
  }
  const skip = new Set(['text', 'template', 'rawContent', 'header', 'isIndex', 'predicates', 'runnerTask']);
  for (const [key, value] of Object.entries(node.payload)) {
    if (skip.has(key) || value === undefined || value === null || value === '') continue;
    if (typeof value === 'string' && value.length <= 24) {
      pills.push({ highlightKey: 'prop:' + key, roleLabel: key, valueLabel: value });
    } else if (typeof value === 'boolean') {
      pills.push({ highlightKey: 'prop:' + key, roleLabel: key, valueLabel: value ? 'yes' : 'no' });
    } else if (typeof value === 'number') {
      pills.push({ highlightKey: 'prop:' + key, roleLabel: key, valueLabel: String(value) });
    } else if (Array.isArray(value) && value.length > 0 && value.length <= 6) {
      pills.push({ highlightKey: 'prop:' + key, roleLabel: key, valueLabel: value.length + ' ' + key });
    }
  }
  if (node.payload.isIndex === true) {
    pills.push({ highlightKey: 'prop:isIndex', roleLabel: 'Role', valueLabel: 'Root' });
  }
  if (pills.length === 0) {
    pills.push({ highlightKey: 'meta:kind', roleLabel: 'Kind', valueLabel: node.kind });
  }
  return pills;
}`,
      ),
      block(
        ids.getOutlinerChildrenBlock,
        'getOutlinerChildren',
        'function',
        `function countEdges(
  index: ${ref(ids.graphIndexType)},
  nodeId: string,
  enabledPredicates: ReadonlySet<string> | null,
  excludeNodeId: string | null = null,
  excludeEdgeId: string | null = null,
) {
  const outs = index.outgoing.get(nodeId) ?? [];
  const ins = index.incoming.get(nodeId) ?? [];
  let total = 0;
  let filtered = 0;
  for (const l of outs) {
    if (excludeEdgeId && l.id === excludeEdgeId) continue;
    if (excludeNodeId && l.target_id === excludeNodeId) continue;
    total++;
    if (!enabledPredicates || enabledPredicates.has(l.predicate)) filtered++;
  }
  for (const l of ins) {
    if (excludeEdgeId && l.id === excludeEdgeId) continue;
    if (excludeNodeId && l.source_id === excludeNodeId) continue;
    total++;
    if (!enabledPredicates || enabledPredicates.has(l.predicate)) filtered++;
  }
  return { total, filtered };
}

export function getOutlinerChildren(
  index: ${ref(ids.graphIndexType)},
  nodeId: string,
  opts: ${ref(ids.outlinerOptionsType)} = {},
): ${ref(ids.outlinerChildItemType)}[] {
  const branchKey = opts.branchKey ?? nodeId;
  const path = opts.path ?? [nodeId];
  const depth = opts.depth ?? 0;
  const prevParentId = opts.prevParentId ?? null;
  const viaEdgeId = opts.viaEdgeId ?? null;
  const direction = opts.direction ?? 'both';
  const enabledPredicates = opts.enabledPredicates ?? null;
  const ordering = opts.ordering ?? { mode: 'grouped' };
  const q = (opts.searchQuery ?? '').trim().toLowerCase();
  const items: ${ref(ids.outlinerChildItemType)}[] = [];

  const pushChild = (
    targetNode: ${ref(ids.nodeType)},
    edge: ${ref(ids.linkType)},
    edgeDir: ${ref(ids.traversalDirectionType)},
    relationLabel: string,
    suffix: string,
  ) => {
    const counts = countEdges(index, targetNode.id, enabledPredicates, nodeId, edge.id);
    const matchesSearch =
      q.length > 0 &&
      (targetNode.title.toLowerCase().includes(q) ||
        targetNode.id.toLowerCase().includes(q) ||
        (typeof targetNode.payload.text === 'string' && targetNode.payload.text.toLowerCase().includes(q)));
    items.push({
      nodeId: targetNode.id,
      node: targetNode,
      branchKey: branchKey + '>' + edge.id + ':' + suffix + ':' + targetNode.id,
      depth: depth + 1,
      path: [...path, targetNode.id],
      incoming: {
        edgeId: edge.id,
        predicate: edge.predicate,
        predicateNodeId: index.relationTypes.get(edge.predicate)?.nodeId ?? null,
        relationLabel,
        direction: edgeDir,
      },
      pills: ${ref(ids.deriveRightRailPillsBlock)}(index, targetNode),
      filteredChildCount: counts.filtered,
      totalEdgeCount: counts.total,
      canExpand: counts.filtered > 0,
      matchesSearch,
    });
  };

  if (direction === 'both' || direction === 'outbound') {
    for (const edge of index.outgoing.get(nodeId) ?? []) {
      if (viaEdgeId && edge.id === viaEdgeId) continue;
      if (prevParentId && edge.target_id === prevParentId) continue;
      if (enabledPredicates && !enabledPredicates.has(edge.predicate)) continue;
      const target = index.nodes.get(edge.target_id);
      if (!target) continue;
      pushChild(target, edge, 'outbound', edge.predicate, 'out');
    }
  }

  if (direction === 'both' || direction === 'inbound') {
    for (const edge of index.incoming.get(nodeId) ?? []) {
      if (viaEdgeId && edge.id === viaEdgeId) continue;
      if (prevParentId && edge.source_id === prevParentId) continue;
      if (enabledPredicates && !enabledPredicates.has(edge.predicate)) continue;
      const src = index.nodes.get(edge.source_id);
      if (!src) continue;
      const def = index.relationTypes.get(edge.predicate);
      const inverseLabel = def ? def.inverseLabel : edge.predicate + ' (in)';
      pushChild(src, edge, 'inbound', inverseLabel, 'in');
    }
  }

  if (ordering.mode === 'flat') {
    const dir = ordering.direction === 'asc' ? 1 : -1;
    items.sort((a, b) => {
      if (ordering.sortBy === 'title') return dir * a.node.title.localeCompare(b.node.title);
      if (ordering.sortBy === 'updated') return dir * (a.node.updated_at - b.node.updated_at);
      if (ordering.sortBy === 'links') return dir * (a.totalEdgeCount - b.totalEdgeCount);
      return dir * a.node.kind.localeCompare(b.node.kind);
    });
  }
  return items;
}`,
      ),
      block(
        ids.groupChildrenByRelationBlock,
        'groupChildrenByRelation',
        'function',
        `export function groupChildrenByRelation(
  children: ${ref(ids.outlinerChildItemType)}[],
): ${ref(ids.relationGroupType)}[] {
  const groups = new Map<string, ${ref(ids.relationGroupType)}>();
  for (const item of children) {
    const inc = item.incoming;
    const predicate = inc ? inc.predicate : 'related';
    const direction: ${ref(ids.traversalDirectionType)} = inc ? inc.direction : 'outbound';
    const relationLabel = inc ? inc.relationLabel : 'related';
    const groupKey = direction + '::' + predicate + '::' + relationLabel;
    let group = groups.get(groupKey);
    if (!group) {
      group = {
        groupKey,
        predicate,
        predicateNodeId: inc ? inc.predicateNodeId : null,
        direction,
        relationLabel,
        items: [],
      };
      groups.set(groupKey, group);
    }
    group.items.push(item);
  }
  return Array.from(groups.values());
}`,
      ),
      block(
        ids.getPathToRootBlock,
        'getPathToRoot',
        'function',
        `function pickPrimaryParentLink(index: ${ref(ids.graphIndexType)}, nodeId: string): ${ref(ids.linkType)} | null {
  const inc = index.incoming.get(nodeId) ?? [];
  const contains = inc.find(l => l.predicate === 'contains');
  if (contains) return contains;
  const mod = inc.find(l => l.predicate === 'belongs_to_module');
  if (mod) return mod;
  const step = inc.find(l => l.predicate === 'has_step');
  if (step) return step;
  return null;
}

export function getPathToRoot(index: ${ref(ids.graphIndexType)}, nodeId: string): string[] {
  if (!index.nodes.has(nodeId)) return [];
  const path: string[] = [];
  const seen = new Set<string>();
  let current: string | null = nodeId;
  while (current && !seen.has(current)) {
    seen.add(current);
    path.unshift(current);
    const parentLink = pickPrimaryParentLink(index, current);
    current = parentLink ? parentLink.source_id : null;
  }
  return path;
}`,
      ),
      block(
        ids.getSiblingsOfBlock,
        'getSiblingsOf',
        'function',
        `export function getSiblingsOf(index: ${ref(ids.graphIndexType)}, nodeId: string): string[] {
  const node = index.nodes.get(nodeId);
  if (!node) return [];
  const inc = index.incoming.get(nodeId) ?? [];
  const parentLink =
    inc.find(l => l.predicate === 'contains') ??
    inc.find(l => l.predicate === 'belongs_to_module') ??
    inc.find(l => l.predicate === 'has_step');
  if (!parentLink) {
    if (node.payload.isIndex === true) return ${ref(ids.getRootIndexIdsBlock)}(index);
    return [nodeId];
  }
  const seen = new Set<string>();
  const siblings: string[] = [];
  for (const link of index.outgoing.get(parentLink.source_id) ?? []) {
    if (link.predicate !== parentLink.predicate || seen.has(link.target_id)) continue;
    if (!index.nodes.has(link.target_id)) continue;
    seen.add(link.target_id);
    siblings.push(link.target_id);
  }
  return siblings;
}`,
      ),
      block(
        ids.computeSlidingWindowShiftBlock,
        'computeSlidingWindowShift',
        'function',
        `export function computeSlidingWindowShift(
  scrollTopDepth: number,
  focusedDepth = 0,
  windowSlots = 6,
): number {
  const triggerAt = Math.max(2, windowSlots - 2);
  const byFocus = focusedDepth >= triggerAt ? focusedDepth - triggerAt + 1 : 0;
  const byScroll = scrollTopDepth >= 2 ? scrollTopDepth - 1 : 0;
  return Math.max(byFocus, byScroll);
}`,
      ),
      block(
        ids.parseReferencePillsBlock,
        'parseReferencePills',
        'function',
        `export function parseReferencePills(template: string): ${ref(ids.refPillMatchType)}[] {
  const pattern = /\\{\\{ref:([0-9a-fA-F-]+)\\}\\}/g;
  const map = new Map<string, ${ref(ids.refPillMatchType)}>();
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(template)) !== null) {
    const targetId = match[1]!;
    const existing = map.get(targetId);
    if (existing) existing.count += 1;
    else map.set(targetId, { id: targetId, count: 1, firstOffset: match.index });
  }
  return Array.from(map.values());
}`,
      ),
    ],
  },
];
