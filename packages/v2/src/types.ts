export const nodeKinds = ['thing', 'link', 'code_module', 'code_block', 'event'] as const;
export type NodeKind = typeof nodeKinds[number];
export type Payload = Record<string, unknown>;

type RecordFields = { id: string; created_at: number; updated_at: number; deleted_at: number | null };
export type KolkoNode = RecordFields & {
  kind: NodeKind;
  title: string;
  payload: Payload;
  contains_parent_count?: number;
};
export type Node = KolkoNode;
export type KolkoLink = RecordFields & {
  predicate: string;
  source_id: string;
  target_id: string;
  order_index: number;
  slots: Payload;
};

export type ThingPayload = { text?: string; isIndex?: boolean; capabilities?: string[]; [key: string]: unknown };
export type CodeModulePayload = {
  filePath: string;
  language: 'ts' | 'tsx' | 'css' | 'html' | 'json';
  header?: string;
  rawContent?: string;
};
export const blockKinds = ['function', 'type', 'interface', 'const', 'component', 'class', 'statement', 'raw'] as const;
export type CodeBlockPayload = {
  blockKind: typeof blockKinds[number];
  symbolName: string;
  exported: boolean;
  template: string;
};
export type EventPayload = {
  eventType: 'verification' | 'build' | 'error';
  verifierId?: string;
  targetId?: string;
  opSeq: number;
  status: 'valid' | 'invalid' | 'running';
  summary: string;
  diagnostics?: CompilerDiagnostic[];
};
export type CompilerDiagnostic = {
  filePath: string;
  line: number;
  column: number;
  code: string;
  message: string;
  nodeId: string | null;
  symbolName: string | null;
};
export type SourceMapEntry = { nodeId: string; symbolName: string; startLine: number; endLine: number };
export type Checkpoint = { id: string; name: string; description: string; op_seq: number; created_at: number };
export type SemanticAction =
  | { type: 'CreateNode'; id?: string; kind?: Exclude<NodeKind, 'link'>; title: string; payload?: Payload;
      instanceOfId?: string; parentId?: string; parentPredicate?: 'contains' | 'belongs_to_module' | 'has_step'; orderIndex?: number }
  | { type: 'RenameSymbol'; nodeId: string; newName: string }
  | { type: 'UpdatePayload'; nodeId: string; payload: Payload; replace?: boolean }
  | { type: 'DeleteNode' | 'RestoreNode'; nodeId: string }
  | { type: 'CreateLink'; id?: string; sourceId: string; targetId: string; predicate?: string; orderIndex?: number; slots?: Payload }
  | { type: 'NarrowLink'; linkId: string; predicate: string }
  | { type: 'UpdateLinkSlots'; linkId: string; slots: Payload }
  | { type: 'MoveNode'; nodeId: string; fromParentId?: string; toParentId: string; predicate?: string; orderIndex?: number }
  | { type: 'DeleteLink'; linkId: string }
  | { type: 'ExtractCodeBlock'; sourceBlockId: string; startOffset: number; endOffset: number;
      newSymbolName: string; newBlockKind: CodeBlockPayload['blockKind']; exported: boolean;
      moduleId?: string; replacementTemplate?: string; extractedTemplate?: string }
  | { type: 'CreateCheckpoint'; name: string; description?: string }
  | { type: 'RestoreCheckpoint'; name: string }
  | { type: 'UndoOp'; op_seq: number }
  | ({ type: 'RecordEvent' } & EventPayload);

export const referencePattern = /\{\{ref:([0-9a-fA-F-]+)\}\}/g;
