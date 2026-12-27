import type { Payload } from '../types.ts';
import { conflict, missing, type Op, type Transaction, type V2Store } from './store.ts';
import { validatePayload } from './validation.ts';

function equal(a: unknown, b: unknown) {
  return JSON.stringify(a) === JSON.stringify(b);
}

// Revert just the fields the operation changed. A later body edit can coexist with a rename.
function revertFields(current: Payload, before: Payload, after: Payload, row = true) {
  for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (equal(before[key], after[key])) continue;
    if (row && (key === 'payload' || key === 'slots')) {
      revertFields(current[key] as Payload, before[key] as Payload, after[key] as Payload, false);
    } else if (row && key === 'updated_at') {
      if (current[key] === after[key]) current[key] = before[key];
    } else {
      if (!equal(current[key], after[key])) conflict(key + ' changed since this operation');
      if (Object.hasOwn(before, key)) Object.defineProperty(current, key, {
        value: before[key], writable: true, enumerable: true, configurable: true,
      });
      else delete current[key];
    }
  }
}

function activeOperation(history: Op[], seq: number) {
  let ceiling = Infinity;
  for (const op of history) {
    if (op.op_seq > ceiling) continue;
    if (op.inverse.restoredTo !== undefined) ceiling = op.inverse.restoredTo;
    if (op.payload.type === 'UndoOp' && op.payload.op_seq === seq) conflict('Operation already undone');
    if (op.op_seq === seq) {
      if (['CreateCheckpoint', 'RestoreCheckpoint', 'UndoOp'].includes(op.op_type)) conflict('Cannot undo history metadata');
      return op;
    }
  }
  if (seq > ceiling) conflict('Operation already reverted');
  return missing('Unknown operation');
}

export function undo(store: V2Store, tx: Transaction, seq: number) {
  const op = activeOperation(tx.history(seq), seq);
  const removed = new Set<string>();
  for (const { id, before, after } of op.inverse.changes) {
    const current = tx.get(id);
    if (!after || !current || current.node.deleted_at !== after.node.deleted_at) conflict('Node has changed');
    if (!before) {
      if (!equal(current, after)) conflict('Created item has changed');
      removed.add(id);
      tx.remove(id);
      continue;
    }
    revertFields(current.node, before.node, after.node);
    if (current.link && before.link && after.link) revertFields(current.link, before.link, after.link);
    validatePayload(current.node.kind, current.node.payload);
    tx.put(current);
  }
  if (removed.size) {
    for (const node of store.listNodes({ includeDeleted: true })) {
      const current = tx.get(node.id);
      if (!current) continue;
      const text = JSON.stringify([current.node.payload, current.link?.slots]);
      for (const id of removed) if (text.includes('{{ref:' + id + '}}')) conflict('Node still referenced');
    }
  }
  return { target: op.target_id!, result: { undone: seq } };
}
