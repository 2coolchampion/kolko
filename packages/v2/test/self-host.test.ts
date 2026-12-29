import ts from 'typescript';
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import {
  bootstrapV2Workspace,
  compileProject,
  createLocalRunner,
  dispatchAction,
  openV2Store,
  ONTOLOGY_IDS,
  seedSelfHostingProject,
  SELF_HOST_IDS as ids,
  SELF_HOST_PROJECT_ID as projectId,
} from '../src/index.ts';
import { graph, workspace } from './fixture.ts';

const EXPECTED_MODULES = [
  'package.json',
  'tsconfig.json',
  'vite.config.ts',
  'index.html',
  'src/styles.css',
  'src/types.ts',
  'src/api.ts',
  'src/branding.ts',
  'src/graphModel.ts',
  'src/components/Icons.tsx',
  'src/components/OutlinerGuides.tsx',
  'src/components/CommandPalette.tsx',
  'src/components/UniversalInspector.tsx',
  'src/components/ExecutionRunnerModal.tsx',
  'src/App.tsx',
  'src/main.tsx',
];

test('seed creates 16 clean modules, subgraph lenses, graph-native pipelines, and zero orphans', () => {
  const { store } = graph();
  seedSelfHostingProject(store);
  const seq = store.getCurrentOpSeq();
  seedSelfHostingProject(store);
  expect(store.getCurrentOpSeq()).toBe(seq);
  expect(store.listCheckpoints()).toMatchObject([
    {
      name: 'bootstrap-v2.0',
      op_seq: seq - 1,
      description: 'Initial self-hosting Kolko v2.0 snapshot',
    },
  ]);

  expect(store.listLinks({ sourceId: projectId, predicate: 'instance_of' })[0]?.target_id).toBe(
    ONTOLOGY_IDS.System,
  );
  expect(store.listLinks({ sourceId: ids.workspaceBannerBlock, predicate: 'realizes' })[0]?.target_id).toBe(
    ids.workspaceGoal,
  );
  expect(store.listNodes().some((n) => n.title === 'Orphans')).toBe(false);
  expect(store.getNode(ids.appBlock)?.payload.template).toContain(
    '{{ref:' + ids.formatHeaderTitleBlock + '}}',
  );

  // Subgraph-scoped FilterLens nodes attached via defines_lens (no hidden booleans)
  const projectLenses = store
    .listLinks({ sourceId: projectId, predicate: 'defines_lens' })
    .map((l) => l.target_id);
  expect(projectLenses).toEqual(expect.arrayContaining([ids.lensGoalsProof, ids.lensModulesCode]));
  const ontologyLenses = store
    .listLinks({ sourceId: ONTOLOGY_IDS.CoreOntology, predicate: 'defines_lens' })
    .map((l) => l.target_id);
  expect(ontologyLenses).toEqual([ids.lensOntologyTaxonomy]);
  for (const lensId of [ids.lensGoalsProof, ids.lensModulesCode, ids.lensOntologyTaxonomy]) {
    expect(store.listLinks({ sourceId: lensId, predicate: 'instance_of' })[0]?.target_id).toBe(
      ONTOLOGY_IDS.FilterLens,
    );
    expect(store.listLinks({ sourceId: lensId, predicate: 'realizes' })[0]?.target_id).toBe(
      ids.goalSubgraphLenses,
    );
  }

  // Graph-native Pipeline & ordered ActionStep nodes
  const routines = store
    .listLinks({ sourceId: projectId, predicate: 'has_routine' })
    .map((l) => l.target_id);
  expect(routines).toEqual([
    ids.pipelineVerify,
    ids.pipelineRebuild,
    ids.pipelineExport,
    ids.pipelineCheckpoint,
  ]);
  const expectedStepCounts: Array<[string, number, string]> = [
    [ids.pipelineVerify, 3, 'verify'],
    [ids.pipelineRebuild, 4, 'rebuild'],
    [ids.pipelineExport, 2, 'export'],
    [ids.pipelineCheckpoint, 2, 'checkpoint'],
  ];
  for (const [pipelineId, count, task] of expectedStepCounts) {
    expect(store.listLinks({ sourceId: pipelineId, predicate: 'instance_of' })[0]?.target_id).toBe(
      ONTOLOGY_IDS.Pipeline,
    );
    expect(store.listLinks({ sourceId: pipelineId, predicate: 'realizes' })[0]?.target_id).toBe(
      ids.goalPipelines,
    );
    expect(store.getNode(pipelineId)?.payload.runnerTask).toBe(task);
    const steps = store.listLinks({ sourceId: pipelineId, predicate: 'has_step' });
    expect(steps).toHaveLength(count);
    for (const stepLink of steps) {
      expect(store.listLinks({ sourceId: stepLink.target_id, predicate: 'instance_of' })[0]?.target_id).toBe(
        ONTOLOGY_IDS.ActionStep,
      );
      expect(store.listLinks({ sourceId: stepLink.target_id, predicate: 'realizes' })[0]?.target_id).toBe(
        ids.goalPipelines,
      );
    }
  }

  // Multi-party process node connected via binary links
  const buildDeps = store
    .listLinks({ sourceId: ids.selfHostBuildPipelineNode, predicate: 'depends_on' })
    .map((l) => store.getNode(l.target_id)?.title);
  expect(buildDeps).toEqual(
    expect.arrayContaining(['Kolko v2.0', 'Local Runner', 'TypeScript', 'Vite build']),
  );

  // Clean one-way export: all 16 modules, zero warnings, zero Kolko metadata comments
  const { files, sourceMap, warnings } = compileProject(store, projectId);
  expect(warnings).toEqual([]);
  expect(Object.keys(files).sort()).toEqual([...EXPECTED_MODULES].sort());
  expect(files['src/App.tsx']).toContain("import { formatHeaderTitle, formatOpBadge } from './branding';");
  expect(files['src/App.tsx']).toContain('formatHeaderTitle()');
  expect(files['src/components/OutlinerGuides.tsx']).toMatch(/import type .* from '\.\.\/types';/);
  expect(files['src/main.tsx']).toContain("import { App } from './App';");
  for (const [path, content] of Object.entries(files)) {
    if (!path.startsWith('src/') || !/\.tsx?$/.test(path)) continue;
    expect(sourceMap[path]?.length).toBeGreaterThan(0);
    expect(content).not.toMatch(/\{\{ref:[\da-f-]+\}\}|(?:\/\/|\/\*)[^\n]*(?:kolko|missing-ref)/i);
  }
});

function liveAssets(dist: string) {
  const assets = join(dist, 'assets');
  const files = readdirSync(assets).sort();
  const html = readFileSync(join(dist, 'index.html'), 'utf8');
  const js = files.find((file) => file.endsWith('.js'));
  const css = files.find((file) => file.endsWith('.css'));
  expect(js).toBeDefined();
  expect(css).toBeDefined();
  expect(html).toContain('./assets/' + js);
  expect(html).toContain('./assets/' + css);
  return {
    html,
    js: readFileSync(join(assets, js!), 'utf8'),
    assets: files.map((file) => [file, readFileSync(join(assets, file))]),
  };
}

test('self-edit, rename symbol, verify, publish, reject broken code, and restore checkpoint', async () => {
  const { dir, store } = graph();
  seedSelfHostingProject(store);
  const distDir = join(dir, 'dist');
  const runner = createLocalRunner(store, { exportDir: join(dir, 'export'), distDir });

  async function publish() {
    const seq = store.getCurrentOpSeq();
    const result = await runner.buildAndReload(projectId);
    if (!result.ok) throw new Error(JSON.stringify(result.diagnostics));
    expect(result.distDir).toBe(distDir);
    expect(store.listNodes({ kind: 'event' }).map((n) => n.payload)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ eventType: 'verification', status: 'valid', opSeq: seq }),
        expect.objectContaining({ eventType: 'build', status: 'valid', opSeq: seq }),
      ]),
    );
    return liveAssets(distDir);
  }

  const original = 'kolko';
  const initialBundle = await publish();
  expect(initialBundle.js).toContain(original);

  dispatchAction(store, { type: 'CreateCheckpoint', name: 'before-self-edit' });
  const callerTemplate = store.getNode(ids.appBlock)?.payload.template;

  // Lossless symbol rename + live banner edit
  dispatchAction(store, {
    type: 'RenameSymbol',
    nodeId: ids.formatHeaderTitleBlock,
    newName: 'formatStudioHeader',
  });
  const edited = 'Kolko Studio Live!';
  const nodeId = ids.workspaceBannerBlock;
  dispatchAction(store, {
    type: 'UpdatePayload',
    nodeId,
    payload: { template: "export const WORKSPACE_BANNER = '" + edited + "';" },
  });

  // App block raw template keeps UUID ref untouched while compiled output updates automatically
  expect(store.getNode(ids.appBlock)?.payload.template).toBe(callerTemplate);
  const appSource = compileProject(store, projectId).files['src/App.tsx'];
  expect(appSource).toContain("import { formatOpBadge, formatStudioHeader } from './branding';");
  expect(appSource).toContain('formatStudioHeader()');
  expect(appSource).not.toContain('formatHeaderTitle');

  const working = await publish();
  expect(working.js).toContain(edited);

  // Deliberate TypeScript error fails buildAndReload, maps diagnostic to workspaceBannerBlock, preserves dist/
  const edit = dispatchAction(store, {
    type: 'UpdatePayload',
    nodeId,
    payload: { template: "export const WORKSPACE_BANNER: number = 'broken';" },
  });
  const failure = await runner.buildAndReload(projectId);
  expect(failure.ok).toBe(false);
  if (failure.ok) throw new Error('Invalid source was published');
  expect(failure.diagnostics).toContainEqual(expect.objectContaining({ code: 'TS2322', nodeId }));

  const reader = openV2Store(dir);
  try {
    expect(reader.getNode(failure.eventId)?.payload).toMatchObject({
      eventType: 'verification',
      status: 'invalid',
      opSeq: edit.op_seq,
      targetId: projectId,
    });
    expect(reader.getLatestDiagnostics(projectId)).toEqual(failure.diagnostics);
  } finally {
    reader.close();
  }
  expect(liveAssets(distDir)).toEqual(working);

  // Restore checkpoint recovers cleanly
  dispatchAction(store, { type: 'RestoreCheckpoint', name: 'before-self-edit' });
  const restored = await publish();
  expect(restored.js).not.toContain(edited);
  expect(store.getLatestDiagnostics(projectId)).toEqual([]);
  expect(compileProject(store, projectId).files['src/App.tsx']).toContain('formatHeaderTitle()');
}, 90000);

test('restoring the bootstrap checkpoint still permits verification with the embedded runner', async () => {
  const { dir, store } = graph();
  seedSelfHostingProject(store);
  const runner = createLocalRunner(store, { exportDir: join(dir, 'export') });
  dispatchAction(store, { type: 'RestoreCheckpoint', name: 'bootstrap-v2.0' });
  const result = await runner.buildAndReload(projectId);
  expect(result.ok).toBe(true);
  expect(store.getNode(runner.getStatus().runnerId)?.title).toBe('Local Runner');
}, 30000);

test('first boot builds from SQLite and subsequent starts keep edits and the active bundle', async () => {
  const dataDir = workspace();
  const options = { dataDir, distDir: join(dataDir, 'live'), exportDir: join(dataDir, 'source') };
  const first = await bootstrapV2Workspace(options);
  let seq: number;
  try {
    expect(first.projectId).toBe(projectId);
    expect(liveAssets(options.distDir).js).toContain('kolko-v2-theme');
    expect(readFileSync(join(options.exportDir, '.kolko-sourcemap.json'), 'utf8')).toContain(
      ids.appBlock,
    );
    seq = dispatchAction(first.store, {
      type: 'UpdatePayload',
      nodeId: ids.workspaceBannerBlock,
      payload: { template: 'export const WORKSPACE_BANNER: string = false;' },
    }).op_seq;
  } finally {
    await Promise.all([first.close(), first.close()]);
  }
  const restart = await bootstrapV2Workspace(options);
  try {
    expect(restart.store.getCurrentOpSeq()).toBe(seq);
    expect(restart.store.getNode(ids.workspaceBannerBlock)?.payload.template).toContain('false');
  } finally {
    await restart.close();
  }
  await expect(bootstrapV2Workspace({ dataDir, seed: false })).rejects.toThrow(/bootstrap.*TS2322/i);
}, 30000);

// Exercise the generated Outliner Studio modules with the same React dependencies as local build.
function loadStudio() {
  const { dir, store } = graph();
  seedSelfHostingProject(store);
  const exportDir = join(dir, 'export');
  const runner = createLocalRunner(store, { exportDir });
  const { files } = runner.exportProject(projectId);
  const output = join(exportDir, 'render');
  mkdirSync(join(output, 'components'), { recursive: true });
  writeFileSync(join(output, 'package.json'), '{"type":"commonjs"}');
  for (const [fileName, source] of Object.entries(files)) {
    if (!/^src\/.*\.tsx?$/.test(fileName)) continue;
    const { outputText } = ts.transpileModule(source, {
      fileName,
      compilerOptions: {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.CommonJS,
        jsx: ts.JsxEmit.ReactJSX,
      },
    });
    writeFileSync(join(output, fileName.slice(4).replace(/\.tsx?$/, '.js')), outputText);
  }
  const load = createRequire(join(output, 'main.js'));
  const { createElement } = load('react');
  const { renderToStaticMarkup } = load('react-dom/server');
  const graphModel = load('./graphModel');

  function makeIndex() {
    const state = { ...store.getStateSnapshot(), runner: runner.getStatus() };
    return { state, index: graphModel.buildGraphIndex(state) };
  }

  function render(componentFile: string, exportName: string, extra: Record<string, unknown> = {}): string {
    const { state, index } = makeIndex();
    const component = load('./components/' + componentFile)[exportName];
    return renderToStaticMarkup(createElement(component, { index, state, projectId, ...extra }));
  }

  return { store, graphModel, makeIndex, render };
}

test('graphModel computes zero orphans, explicit root indexes, subgraph lenses, and pipelines', () => {
  const { store, graphModel, makeIndex, render } = loadStudio();
  const initial = makeIndex().index;
  expect(graphModel.getOrphanIds(initial)).toEqual([]);
  expect(graphModel.getRootIndexIds(initial).sort()).toEqual(
    [ONTOLOGY_IDS.CoreOntology, projectId].sort(),
  );

  // Links and events marked isIndex must remain excluded from Root Indexes and Orphans
  const link = store.listLinks()[0]!;
  dispatchAction(store, {
    type: 'CreateNode',
    kind: 'event',
    title: 'Build',
    payload: {
      isIndex: true,
      eventType: 'build',
      status: 'valid',
      summary: 'passed',
      opSeq: store.getCurrentOpSeq(),
    },
  });
  dispatchAction(store, { type: 'UpdatePayload', nodeId: link.id, payload: { isIndex: true } });

  const { index } = makeIndex();
  const rootIds = graphModel.getRootIndexIds(index);
  const orphanIds = graphModel.getOrphanIds(index);
  expect(orphanIds).toEqual([]);
  expect(rootIds).toHaveLength(2);

  // Nearest subgraph lenses resolved up containment / module edges
  const appLenses = graphModel.getNearestSubgraphLenses(index, ids.appBlock);
  expect(appLenses.map((l: { name: string }) => l.name)).toEqual(
    expect.arrayContaining(['Goals & Proof', 'Modules & Code']),
  );
  const ontologyLenses = graphModel.getNearestSubgraphLenses(index, ONTOLOGY_IDS.Goal);
  expect(ontologyLenses.map((l: { name: string }) => l.name)).toEqual(['Ontology Taxonomy']);

  // Node pipelines resolved from has_routine with ordered steps and runnerTask
  const pipelines = graphModel.getNodePipelines(index, projectId);
  expect(pipelines).toHaveLength(4);
  expect(pipelines.map((p: { task: string }) => p.task)).toEqual([
    'verify',
    'rebuild',
    'export',
    'checkpoint',
  ]);
  expect(pipelines[0].steps).toHaveLength(3);

  // Render OutlinerGuides, UniversalInspector, and CommandPalette trigger cleanly via SSR
  const noop = () => undefined;
  const noopAsync = async () => true;
  const outlinerHtml = render('OutlinerGuides', 'OutlinerGuides', {
    rootIds,
    orphanIds,
    focusedRootId: null,
    subgraphLenses: appLenses,
    enabledPredicates: null,
    onChangeEnabledPredicates: noop,
    ordering: { mode: 'grouped' },
    onChangeOrdering: noop,
    selectedNodeId: projectId,
    onSelectNode: noop,
    onInspectNode: noop,
    onReroot: noop,
    onDispatch: noopAsync,
  });
  expect(outlinerHtml).toContain('Kolko v2.0');
  expect(outlinerHtml).toContain('Core Ontology');

  const inspectorHtml = render('UniversalInspector', 'UniversalInspector', {
    nodeId: ids.appBlock,
    historyTrail: [ids.appBlock],
    highlightNonce: 0,
    onNavigate: noop,
    onBack: noop,
    onJumpTrail: noop,
    onClose: noop,
    onReroot: noop,
    onOpenRunner: noop,
    onDispatch: noopAsync,
  });
  expect(inspectorHtml).toContain('App');
  expect(inspectorHtml).toContain('formatHeaderTitle');

  const paletteHtml = render('CommandPalette', 'CommandPalette', {
    open: false,
    onOpenChange: noop,
    focusedRootId: null,
    subgraphLenses: appLenses,
    enabledPredicates: null,
    onChangeEnabledPredicates: noop,
    onSelectNode: noop,
    onInspectNode: noop,
    onReroot: noop,
    onOpenRunner: noop,
    onDispatch: noopAsync,
    theme: 'light',
    onToggleTheme: noop,
  });
  expect(paletteHtml).toContain('Search nodes, lenses, routines');
});

test('parseReferencePills deduplicates repeated UUID pills cleanly', () => {
  const { graphModel } = loadStudio();
  const pill = '{{ref:' + ids.workspaceBannerBlock + '}}';
  const parsed = graphModel.parseReferencePills(pill + ' + ' + pill);
  expect(parsed).toHaveLength(1);
  expect(parsed[0]).toMatchObject({ id: ids.workspaceBannerBlock, count: 2 });
});
