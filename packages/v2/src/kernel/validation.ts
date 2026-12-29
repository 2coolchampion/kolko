import { blockKinds, nodeKinds, type NodeKind, type Payload, type SemanticAction } from '../types.ts';
import { check } from './store.ts';

const isText = (x: unknown): x is string => typeof x === 'string' && x.isWellFormed() && !x.includes('\0');
const name = (x: unknown) => isText(x) && !!x.trim();
const uuid = (x: unknown) => isText(x) && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(x);
const integer = (x: unknown) => Number.isSafeInteger(x);
const offset = (x: unknown) => integer(x) && Number(x) >= 0;
const bool = (x: unknown) => typeof x === 'boolean';
const object = (x: unknown): x is Payload => !!x && typeof x === 'object' && !Array.isArray(x);
const oneOf = (...choices: string[]) => (x: unknown) => isText(x) && choices.includes(x);
const optional = (test: (x: unknown) => boolean) => (x: unknown) => x === undefined || test(x);
const identifier = /^[$_\p{ID_Start}][$\u200c\u200d\p{ID_Continue}]*$/u;
const reserved = new Set(('await break case catch class const continue debugger default delete do else enum export extends false ' +
  'finally for function if implements import in instanceof interface let new null package private protected public return ' +
  'static super switch this throw true try typeof var void while with yield arguments eval').split(' '));

function jsonRecord(value: unknown): boolean {
  if (!object(value)) return false;
  try {
    JSON.stringify(value, function (key, entry: unknown) {
      if (entry === undefined && !Array.isArray(this)) return undefined;
      if (entry === null || typeof entry === 'string' || bool(entry) || Number.isFinite(entry)) return entry;
      check(Array.isArray(entry) || object(entry) &&
        (Object.getPrototypeOf(entry) === Object.prototype || Object.getPrototypeOf(entry) === null), 'JSON value');
      return entry;
    });
    return true;
  } catch { return false; }
}

function diagnostic(x: unknown) {
  return object(x) && isText(x.filePath) && offset(x.line) && offset(x.column) && name(x.code) && isText(x.message)
    && (x.nodeId === null || uuid(x.nodeId)) && (x.symbolName === null || isText(x.symbolName));
}

const event = {
  eventType: oneOf('verification', 'build', 'error'), verifierId: optional(uuid), targetId: optional(uuid),
  opSeq: offset, status: oneOf('valid', 'invalid', 'running'), summary: name,
  diagnostics: optional(x => Array.isArray(x) && x.every(diagnostic)),
};
type Rules = Record<string, (x: unknown) => boolean>;
const actions: Record<SemanticAction['type'], Rules> = {
  CreateNode: { id: optional(uuid), title: name, kind: optional(oneOf(...nodeKinds.filter(k => k !== 'link'))),
    parentId: optional(uuid), parentPredicate: optional(oneOf('contains', 'belongs_to_module', 'has_step')),
    instanceOfId: optional(uuid), orderIndex: optional(integer), payload: optional(jsonRecord) },
  RenameSymbol: { nodeId: uuid, newName: name },
  UpdatePayload: { nodeId: uuid, payload: jsonRecord, replace: optional(bool) },
  DeleteNode: { nodeId: uuid },
  RestoreNode: { nodeId: uuid },
  CreateLink: { id: optional(uuid), sourceId: uuid, targetId: uuid, predicate: optional(name),
    orderIndex: optional(integer), slots: optional(jsonRecord) },
  NarrowLink: { linkId: uuid, predicate: name },
  UpdateLinkSlots: { linkId: uuid, slots: jsonRecord },
  MoveNode: { nodeId: uuid, fromParentId: optional(uuid), toParentId: uuid, predicate: optional(name), orderIndex: optional(integer) },
  DeleteLink: { linkId: uuid },
  ExtractCodeBlock: { sourceBlockId: uuid, startOffset: offset, endOffset: offset, newSymbolName: name,
    newBlockKind: oneOf(...blockKinds), exported: bool, moduleId: optional(uuid),
    replacementTemplate: optional(isText), extractedTemplate: optional(isText) },
  CreateCheckpoint: { name, description: optional(isText) },
  RestoreCheckpoint: { name },
  UndoOp: { op_seq: offset },
  RecordEvent: event,
};

function validateFields(value: Payload, rules: Rules) {
  for (const [field, valid] of Object.entries(rules)) check(valid(value[field]), field);
}

export function validateAction(input: unknown): asserts input is SemanticAction {
  check(object(input) && isText(input.type) && Object.hasOwn(actions, input.type), 'action');
  const rules = actions[input.type as SemanticAction['type']];
  for (const key of Object.keys(input)) check(key === 'type' || Object.hasOwn(rules, key), key);
  validateFields(input, rules);
}

export function validatePayload(kind: NodeKind, payload: Payload) {
  if (kind === 'thing') validateFields(payload, { text: optional(isText), isIndex: optional(bool),
    capabilities: optional(x => Array.isArray(x) && x.every(name)) });
  if (kind === 'event') validateFields(payload, event);
  if (kind === 'code_module') validateFields(payload, { filePath: name, language: oneOf('ts', 'tsx', 'css', 'html', 'json'),
    header: optional(isText), rawContent: optional(isText) });
  if (kind === 'code_block') {
    validateFields(payload, { symbolName: name, template: isText, exported: bool, blockKind: oneOf(...blockKinds) });
    const symbol = String(payload.symbolName);
    if (payload.blockKind !== 'statement' && payload.blockKind !== 'raw') {
      check(identifier.test(symbol) && !reserved.has(symbol), 'symbolName');
    }
  }
}
