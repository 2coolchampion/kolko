import { randomUUID } from 'node:crypto';
import { renameDeclaration } from './rename.ts';
import { undo } from './history.ts';
import { validateAction, validatePayload } from './validation.ts';
import type { CodeBlockPayload, Checkpoint, KolkoLink, KolkoNode, Payload, SemanticAction } from '../types.ts';
import { check, conflict, missing, type Transaction, type V2Store } from './store.ts';

type ActionResult<A extends SemanticAction> =
  A extends { type: 'CreateLink' | 'NarrowLink' | 'UpdateLinkSlots' | 'MoveNode' | 'DeleteLink' } ? KolkoLink :
  A extends { type: 'ExtractCodeBlock' } ? { newBlockId: string; sourceBlockId: string } :
  A extends { type: 'CreateCheckpoint' | 'RestoreCheckpoint' } ? Checkpoint :
  A extends { type: 'UndoOp' } ? { undone: number } : KolkoNode;

export function dispatchAction<A extends SemanticAction>(store: V2Store, action: A): { op_seq: number; result: ActionResult<A> };
export function dispatchAction(store: V2Store, action: SemanticAction) {
  validateAction(action);
  return store.write<unknown>(action, tx => execute(store, tx, action));
}

function execute(store: V2Store, tx: Transaction, action: SemanticAction) {
  const now = Date.now();
  function active(id: string) {
    const item = tx.get(id);
    if (!item || item.node.deleted_at !== null) missing('No active node ' + id);
    return item;
  }
  function create(kind: KolkoNode['kind'], title: string, payload: Payload, id: string = randomUUID()): KolkoNode {
    validatePayload(kind, payload);
    if (tx.get(id)) conflict('Duplicate node');
    const node = { id, kind, title, payload, created_at: now, updated_at: now, deleted_at: null };
    tx.put({ node });
    return node;
  }
  function connect(sourceId: string, targetId: string, predicate = 'relates_to', orderIndex = 0, slots: Payload = {}, id?: string) {
    active(sourceId);
    active(targetId);
    const node = create('link', predicate, {}, id);
    const link = { id: node.id, predicate, source_id: sourceId, target_id: targetId,
      order_index: orderIndex, slots, created_at: now, updated_at: now, deleted_at: null };
    tx.put({ node, link });
    return link;
  }

  switch (action.type) {
    case 'CreateNode': {
      const result = create(action.kind ?? 'thing', action.title, action.payload ?? {}, action.id);
      if (action.parentId) connect(action.parentId, result.id, action.parentPredicate ?? 'contains', action.orderIndex);
      if (action.instanceOfId) connect(result.id, action.instanceOfId, 'instance_of');
      return { result, target: result.id };
    }
    case 'CreateLink': {
      const result = connect(action.sourceId, action.targetId, action.predicate, action.orderIndex, action.slots, action.id);
      return { result, target: result.id };
    }
    case 'NarrowLink':
    case 'UpdateLinkSlots': {
      const { node, link } = active(action.linkId);
      check(link, 'linkId');
      if (action.type === 'NarrowLink') node.title = link.predicate = action.predicate;
      else link.slots = { ...link.slots, ...action.slots };
      node.updated_at = link.updated_at = now;
      tx.put({ node, link });
      return { result: link, target: link.id };
    }
    case 'MoveNode': {
      const { nodeId, fromParentId, toParentId, predicate = 'contains', orderIndex } = action;
      active(toParentId);
      active(nodeId);
      const parents = store.listLinks({ sourceId: fromParentId, targetId: nodeId, predicate });
      const edge = parents.find(l => l.source_id === toParentId) ?? parents[0];
      if (!edge && fromParentId) missing('No such parent');
      if (!edge) return { result: connect(toParentId, nodeId, predicate, orderIndex), target: nodeId };
      if (parents.length > 1 && edge.source_id !== toParentId) conflict('Specify which parent to move from');
      const { node } = active(edge.id);
      edge.source_id = toParentId;
      edge.order_index = orderIndex ?? edge.order_index;
      edge.updated_at = node.updated_at = now;
      tx.put({ node, link: edge });
      return { result: edge, target: nodeId };
    }
    case 'RenameSymbol':
    case 'UpdatePayload': {
      const item = active(action.nodeId);
      const { node } = item;
      if (action.type === 'RenameSymbol') {
        check(node.kind !== 'link', 'nodeId');
        node.title = action.newName;
        if (node.kind === 'code_module') node.payload.filePath = action.newName;
        if (node.kind === 'code_block') {
          validatePayload(node.kind, { ...node.payload, symbolName: action.newName });
          node.payload.template = renameDeclaration(node.payload as CodeBlockPayload, action.newName);
          node.payload.symbolName = action.newName;
        }
      } else {
        node.payload = action.replace ? action.payload : { ...node.payload, ...action.payload };
      }
      validatePayload(node.kind, node.payload);
      node.updated_at = now;
      tx.put(item);
      return { result: node, target: node.id };
    }
    case 'DeleteNode':
    case 'DeleteLink': {
      const target = action.type === 'DeleteLink' ? action.linkId : action.nodeId;
      const root = active(target);
      if (action.type === 'DeleteLink') check(root.link, 'linkId');
      const affected = new Set([target]);
      for (const id of affected) {
        const item = active(id);
        item.node.deleted_at = item.node.updated_at = now;
        if (item.link) item.link.deleted_at = item.link.updated_at = now;
        tx.put(item);
        for (const edge of store.listLinks({ sourceId: id })) affected.add(edge.id);
        for (const edge of store.listLinks({ targetId: id })) affected.add(edge.id);
      }
      const result = tx.get(target)!;
      return { result: action.type === 'DeleteLink' ? result.link! : result.node, target };
    }
    case 'RestoreNode': {
      const target = action.nodeId;
      const root = tx.get(target) ?? missing();
      if (root.node.deleted_at === null) conflict('Node already active');
      const deletion = tx.history(0).find(op => op.target_id === target &&
        (op.op_type === 'DeleteNode' || op.op_type === 'DeleteLink') &&
        op.inverse.changes.some(c => c.id === target && c.after?.node.deleted_at === root.node.deleted_at));
      if (!deletion) conflict('Restore the deleted endpoint first');
      for (const { id } of deletion.inverse.changes) {
        const item = tx.get(id) ?? missing();
        if (item.node.deleted_at !== root.node.deleted_at) conflict('Deletion has changed');
        item.node.deleted_at = null;
        item.node.updated_at = now;
        if (item.link) {
          item.link.deleted_at = null;
          item.link.updated_at = now;
        }
        tx.put(item);
      }
      return { result: tx.get(target)!.node, target };
    }
    case 'UndoOp': return undo(store, tx, action.op_seq);
    case 'CreateCheckpoint': {
      const result = { id: randomUUID(), name: action.name, description: action.description ?? '',
        op_seq: store.getCurrentOpSeq(), created_at: now };
      tx.checkpoint(result);
      return { result, target: result.id };
    }
    case 'RestoreCheckpoint': {
      const result = store.listCheckpoints().find(cp => cp.name === action.name) ?? missing('Unknown checkpoint');
      // Audit-only entries have no changes. Prior restores and undos carry their own graph deltas.
      for (const op of tx.history(result.op_seq + 1)) {
        for (const { id, before } of op.inverse.changes) {
          if (before) tx.put(before);
          else tx.remove(id);
        }
      }
      tx.restoredTo(result.op_seq);
      return { result, target: result.id };
    }
    case 'ExtractCodeBlock': {
      const { sourceBlockId, startOffset, endOffset, newBlockKind, newSymbolName, exported } = action;
      const { node } = active(sourceBlockId);
      check(node.kind === 'code_block', 'sourceBlockId');
      const template = String(node.payload.template);
      check(startOffset < endOffset && endOffset <= template.length, 'extraction range');
      const owner = store.listLinks({ targetId: sourceBlockId }).find(l =>
        (l.predicate === 'belongs_to_module' || l.predicate === 'contains') && active(l.source_id).node.kind === 'code_module');
      const moduleId = action.moduleId ?? owner?.source_id;
      check(moduleId && active(moduleId).node.kind === 'code_module', 'moduleId');
      const block = create('code_block', newSymbolName, { blockKind: newBlockKind, symbolName: newSymbolName,
        exported, template: action.extractedTemplate ?? template.slice(startOffset, endOffset) });
      const replacement = action.replacementTemplate ?? '{{ref:' + block.id + '}}' + (newBlockKind === 'function' ? '()' : '');
      node.payload.template = template.slice(0, startOffset) + replacement + template.slice(endOffset);
      validatePayload(node.kind, node.payload);
      node.updated_at = now;
      tx.put({ node });
      connect(moduleId, block.id, 'belongs_to_module', (owner?.order_index ?? 0) - 1);
      connect(sourceBlockId, block.id, 'references');
      return { result: { newBlockId: block.id, sourceBlockId }, target: sourceBlockId };
    }
    case 'RecordEvent': {
      const { type, ...payload } = action;
      check(payload.opSeq <= store.getCurrentOpSeq(), 'opSeq');
      const result = create('event', payload.summary, payload);
      const targets = new Set([payload.targetId, ...(payload.diagnostics ?? []).map(d => d.nodeId)]);
      for (const id of targets) {
        if (id && (id === payload.targetId || tx.get(id)?.node.deleted_at === null)) connect(result.id, id, 'targets');
      }
      if (payload.verifierId) connect(result.id, payload.verifierId, 'verified_by');
      return { result, target: result.id };
    }
  }
}
