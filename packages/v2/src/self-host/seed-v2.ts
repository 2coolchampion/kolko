import { dispatchAction } from '../kernel/actions.ts';
import { ONTOLOGY_IDS, seedCoreOntology } from '../kernel/ontology.ts';
import type { V2Store } from '../kernel/store.ts';
import { SELF_HOST_IDS as ids, SELF_HOST_PROJECT_ID as projectId, type SeedModule } from './model.ts';
import { infrastructure, foundation } from './foundation.ts';
import { iconsModule } from './icons.ts';
import { outlinerModule } from './outliner.ts';
import { paletteModule } from './palette.ts';
import { inspectorModule } from './inspector.ts';
import { runnerModalModule } from './runner.ts';
import { app, main } from './app.ts';

export { SELF_HOST_IDS, SELF_HOST_PROJECT_ID } from './model.ts';

// Stable IDs shared with packages/v2/src/runner/local-runner.ts so links resolve before runner boot.
const LOCAL_RUNNER_ID = '00000000-0000-4000-8000-000000000101';
const TSC_VERIFIER_ID = '00000000-0000-4000-8000-000000000102';
const VITE_VERIFIER_ID = '00000000-0000-4000-8000-000000000103';

export function seedSelfHostingProject(store: V2Store) {
  if (store.getNode(projectId)) return;
  seedCoreOntology(store);

  function link(sourceId: string, predicate: string, targetId: string, orderIndex = 0) {
    if (!store.listLinks({ sourceId, targetId, predicate }).length) {
      dispatchAction(store, { type: 'CreateLink', sourceId, targetId, predicate, orderIndex });
    }
  }
  function realizes(sourceId: string, targetId: string) {
    link(sourceId, 'realizes', targetId);
  }

  function ensureToolNode(id: string, title: string, instanceOfId: string, capabilities: string[]) {
    if (!store.getNode(id)) {
      dispatchAction(store, {
        type: 'CreateNode',
        id,
        title,
        parentId: ONTOLOGY_IDS.CoreOntology,
        instanceOfId,
        payload: { capabilities },
      });
    }
  }
  ensureToolNode(LOCAL_RUNNER_ID, 'Local Runner', ONTOLOGY_IDS.Runner, ['shell:tsc', 'shell:vite']);
  ensureToolNode(TSC_VERIFIER_ID, 'TypeScript', ONTOLOGY_IDS.Verifier, ['shell:tsc']);
  ensureToolNode(VITE_VERIFIER_ID, 'Vite build', ONTOLOGY_IDS.Verifier, ['shell:vite']);

  // 1. Root Index: Kolko v2.0
  dispatchAction(store, {
    type: 'CreateNode',
    id: projectId,
    kind: 'thing',
    title: 'Kolko v2.0',
    instanceOfId: ONTOLOGY_IDS.System,
    payload: {
      isIndex: true,
      text: 'Self-hosting Kolko v2.0 application stored as a data-structures-first graph.',
    },
  });

  // 2. Goals, Features & multi-party Self-Host Build Pipeline (reified binary links)
  dispatchAction(store, {
    type: 'CreateNode',
    id: ids.goalsIndex,
    parentId: projectId,
    title: 'Goals & Features',
    payload: {
      isIndex: false,
      text: 'Goals, user-facing features, and architectural justifications for Kolko v2.0.',
    },
  });
  dispatchAction(store, {
    type: 'CreateNode',
    id: ids.workspaceGoal,
    parentId: ids.goalsIndex,
    title: 'Self-Hosting Data-Structures-First Workspace',
    instanceOfId: ONTOLOGY_IDS.Goal,
    payload: {
      text: 'Keep the entire Kolko v2.0 Studio editable, verifiable, and rebuildable from its own graph.',
    },
  });
  realizes(projectId, ids.workspaceGoal);

  const features = [
    [ids.outlinerFeature, 'Universal Outliner Explorer'],
    [ids.inspectorFeature, 'Universal Node & Code Inspector'],
    [ids.paletteFeature, 'Universal Search & Command Palette'],
    [ids.runnerFeature, 'Graph-Native Execution Runner & Local Build'],
  ] as const;
  features.forEach(([id, title], index) => {
    dispatchAction(store, {
      type: 'CreateNode',
      id,
      title,
      parentId: ids.goalsIndex,
      orderIndex: (index + 1) * 10,
      instanceOfId: ONTOLOGY_IDS.Feature,
    });
    realizes(id, ids.workspaceGoal);
  });

  dispatchAction(store, {
    type: 'CreateNode',
    id: ids.selfHostBuildPipelineNode,
    parentId: projectId,
    orderIndex: 2,
    title: 'Self-Host Build Pipeline',
    instanceOfId: ONTOLOGY_IDS.Process,
    payload: {
      text: 'Multi-party process coordinating Kolko v2.0, Local Runner, TypeScript, and Vite build using ordinary binary links.',
    },
  });
  realizes(ids.selfHostBuildPipelineNode, ids.workspaceGoal);
  link(ids.selfHostBuildPipelineNode, 'depends_on', projectId, 10);
  link(ids.selfHostBuildPipelineNode, 'depends_on', LOCAL_RUNNER_ID, 20);
  link(ids.selfHostBuildPipelineNode, 'depends_on', TSC_VERIFIER_ID, 30);
  link(ids.selfHostBuildPipelineNode, 'depends_on', VITE_VERIFIER_ID, 40);

  // 3. Subgraph-scoped FilterLens nodes (classified via instance_of -> FilterLens)
  dispatchAction(store, {
    type: 'CreateNode',
    id: ids.goalSubgraphLenses,
    parentId: ids.goalsIndex,
    orderIndex: 100,
    title: 'Goal: Discover Subgraph Filters via FilterLens Nodes',
    instanceOfId: ONTOLOGY_IDS.Goal,
    payload: {
      text: 'Subgraph-scoped defines_lens contracts keep the Explorer domain-agnostic and prevent global filter bloat.',
    },
  });

  const lenses: Array<{
    id: string;
    ownerId: string;
    title: string;
    text: string;
    predicates: string[];
    orderIndex: number;
  }> = [
    {
      id: ids.lensGoalsProof,
      ownerId: projectId,
      title: 'Goals & Proof',
      text: 'Focus on goals, realizations, verification events, and linked pipelines.',
      predicates: ['realizes', 'verified_by', 'has_routine'],
      orderIndex: 10,
    },
    {
      id: ids.lensModulesCode,
      ownerId: projectId,
      title: 'Modules & Code',
      text: 'Focus on exported TypeScript modules, declaration code blocks, and UUID references.',
      predicates: ['contains', 'belongs_to_module', 'references'],
      orderIndex: 20,
    },
    {
      id: ids.lensOntologyTaxonomy,
      ownerId: ONTOLOGY_IDS.CoreOntology,
      title: 'Ontology Taxonomy',
      text: 'Explore ontology subsumption, type classification, and justifying goals.',
      predicates: ['subtype_of', 'instance_of', 'realizes', 'contains'],
      orderIndex: 10,
    },
  ];
  for (const lens of lenses) {
    dispatchAction(store, {
      type: 'CreateNode',
      id: lens.id,
      parentId: lens.ownerId,
      orderIndex: 500 + lens.orderIndex,
      title: lens.title,
      instanceOfId: ONTOLOGY_IDS.FilterLens,
      payload: { text: lens.text, predicates: lens.predicates },
    });
    link(lens.ownerId, 'defines_lens', lens.id, lens.orderIndex);
    realizes(lens.id, ids.goalSubgraphLenses);
  }

  // 4. Graph-native Pipeline & ordered ActionStep nodes
  dispatchAction(store, {
    type: 'CreateNode',
    id: ids.goalPipelines,
    parentId: ids.goalsIndex,
    orderIndex: 110,
    title: 'Goal: Model Executable Pipelines as Inspectable Graph Nodes',
    instanceOfId: ONTOLOGY_IDS.Goal,
    payload: {
      text: 'Strict separation of information vs. execution: viewing nodes never runs side effects, and runnable routines live explicitly as Pipeline and ActionStep nodes.',
    },
  });

  const pipelines: Array<{
    id: string;
    title: string;
    text: string;
    runnerTask: 'verify' | 'rebuild' | 'export' | 'checkpoint';
    orderIndex: number;
    steps: Array<{ id: string; title: string; text: string }>;
  }> = [
    {
      id: ids.pipelineVerify,
      title: 'Verify System Subgraph (tsc)',
      text: 'Export clean TypeScript files and run local tsc --noEmit verification.',
      runnerTask: 'verify',
      orderIndex: 10,
      steps: [
        { id: ids.stepVerifyExport, title: 'Export clean TypeScript modules', text: 'Compile graph modules and declaration blocks into clean .ts/.tsx files.' },
        { id: ids.stepVerifyTsc, title: 'Run local tsc --noEmit', text: 'Invoke the local TypeScript verifier against exported source files.' },
        { id: ids.stepVerifyRecord, title: 'Record Verification Event & map diagnostics', text: 'Pin results to op_seq and map errors via .kolko-sourcemap.json.' },
      ],
    },
    {
      id: ids.pipelineRebuild,
      title: 'Build & Reload Self (v2)',
      text: 'Verify TypeScript, bundle the live UI with Vite, swap active bundle, and reload.',
      runnerTask: 'rebuild',
      orderIndex: 20,
      steps: [
        { id: ids.stepRebuildExport, title: 'Compile graph to clean TypeScript & CSS', text: 'Resolve UUID references into clean relative imports and stylesheets.' },
        { id: ids.stepRebuildTsc, title: 'Gate on tsc --noEmit verification', text: 'Abort cleanly before touching the live bundle if type-checking fails.' },
        { id: ids.stepRebuildVite, title: 'Bundle self-hosted React app with Vite', text: 'Build a fresh dist/ bundle from the verified TypeScript export.' },
        { id: ids.stepRebuildSwap, title: 'Atomically swap live bundle & reload', text: 'Publish the verified bundle and refresh the browser window.' },
      ],
    },
    {
      id: ids.pipelineExport,
      title: 'Export Graph to Disk',
      text: 'Compile graph modules into standard files + sidecar .kolko-sourcemap.json.',
      runnerTask: 'export',
      orderIndex: 30,
      steps: [
        { id: ids.stepExportCompile, title: 'Resolve UUID pills & generate relative imports', text: 'Produce clean source files with zero Kolko metadata comments.' },
        { id: ids.stepExportWrite, title: 'Atomically write files & source map to disk', text: 'Persist exported source files and sidecar .kolko-sourcemap.json.' },
      ],
    },
    {
      id: ids.pipelineCheckpoint,
      title: 'Create Semantic Checkpoint',
      text: 'Pin a lightweight named pointer to the current semantic op_seq.',
      runnerTask: 'checkpoint',
      orderIndex: 40,
      steps: [
        { id: ids.stepCheckpointCapture, title: 'Capture current op_seq pointer', text: 'Read the latest append-only semantic operation sequence number.' },
        { id: ids.stepCheckpointPin, title: 'Save named rollback checkpoint', text: 'Record a named checkpoint pointing to that exact op_seq.' },
      ],
    },
  ];
  for (const pipeline of pipelines) {
    dispatchAction(store, {
      type: 'CreateNode',
      id: pipeline.id,
      parentId: projectId,
      orderIndex: 600 + pipeline.orderIndex,
      title: pipeline.title,
      instanceOfId: ONTOLOGY_IDS.Pipeline,
      payload: { text: pipeline.text, runnerTask: pipeline.runnerTask },
    });
    realizes(pipeline.id, ids.goalPipelines);
    link(projectId, 'has_routine', pipeline.id, pipeline.orderIndex);
    link(LOCAL_RUNNER_ID, 'has_routine', pipeline.id, pipeline.orderIndex);
    pipeline.steps.forEach((step, idx) => {
      dispatchAction(store, {
        type: 'CreateNode',
        id: step.id,
        title: step.title,
        parentId: pipeline.id,
        parentPredicate: 'has_step',
        orderIndex: (idx + 1) * 10,
        instanceOfId: ONTOLOGY_IDS.ActionStep,
        payload: { text: step.text },
      });
      realizes(step.id, ids.goalPipelines);
    });
  }

  // 5. All 16 self-hosted code_module + code_block nodes
  const modules: SeedModule[] = [
    ...infrastructure,
    ...foundation,
    iconsModule,
    outlinerModule,
    paletteModule,
    inspectorModule,
    runnerModalModule,
    app,
    main,
  ];
  modules.forEach(({ id, payload, blocks, realizes: target }, index) => {
    dispatchAction(store, {
      type: 'CreateNode',
      id,
      title: payload.filePath,
      kind: 'code_module',
      payload,
      parentId: projectId,
      orderIndex: index + 1,
      instanceOfId: ONTOLOGY_IDS.CodeModule,
    });
    blocks?.forEach((declaration, position) => {
      dispatchAction(store, {
        type: 'CreateNode',
        id: declaration.id,
        kind: 'code_block',
        title: declaration.payload.symbolName,
        payload: declaration.payload,
        instanceOfId: ONTOLOGY_IDS.CodeBlock,
        parentId: id,
        parentPredicate: 'belongs_to_module',
        orderIndex: (position + 1) * 1024,
      });
      realizes(declaration.id, target ?? ids.workspaceGoal);
    });
  });

  // 6. Baseline semantic checkpoint
  dispatchAction(store, {
    type: 'CreateCheckpoint',
    name: 'bootstrap-v2.0',
    description: 'Initial self-hosting Kolko v2.0 snapshot',
  });
}
