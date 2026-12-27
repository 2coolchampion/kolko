import { dispatchAction } from './actions.ts';
import type { V2Store } from './store.ts';

function stable(n: number) {
  return '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
}

export const ONTOLOGY_IDS = {
  Thing: stable(1), Information: stable(2), Goal: stable(3), TargetGoal: stable(4),
  ConstraintGoal: stable(5), ValueGoal: stable(6), PolicyGoal: stable(7), System: stable(8),
  Feature: stable(9), AttributeFeature: stable(10), CapabilityFeature: stable(11),
  Event: stable(12), Action: stable(13), Process: stable(14), Verifier: stable(15),
  Runner: stable(16), UIComponent: stable(17), CodeModule: stable(18), CodeBlock: stable(19),
  CoreOntology: stable(20),
};

const { CoreOntology, ...terms } = ONTOLOGY_IDS;
type Term = keyof typeof terms;
const parents: Partial<Record<Term, Term>> = {
  TargetGoal: 'Goal', ConstraintGoal: 'Goal', ValueGoal: 'Goal', PolicyGoal: 'Goal',
  CapabilityFeature: 'Feature', AttributeFeature: 'Feature', Action: 'Event', Process: 'Event',
  CodeBlock: 'Information', CodeModule: 'Information', UIComponent: 'System',
};

export function seedCoreOntology(store: V2Store, infrastructure: string[] = []) {
  // Restore in reverse deletion order so cascaded links always have live endpoints.
  const deleted = new Set([CoreOntology, ...infrastructure].filter(id => store.getNode(id)?.deleted_at != null));
  let beforeOpSeq: number | undefined;
  while (deleted.size) {
    const page = store.listOpLog({ beforeOpSeq });
    if (!page.length) break;
    for (const op of page) {
      if (op.op_type === 'DeleteNode' && op.target_id && deleted.delete(op.target_id)) {
        dispatchAction(store, { type: 'RestoreNode', nodeId: op.target_id });
      }
    }
    beforeOpSeq = page.at(-1)!.op_seq;
  }
  if (!store.getNode(CoreOntology)) {
    dispatchAction(store, { type: 'CreateNode', id: CoreOntology, title: 'Core Ontology', payload: { isIndex: true } });
  }
  for (const title of Object.keys(terms) as Term[]) {
    const id = terms[title];
    if (!store.getNode(id)) dispatchAction(store, { type: 'CreateNode', id, title, parentId: CoreOntology });
    if (title === 'Thing' || store.getNode(id)?.deleted_at !== null) continue;
    const targetId = terms[parents[title] ?? 'Thing'];
    if (store.getNode(targetId)?.deleted_at === null && !store.listLinks({
      sourceId: id, targetId, predicate: 'subtype_of', includeDeleted: true,
    }).length) {
      dispatchAction(store, { type: 'CreateLink', sourceId: id, predicate: 'subtype_of', targetId });
    }
  }
}
