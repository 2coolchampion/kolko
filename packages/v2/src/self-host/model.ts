import type { CodeBlockPayload, CodeModulePayload } from '../types.ts';

function id(n: number) {
  return '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
}

export const SELF_HOST_PROJECT_ID = id(200);

export const SELF_HOST_IDS = {
  // Project goals, features, and multi-party process node
  goalsIndex: id(201),
  workspaceGoal: id(202),
  outlinerFeature: id(203),
  inspectorFeature: id(204),
  paletteFeature: id(205),
  runnerFeature: id(206),
  selfHostBuildPipelineNode: id(207),

  // Subgraph-scoped FilterLens nodes & justifying Goal
  goalSubgraphLenses: id(220),
  lensGoalsProof: id(221),
  lensModulesCode: id(222),
  lensOntologyTaxonomy: id(223),

  // Stable core code_block IDs preserved across UI generations
  workspaceBannerBlock: id(245),
  formatHeaderTitleBlock: id(246),
  formatOpBadgeBlock: id(247),
  appBlock: id(257),
  mountAppBlock: id(258),

  // Graph-native Pipeline nodes, ordered ActionStep nodes & justifying Goal
  goalPipelines: id(260),
  pipelineVerify: id(261),
  stepVerifyExport: id(262),
  stepVerifyTsc: id(263),
  stepVerifyRecord: id(264),
  pipelineRebuild: id(265),
  stepRebuildExport: id(266),
  stepRebuildTsc: id(267),
  stepRebuildVite: id(268),
  stepRebuildSwap: id(269),
  pipelineExport: id(270),
  stepExportCompile: id(271),
  stepExportWrite: id(272),
  pipelineCheckpoint: id(273),
  stepCheckpointCapture: id(274),
  stepCheckpointPin: id(275),

  // Self-hosted code_module IDs
  packageModule: id(300),
  tsconfigModule: id(301),
  viteModule: id(302),
  htmlModule: id(303),
  stylesModule: id(304),
  typesModule: id(305),
  apiModule: id(306),
  brandingModule: id(307),
  graphModelModule: id(308),
  iconsModule: id(309),
  commandPaletteModule: id(310),
  outlinerModule: id(311),
  inspectorModule: id(312),
  runnerModalModule: id(313),
  appModule: id(314),
  mainModule: id(315),

  // src/types.ts code_block IDs
  nodeType: id(330),
  linkType: id(331),
  opType: id(332),
  checkpointType: id(333),
  diagnosticType: id(334),
  runnerType: id(335),
  stateType: id(336),
  previewType: id(337),
  studioActionType: id(338),
  relationTypeDefType: id(339),
  subgraphLensType: id(340),
  graphActionStepType: id(341),
  graphPipelineType: id(342),
  rightRailPillType: id(343),
  traversalDirectionType: id(344),
  outlinerChildItemType: id(345),
  relationGroupType: id(346),
  viewOrderingType: id(347),
  runnerRequestType: id(348),
  themeModeType: id(349),

  // src/api.ts code_block IDs
  requestBlock: id(350),
  fetchStateBlock: id(351),
  dispatchActionBlock: id(352),
  fetchPreviewBlock: id(353),
  runRunnerBlock: id(354),

  // src/graphModel.ts code_block IDs
  ontologyRefsBlock: id(360),
  graphIndexType: id(361),
  outlinerOptionsType: id(362),
  refPillMatchType: id(363),
  buildGraphIndexBlock: id(364),
  isInstanceOfBlock: id(365),
  getRootIndexIdsBlock: id(366),
  getOrphanIdsBlock: id(367),
  getNearestSubgraphLensesBlock: id(368),
  getNodePipelinesBlock: id(369),
  getAllPipelinesBlock: id(370),
  deriveRightRailPillsBlock: id(371),
  getOutlinerChildrenBlock: id(372),
  groupChildrenByRelationBlock: id(373),
  getPathToRootBlock: id(374),
  getSiblingsOfBlock: id(375),
  computeSlidingWindowShiftBlock: id(376),
  parseReferencePillsBlock: id(377),

  // src/components/Icons.tsx code_block IDs
  iconNameType: id(380),
  iconComponentBlock: id(381),

  // Reserved code_block IDs for Phase 2B studio components
  commandPalettePropsType: id(390),
  commandPaletteBlock: id(391),
  outlinerPropsType: id(392),
  outlinerBlock: id(393),
  inspectorPropsType: id(394),
  inspectorBlock: id(395),
  runnerModalPropsType: id(396),
  runnerModalBlock: id(397),
} as const;

export type SelfHostIdKey = keyof typeof SELF_HOST_IDS;

export function ref(targetId: string) {
  return '{{ref:' + targetId + '}}';
}

export interface SeedBlock {
  id: string;
  payload: CodeBlockPayload;
}

export function block(
  blockId: string,
  symbolName: string,
  blockKind: CodeBlockPayload['blockKind'],
  template: string,
  exported = true,
): SeedBlock {
  return { id: blockId, payload: { symbolName, blockKind, template, exported } };
}

export interface SeedModule {
  id: string;
  payload: CodeModulePayload;
  blocks?: SeedBlock[];
  realizes?: string;
}
