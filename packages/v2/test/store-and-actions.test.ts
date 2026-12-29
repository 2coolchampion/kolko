import { expect, test } from 'vitest';
import { ONTOLOGY_IDS, RELATION_GOAL_IDS, RELATION_TYPE_IDS, dispatchAction, seedCoreOntology } from '../src/index.ts';
import { graph } from './fixture.ts';

test('one action creates a searchable node with a reified parent link', () => {
  const { store, thing } = graph();
  const parentId = thing('Project');
  const { result, op_seq } = dispatchAction(store, { type: 'CreateNode', title: 'Child', parentId, payload: { text: 'scaffold' } });
  expect(op_seq).toBe(2);
  expect(store.listNodes({ q: 'scaff' })).toMatchObject([{ id: result.id, contains_parent_count: 1 }]);
  const [link] = store.listLinks({ sourceId: parentId });
  expect(store.getNode(link!.id)).toMatchObject({ kind: 'link' });
  expect(store.listOpLog({ limit: 1 })[0]).toMatchObject({ op_type: 'CreateNode', target_id: result.id });
});

test('ontology is ordinary indexed graph data and seeding twice is inert', () => {
  const { store } = graph();
  seedCoreOntology(store);
  const seq = store.getCurrentOpSeq();
  seedCoreOntology(store);
  expect(store.getCurrentOpSeq()).toBe(seq);
  const roots = store.listNodes({ kind: 'thing' }).filter(n => !n.contains_parent_count);
  expect(roots).toMatchObject([{ title: 'Core Ontology', payload: { isIndex: true } }]);
  expect(store.listLinks({ sourceId: ONTOLOGY_IDS.TargetGoal, predicate: 'subtype_of' }))
    .toMatchObject([{ target_id: ONTOLOGY_IDS.Goal }]);
  const result = dispatchAction(store, { type: 'CreateNode', title: 'Ship', instanceOfId: ONTOLOGY_IDS.Goal });
  expect(store.listLinks({ sourceId: result.result.id })[0]?.predicate).toBe('instance_of');
});

test('self-explaining ontology seeds concepts, relation types, and justifying goals with zero hidden booleans', () => {
  const { store } = graph();
  seedCoreOntology(store);
  const seq = store.getCurrentOpSeq();
  seedCoreOntology(store);
  expect(store.getCurrentOpSeq()).toBe(seq);

  // Zero non-index orphans.
  const orphans = store.listNodes({ kind: 'thing' }).filter(n => !n.contains_parent_count && !n.payload.isIndex);
  expect(orphans).toEqual([]);

  // New ontology subsumption hierarchy.
  const subtype = (sourceId: string) => store.listLinks({ sourceId, predicate: 'subtype_of' }).map(l => l.target_id);
  expect(subtype(ONTOLOGY_IDS.RelationType)).toEqual([ONTOLOGY_IDS.Thing]);
  expect(subtype(ONTOLOGY_IDS.FilterLens)).toEqual([ONTOLOGY_IDS.Information]);
  expect(subtype(ONTOLOGY_IDS.StateMachine)).toEqual([ONTOLOGY_IDS.Process]);
  expect(subtype(ONTOLOGY_IDS.Pipeline)).toEqual([ONTOLOGY_IDS.StateMachine]);
  expect(subtype(ONTOLOGY_IDS.ActionStep)).toEqual([ONTOLOGY_IDS.Action]);

  // Every seeded concept realizes at least one core rule Goal.
  for (const id of [ONTOLOGY_IDS.RelationType, ONTOLOGY_IDS.FilterLens, ONTOLOGY_IDS.StateMachine,
    ONTOLOGY_IDS.Pipeline, ONTOLOGY_IDS.ActionStep]) {
    const goalIds = store.listLinks({ sourceId: id, predicate: 'realizes' }).map(l => l.target_id);
    expect(goalIds.length).toBeGreaterThan(0);
    for (const goalId of goalIds) {
      expect(store.listLinks({ sourceId: goalId, predicate: 'instance_of' }).map(l => l.target_id))
        .toEqual([ONTOLOGY_IDS.Goal]);
    }
  }

  // Every seeded RelationType node is classified via instance_of (no hidden booleans) and realizes its Goal.
  const expectedPredicates = ['contains', 'belongs_to_module', 'realizes', 'references', 'subtype_of', 'instance_of',
    'verified_by', 'depends_on', 'relates_to', 'asserts', 'defines_lens', 'has_routine', 'has_step', 'targets'] as const;
  expect(Object.keys(RELATION_TYPE_IDS)).toEqual([...expectedPredicates]);
  for (const predicate of expectedPredicates) {
    const id = RELATION_TYPE_IDS[predicate];
    const goalId = RELATION_GOAL_IDS[predicate];
    const node = store.getNode(id)!;
    expect(node).toMatchObject({ title: predicate, contains_parent_count: 1 });
    expect(node.payload.text).toEqual(expect.any(String));
    expect(node.payload.inverseLabel).toEqual(expect.any(String));
    expect(node.payload.isHierarchical).toEqual(expect.any(Boolean));
    expect(node.payload).not.toHaveProperty('isRelationType');
    expect(node.payload).not.toHaveProperty('isLensContract');
    expect(node.payload).not.toHaveProperty('isRoutine');
    expect(store.listLinks({ sourceId: id, predicate: 'instance_of' }).map(l => l.target_id))
      .toEqual([ONTOLOGY_IDS.RelationType]);
    expect(store.listLinks({ sourceId: id, predicate: 'realizes' }).map(l => l.target_id))
      .toEqual([goalId]);
    expect(store.listLinks({ sourceId: goalId, predicate: 'instance_of' }).map(l => l.target_id))
      .toEqual([ONTOLOGY_IDS.Goal]);
    expect(store.getNode(goalId)?.contains_parent_count).toBe(1);
  }
});

test('has_step counts as a hierarchical parent and rejects cycles including mixed containment cycles', () => {
  const { store, thing } = graph();
  seedCoreOntology(store);
  const pipeline = thing('Pipeline');
  const stepA = dispatchAction(store, {
    type: 'CreateNode', title: 'Step A', parentId: pipeline, parentPredicate: 'has_step',
    instanceOfId: ONTOLOGY_IDS.ActionStep,
  }).result.id;
  const stepB = dispatchAction(store, {
    type: 'CreateNode', title: 'Step B', parentId: stepA, parentPredicate: 'has_step',
  }).result.id;
  expect(store.getNode(stepA)?.contains_parent_count).toBe(1);
  expect(store.getNode(stepB)?.contains_parent_count).toBe(1);
  expect(() => dispatchAction(store, { type: 'CreateLink', sourceId: stepB, targetId: pipeline, predicate: 'has_step' }))
    .toThrow('Cycle');
  expect(() => dispatchAction(store, { type: 'CreateLink', sourceId: stepB, targetId: pipeline, predicate: 'contains' }))
    .toThrow('Cycle');
});

test.each(['contains', 'subtype_of', 'belongs_to_module', 'has_step'])('%s rejects cycles and self-links across edits', predicate => {
  const { store, thing } = graph();
  const a = thing('a'), b = thing('b'), c = thing('c');
  const edge = (sourceId: string, targetId: string, p = predicate) =>
    dispatchAction(store, { type: 'CreateLink', sourceId, targetId, predicate: p }).result;
  edge(a, b);
  edge(b, c);
  const related = edge(c, a, 'relates_to');
  const seq = store.getCurrentOpSeq();
  expect(() => edge(a, a, 'likes')).toThrow('Self-link');
  expect(() => edge(c, a)).toThrow('Cycle');
  expect(() => dispatchAction(store, { type: 'NarrowLink', linkId: related.id, predicate })).toThrow('Cycle');
  expect(() => dispatchAction(store, { type: 'MoveNode', nodeId: b, fromParentId: a, toParentId: c, predicate })).toThrow('Cycle');
  expect(store.getCurrentOpSeq()).toBe(seq);
  expect(store.listLinks({ sourceId: a })).toHaveLength(1);
});

test('meta-links survive narrowing, slot edits and reparenting in place', () => {
  const { store, thing } = graph();
  const a = thing('a'), b = thing('b'), c = thing('c');
  const { id } = dispatchAction(store, { type: 'CreateLink', sourceId: a, targetId: b, slots: { role: 'owner' } }).result;
  const meta = dispatchAction(store, { type: 'CreateLink', sourceId: c, targetId: id }).result;
  dispatchAction(store, { type: 'NarrowLink', linkId: id, predicate: 'contains' });
  dispatchAction(store, { type: 'UpdateLinkSlots', linkId: id, slots: { env: 'local' } });
  dispatchAction(store, { type: 'MoveNode', nodeId: b, fromParentId: a, toParentId: c, orderIndex: 9 });
  expect(store.getNodeDetail(b)).toMatchObject({ metaLinks: [meta],
    incomingLinks: [{ id, source_id: c, order_index: 9, slots: { role: 'owner', env: 'local' } }] });
});

test('rename and payload edits update search without accepting malformed symbols', () => {
  const { store, thing, block } = graph();
  const nodeId = block(thing('Module'), 'original', '123');
  for (const newName of [' ', 'not valid', 'class', 'x\0', '\ud800']) {
    expect(() => dispatchAction(store, { type: 'RenameSymbol', nodeId, newName })).toThrow('Invalid');
  }
  dispatchAction(store, { type: 'RenameSymbol', nodeId, newName: 'renamed' });
  dispatchAction(store, { type: 'UpdatePayload', nodeId, payload: { template: 'somethingElse' } });
  expect(store.listNodes({ q: 'original' })).toEqual([]);
  expect(store.listNodes({ q: 'something' })).toMatchObject([{ title: 'renamed', payload: { symbolName: 'renamed' } }]);
  expect(() => dispatchAction(store, { type: 'UpdatePayload', nodeId, payload: {}, replace: true })).toThrow('Invalid');
});

test('deleting a node tombstones nested annotations, restoring leaves earlier deletions alone', () => {
  const { store, thing } = graph();
  const a = thing('Parent'), b = thing('Nested', a), c = thing('Other');
  const edge = store.listLinks()[0]!;
  const meta = dispatchAction(store, { type: 'CreateLink', sourceId: c, targetId: edge.id }).result;
  const prior = dispatchAction(store, { type: 'CreateLink', sourceId: c, targetId: b }).result;
  dispatchAction(store, { type: 'DeleteLink', linkId: prior.id });
  dispatchAction(store, { type: 'DeleteNode', nodeId: b });
  expect(store.listLinks()).toEqual([]);
  expect(store.listNodes({ q: 'Nested' })).toEqual([]);
  expect(store.getNode(meta.id)?.deleted_at).toBeTypeOf('number');
  dispatchAction(store, { type: 'RestoreNode', nodeId: b });
  expect(store.listLinks().map(l => l.id).sort()).toEqual([edge.id, meta.id].sort());
  expect(store.listNodes({ q: 'Nested' })).toHaveLength(1);
});

test('surgical undo preserves independent edits and rejects duplicate or conflicting inverses', () => {
  const { store, thing, block } = graph();
  const id = block(thing('Module'), 'original', '123');
  const rename = (newName: string) => dispatchAction(store, { type: 'RenameSymbol', nodeId: id, newName });
  const first = rename('second');
  const other = thing('Later');
  dispatchAction(store, { type: 'UpdatePayload', nodeId: id, payload: { template: '456' } });
  const undo = (op_seq: number) => dispatchAction(store, { type: 'UndoOp', op_seq });
  undo(first.op_seq);
  expect(store.getNode(other)?.title).toBe('Later');
  expect(store.getNode(id)).toMatchObject({ title: 'original', payload: { symbolName: 'original', template: '456' } });
  const same = rename('second');
  expect(() => undo(first.op_seq)).toThrow('already undone');
  rename('third');
  expect(() => undo(same.op_seq)).toThrow('changed');
  expect(() => undo(1)).toThrow('linked');
  expect(store.getNode(id)?.title).toBe('third');
});

test('named checkpoints restore exact graph snapshots across undos, deletions and prior restores', () => {
  const { store, thing } = graph();
  const a = thing('One'), b = thing('Two', a);
  const snapshot = () => ({ nodes: store.listNodes({ includeDeleted: true }), links: store.listLinks({ includeDeleted: true }) });
  const first = snapshot();
  const save = (name: string) => dispatchAction(store, { type: 'CreateCheckpoint', name });
  const restore = (name: string) => dispatchAction(store, { type: 'RestoreCheckpoint', name });
  expect(save('initial').result.op_seq).toBe(2);
  expect(() => save('initial')).toThrow('exists');
  const op = dispatchAction(store, { type: 'RenameSymbol', nodeId: a, newName: 'Change' });
  thing('Three', b);
  const second = snapshot();
  save('middle');
  dispatchAction(store, { type: 'UndoOp', op_seq: op.op_seq });
  dispatchAction(store, { type: 'DeleteNode', nodeId: b });
  restore('initial');
  expect(snapshot()).toEqual(first);
  restore('middle');
  expect(snapshot()).toEqual(second);
  expect(store.listNodes({ q: 'Change' })).toHaveLength(1);
  dispatchAction(store, { type: 'UndoOp', op_seq: op.op_seq });
  restore('initial');
  expect(snapshot()).toEqual(first);
  expect(store.listOpLog({ limit: 1 })[0]?.op_type).toBe('RestoreCheckpoint');
});

test('extract is one reversible edit with an exact slice, module ownership, pill and reference', () => {
  const { store, thing, module, block } = graph();
  const moduleId = module(thing('project'), 'main.ts');
  const sourceBlockId = block(moduleId, 'value', 'const value = 2 + 3;');
  const seq = store.getCurrentOpSeq();
  const { result, op_seq } = dispatchAction(store, { type: 'ExtractCodeBlock', sourceBlockId,
    startOffset: 14, endOffset: 19, newSymbolName: 'sum', newBlockKind: 'const', exported: false });
  expect(op_seq).toBe(seq + 1);
  expect(store.getNodeDetail(sourceBlockId)).toMatchObject({
    node: { payload: { template: 'const value = {{ref:' + result.newBlockId + '}};' } },
    references: [{ id: result.newBlockId, payload: { template: '2 + 3' } }],
    outgoingLinks: [{ predicate: 'references', target_id: result.newBlockId }],
  });
  expect(store.listLinks({ sourceId: moduleId, predicate: 'belongs_to_module' })).toHaveLength(2);
  dispatchAction(store, { type: 'UndoOp', op_seq });
  expect(store.getNode(sourceBlockId)?.payload.template).toBe('const value = 2 + 3;');
  expect(store.getNode(result.newBlockId)).toBeNull();
  expect(store.listLinks({ sourceId: moduleId })).toHaveLength(1);
});

test('diagnostics follow event insertion order per project, even in the same millisecond', () => {
  const { store, thing } = graph();
  const project = thing('Project');
  const other = thing('Other');
  const target = thing('File', project);
  function record(targetId: string, message: string) {
    return dispatchAction(store, { type: 'RecordEvent', opSeq: store.getCurrentOpSeq(), eventType: 'verification',
      targetId, summary: 'TypeScript', status: message ? 'invalid' : 'valid',
      diagnostics: message ? [{ filePath: 'file.ts', line: 1, column: 1, code: 'TS1', message,
        nodeId: target, symbolName: 'file' }] : [] });
  }
  record(other, 'Other diagnostics');
  for (let i = 0; i < 15; i++) record(project, 'Problem ' + i);
  expect(store.getLatestDiagnostics(project)[0]?.message).toBe('Problem 14');
  record(project, '');
  expect(store.getLatestDiagnostics(project)).toEqual([]);
  expect(store.getLatestDiagnostics()).toMatchObject([{ message: 'Other diagnostics' }]);
});

test('a later relationship prevents unsafe undo, leaving every original association and index entry intact', () => {
  const { store, thing } = graph();
  const a = thing('Parent'), b = thing('Child', a);
  const c = thing('Peer');
  const op = dispatchAction(store, { type: 'MoveNode', nodeId: b, fromParentId: a, toParentId: c });
  dispatchAction(store, { type: 'CreateLink', sourceId: b, targetId: a, predicate: 'contains' });
  const state = store.getStateSnapshot();
  expect(() => dispatchAction(store, { type: 'UndoOp', op_seq: op.op_seq })).toThrow('Cycle');
  expect(store.getStateSnapshot()).toEqual(state);
  expect(store.listNodes({ q: 'Child' })).toMatchObject([{ id: b, contains_parent_count: 1 }]);
});

test('one inverse restores a deleted node, both reified links and the search projection', () => {
  const { store, thing } = graph();
  const parent = thing('Parent');
  const child = thing('Child', parent);
  const link = store.listLinks()[0]!;
  dispatchAction(store, { type: 'CreateLink', sourceId: child, targetId: link.id });
  const initial = store.listLinks();
  const op = dispatchAction(store, { type: 'DeleteNode', nodeId: parent });
  expect(store.listLinks()).toEqual([]);
  dispatchAction(store, { type: 'UndoOp', op_seq: op.op_seq });
  expect(store.listLinks()).toEqual(initial);
  expect(store.listNodes({ q: 'Parent' })).toMatchObject([{ id: parent }]);
});

test('invalid JSON values never produce lossy operations', () => {
  const { store, thing } = graph();
  const nodeId = thing('Test');
  const cycle: Record<string, unknown> = {};
  cycle.self = cycle;
  for (const value of [Infinity, NaN, 1n, () => 1, cycle]) {
    expect(() => dispatchAction(store, { type: 'UpdatePayload', nodeId, payload: { nested: [value] } })).toThrow('Invalid');
  }
  expect(store.getCurrentOpSeq()).toBe(1);
});

test('checkpoint replay switches a reused UUID between a thing and its exact reified link', () => {
  const { store, thing } = graph();
  const sourceId = thing('Source'), targetId = thing('Target');
  const original = dispatchAction(store, { type: 'CreateLink', sourceId, targetId });
  const { id } = original.result;
  const linkNode = store.getNode(id);
  dispatchAction(store, { type: 'CreateCheckpoint', name: 'link' });
  dispatchAction(store, { type: 'UndoOp', op_seq: original.op_seq });
  dispatchAction(store, { type: 'CreateNode', id, title: 'Reused' });
  const replacement = store.getNode(id);
  dispatchAction(store, { type: 'CreateCheckpoint', name: 'thing' });
  dispatchAction(store, { type: 'RestoreCheckpoint', name: 'link' });
  expect(store.getNode(id)).toEqual(linkNode);
  expect(store.listLinks()).toEqual([original.result]);
  dispatchAction(store, { type: 'RestoreCheckpoint', name: 'thing' });
  expect(store.getNode(id)).toEqual(replacement);
  expect(store.listLinks({ includeDeleted: true })).toEqual([]);
});

test('rename keeps the module path in sync and requires NarrowLink for predicates', () => {
  const { store, thing, module } = graph();
  const nodeId = module(thing('project'), 'main.ts');
  const link = store.listLinks()[0]!;
  expect(() => dispatchAction(store, { type: 'RenameSymbol', nodeId: link.id, newName: 'other' })).toThrow('Invalid nodeId');
  dispatchAction(store, { type: 'RenameSymbol', nodeId, newName: 'src/index.ts' });
  expect(store.getNode(nodeId)).toMatchObject({ title: 'src/index.ts', payload: { filePath: 'src/index.ts' } });
});

test('undo cannot strand references in tombstones or link slots', () => {
  const { store, thing } = graph();
  const a = thing('a'), b = thing('b');
  const { result, op_seq } = dispatchAction(store, { type: 'CreateNode', title: 'target' });
  const text = '{{ref:' + result.id + '}}';
  const undo = () => dispatchAction(store, { type: 'UndoOp', op_seq });
  const slot = dispatchAction(store, { type: 'CreateLink', sourceId: a, targetId: b, slots: { text } });
  expect(undo).toThrow('still referenced');
  dispatchAction(store, { type: 'UndoOp', op_seq: slot.op_seq });
  dispatchAction(store, { type: 'UpdatePayload', nodeId: a, payload: { text } });
  dispatchAction(store, { type: 'DeleteNode', nodeId: a });
  expect(undo).toThrow('still referenced');
});
