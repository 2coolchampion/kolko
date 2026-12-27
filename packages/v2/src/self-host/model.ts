import type { CodeBlockPayload, CodeModulePayload } from '../types.ts';

function id(n: number) {
  return '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
}

export const SELF_HOST_PROJECT_ID = id(200);
export const SELF_HOST_IDS = {
  goalsIndex: id(201), workspaceGoal: id(202), navigationFeature: id(203), editorFeature: id(204),
  historyFeature: id(205), runnerFeature: id(206),
  packageModule: id(210), tsconfigModule: id(211), viteModule: id(212), htmlModule: id(213), stylesModule: id(214),
  typesModule: id(215), apiModule: id(216), brandingModule: id(217), graphNavigatorModule: id(218),
  nodeInspectorModule: id(219), codeBlockEditorModule: id(220), semanticHistoryBarModule: id(221),
  runnerControlBarModule: id(222), appModule: id(223), mainModule: id(224),
  nodeType: id(230), linkType: id(231), opType: id(232), checkpointType: id(233), diagnosticType: id(234),
  runnerType: id(235), stateType: id(236), previewType: id(237), studioPropsType: id(238), actionType: id(239),
  requestBlock: id(240), fetchStateBlock: id(241), dispatchActionBlock: id(242), fetchPreviewBlock: id(243),
  runRunnerBlock: id(244), workspaceBannerBlock: id(245), formatHeaderTitleBlock: id(246), formatOpBadgeBlock: id(247),
  computeNavProjectionBlock: id(250), graphNavigatorBlock: id(251), nodeInspectorBlock: id(252),
  parseReferencePillsBlock: id(253), codeBlockEditorBlock: id(254), semanticHistoryBarBlock: id(255),
  runnerControlBarBlock: id(256), appBlock: id(257), mountAppBlock: id(258), linkPanelBlock: id(259),
  moduleEditorBlock: id(260), previewBlock: id(261), childrenBlock: id(262), predicatesBlock: id(263),
};

export function ref(id: string) {
  return '{{ref:' + id + '}}';
}

export function block(id: string, symbolName: string, blockKind: CodeBlockPayload['blockKind'], template: string) {
  return { id, payload: { symbolName, blockKind, template, exported: true } };
}

export interface SeedModule {
  id: string;
  payload: CodeModulePayload;
  blocks?: ReturnType<typeof block>[];
  realizes?: string;
}
