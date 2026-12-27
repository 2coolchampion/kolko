import { dispatchAction } from '../kernel/actions.ts';
import { ONTOLOGY_IDS, seedCoreOntology } from '../kernel/ontology.ts';
import type { V2Store } from '../kernel/store.ts';
import { SELF_HOST_IDS as ids, SELF_HOST_PROJECT_ID as projectId, type SeedModule } from './model.ts';
import { infrastructure, foundation } from './foundation.ts';
import { navigation, inspector } from './graph.ts';
import { editor } from './editor.ts';
import { history, runner } from './controls.ts';
import { app, main } from './app.ts';

export { SELF_HOST_IDS, SELF_HOST_PROJECT_ID } from './model.ts';

export function seedSelfHostingProject(store: V2Store) {
  if (store.getNode(projectId)) return;
  seedCoreOntology(store);
  function realizes(sourceId: string, targetId: string) {
    dispatchAction(store, { type: 'CreateLink', sourceId, targetId, predicate: 'realizes' });
  }
  dispatchAction(store, { type: 'CreateNode', id: projectId, kind: 'thing', title: 'Kolko v2.0',
    instanceOfId: ONTOLOGY_IDS.System,
    payload: { isIndex: true, text: 'Self-hosting Kolko v2.0 application stored as a data-structures-first graph.' } });
  dispatchAction(store, { type: 'CreateNode', id: ids.goalsIndex, parentId: projectId,
    title: 'Goals & Features', payload: { isIndex: true } });
  dispatchAction(store, { type: 'CreateNode', id: ids.workspaceGoal, parentId: ids.goalsIndex,
    title: 'Self-Hosting Data-Structures-First Workspace', instanceOfId: ONTOLOGY_IDS.Goal });
  realizes(projectId, ids.workspaceGoal);
  const features = [
    [ids.navigationFeature, 'Computed Roots & Virtual Orphans'],
    [ids.editorFeature, 'Declaration/Block Code Editor with UUID Pills'],
    [ids.historyFeature, 'Semantic VCS & Named Checkpoints'],
    [ids.runnerFeature, 'One-Way TypeScript Export & Local Runner'],
  ] as const;
  features.forEach(([id, title], index) => {
    dispatchAction(store, { type: 'CreateNode', id, title, parentId: ids.goalsIndex, orderIndex: index + 1,
      instanceOfId: ONTOLOGY_IDS.Feature });
    realizes(id, ids.workspaceGoal);
  });

  const modules: SeedModule[] = [...infrastructure, ...foundation, navigation, inspector, editor, history, runner, app, main];
  modules.forEach(({ id, payload, blocks, realizes: target }, index) => {
    dispatchAction(store, { type: 'CreateNode', id, title: payload.filePath, kind: 'code_module', payload,
      parentId: projectId, orderIndex: index + 1, instanceOfId: ONTOLOGY_IDS.CodeModule });
    blocks?.forEach((declaration, position) => {
      dispatchAction(store, { type: 'CreateNode', id: declaration.id, kind: 'code_block',
        title: declaration.payload.symbolName, payload: declaration.payload, instanceOfId: ONTOLOGY_IDS.CodeBlock,
        parentId: id, parentPredicate: 'belongs_to_module', orderIndex: (position + 1) * 1024 });
      realizes(declaration.id, target ?? ids.workspaceGoal);
    });
  });
  dispatchAction(store, { type: 'CreateCheckpoint', name: 'bootstrap-v2.0',
    description: 'Initial self-hosting Kolko v2.0 snapshot' });
}
