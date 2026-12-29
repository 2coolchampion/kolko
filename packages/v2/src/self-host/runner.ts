import { block, ref, SELF_HOST_IDS as ids, type SeedModule } from './model.ts';

export const runnerModalModule: SeedModule = {
  id: ids.runnerModalModule,
  realizes: ids.runnerFeature,
  payload: {
    filePath: 'src/components/ExecutionRunnerModal.tsx',
    language: 'tsx',
    header: "import { useEffect, useMemo, useRef, useState } from 'react';\nimport { createPortal } from 'react-dom';",
  },
  blocks: [
    block(
      ids.runnerModalPropsType,
      'ExecutionRunnerModalProps',
      'interface',
      `export interface ExecutionRunnerModalProps {
  index: ${ref(ids.graphIndexType)};
  state: ${ref(ids.stateType)};
  projectId: string;
  request: ${ref(ids.runnerRequestType)};
  onClose: () => void;
  onInspectNode: (nodeId: string) => void;
  onDispatch: (action: ${ref(ids.studioActionType)}) => Promise<boolean>;
  onRefreshState: () => Promise<void>;
  onDirtyCheck?: () => boolean;
}`,
    ),
    block(
      ids.runnerModalBlock,
      'ExecutionRunnerModal',
      'component',
      `type RunnerTab = 'pipelines' | 'preview' | 'history';
type RunPhase = 'idle' | 'running' | 'valid' | 'invalid';

interface LogEntry {
  id: number;
  text: string;
  tone: 'neutral' | 'valid' | 'invalid';
}

function formatRunTime(ts: number): string {
  if (!Number.isFinite(ts) || ts <= 0) return '—';
  try {
    return new Date(ts).toISOString().replace('T', ' ').slice(0, 19);
  } catch {
    return String(ts);
  }
}

function taskButtonLabel(task: ${ref(ids.graphPipelineType)}['task']): string {
  if (task === 'verify') return 'Run Verification';
  if (task === 'rebuild') return 'Rebuild & Reload';
  if (task === 'export') return 'Export Source';
  if (task === 'checkpoint') return 'Save Checkpoint';
  if (task === 'preview') return 'Open Export Preview';
  return 'Run Routine';
}

export function ExecutionRunnerModal(props: ${ref(ids.runnerModalPropsType)}) {
  const {
    index,
    state,
    projectId,
    request,
    onClose,
    onInspectNode,
    onDispatch,
    onRefreshState,
    onDirtyCheck,
  } = props;

  const [activeTab, setActiveTab] = useState<RunnerTab>(request.initialTab ?? 'pipelines');

  const nodePipelines = useMemo(
    () => ${ref(ids.getNodePipelinesBlock)}(index, request.targetNodeId),
    [index, request.targetNodeId],
  );
  const allPipelines = useMemo(() => ${ref(ids.getAllPipelinesBlock)}(index), [index]);
  const pipelines = nodePipelines.length > 0 ? nodePipelines : allPipelines;
  const usingFallbackList = nodePipelines.length === 0 && allPipelines.length > 0;

  const [selectedPipelineId, setSelectedPipelineId] = useState<string>(() => {
    if (request.pipelineNodeId && pipelines.some((p) => p.pipelineNodeId === request.pipelineNodeId)) {
      return request.pipelineNodeId;
    }
    return pipelines[0]?.pipelineNodeId ?? '';
  });

  useEffect(() => {
    setActiveTab(request.initialTab ?? 'pipelines');
  }, [request.initialTab, request.targetNodeId]);

  useEffect(() => {
    if (request.pipelineNodeId && pipelines.some((p) => p.pipelineNodeId === request.pipelineNodeId)) {
      setSelectedPipelineId(request.pipelineNodeId);
    } else if (
      pipelines.length > 0 &&
      !pipelines.some((p) => p.pipelineNodeId === selectedPipelineId)
    ) {
      setSelectedPipelineId(pipelines[0]!.pipelineNodeId);
    }
  }, [request.pipelineNodeId, pipelines, selectedPipelineId]);

  const activePipeline = useMemo(
    () => pipelines.find((p) => p.pipelineNodeId === selectedPipelineId) ?? pipelines[0],
    [pipelines, selectedPipelineId],
  );

  // Runner execution state
  const [runPhase, setRunPhase] = useState<RunPhase>('idle');
  const [completedCount, setCompletedCount] = useState(0);
  const [failedStepIndex, setFailedStepIndex] = useState<number | null>(null);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [runDiagnostics, setRunDiagnostics] = useState<${ref(ids.diagnosticType)}[]>([]);
  const [recordedEventId, setRecordedEventId] = useState<string | null>(null);
  const [runError, setRunError] = useState<string | null>(null);
  const [exportSummary, setExportSummary] = useState<{
    fileCount: number;
    opSeq: number;
    warnings: string[];
  } | null>(null);

  // Checkpoint form (shared by checkpoint pipeline & history tab)
  const [cpName, setCpName] = useState('');
  const [cpDesc, setCpDesc] = useState('');
  const [cpBusy, setCpBusy] = useState(false);

  // Export preview state
  const [preview, setPreview] = useState<${ref(ids.previewType)} | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<string>('src/App.tsx');
  const previewAttemptSeqRef = useRef<number | null>(null);

  // Escape dismisses ONLY this modal layer
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onClose]);

  const loadPreview = async () => {
    setPreviewLoading(true);
    setPreviewError(null);
    try {
      const data = await ${ref(ids.fetchPreviewBlock)}(projectId);
      setPreview(data);
      const fileKeys = Object.keys(data.files).sort((a, b) => a.localeCompare(b));
      if (fileKeys.includes('src/App.tsx')) {
        setSelectedFile((prev) => (prev === '.kolko-sourcemap.json' || fileKeys.includes(prev) ? prev : 'src/App.tsx'));
      } else if (fileKeys.length > 0) {
        setSelectedFile((prev) => (prev === '.kolko-sourcemap.json' || fileKeys.includes(prev) ? prev : fileKeys[0]!));
      }
    } catch (err) {
      setPreviewError(err instanceof Error ? err.message : 'Failed to load export preview');
    } finally {
      setPreviewLoading(false);
    }
  };

  useEffect(() => {
    if (
      activeTab === 'preview' &&
      (!preview || preview.opSeq !== state.opSeq) &&
      !previewLoading &&
      previewAttemptSeqRef.current !== state.opSeq
    ) {
      previewAttemptSeqRef.current = state.opSeq;
      void loadPreview();
    }
  }, [activeTab, state.opSeq, preview, previewLoading]);

  const latestEvent = useMemo(() => {
    let best: ${ref(ids.nodeType)} | null = null;
    for (const node of index.nodes.values()) {
      if (node.kind !== 'event') continue;
      if (!best || node.created_at > best.created_at) best = node;
    }
    return best;
  }, [index]);

  const recordedEventNode = recordedEventId ? index.nodes.get(recordedEventId) : latestEvent;

  const pushLog = (text: string, tone: LogEntry['tone'] = 'neutral') => {
    setLogs((prev) => [...prev, { id: prev.length + 1, text, tone }]);
  };

  const resetRunView = () => {
    setRunPhase('idle');
    setCompletedCount(0);
    setFailedStepIndex(null);
    setLogs([]);
    setRunDiagnostics([]);
    setRecordedEventId(null);
    setRunError(null);
    setExportSummary(null);
  };

  const handleSelectPipeline = (pipelineNodeId: string) => {
    if (pipelineNodeId === selectedPipelineId || runPhase === 'running') return;
    resetRunView();
    setSelectedPipelineId(pipelineNodeId);
  };

  const handleInspectAndClose = (nodeId: string) => {
    onInspectNode(nodeId);
    onClose();
  };

  const confirmDirtyIfNeeded = () => {
    if (onDirtyCheck && onDirtyCheck()) {
      return window.confirm(
        'You have unsaved edits in the Inspector. Continue running against the currently saved graph state?',
      );
    }
    return true;
  };

  const handleSaveCheckpoint = async (e?: { preventDefault: () => void }) => {
    e?.preventDefault();
    const name = cpName.trim();
    if (!name || cpBusy) return;
    setCpBusy(true);
    setRunError(null);
    try {
      const ok = await onDispatch({
        type: 'CreateCheckpoint',
        name,
        description: cpDesc.trim() || undefined,
      });
      if (ok) {
        setCpName('');
        setCpDesc('');
        if (activePipeline?.task === 'checkpoint') {
          setCompletedCount(activePipeline.steps.length);
          setRunPhase('valid');
          pushLog('Saved checkpoint "' + name + '" at op_seq ' + state.opSeq, 'valid');
        }
      }
    } finally {
      setCpBusy(false);
    }
  };

  const handleRunPipeline = async () => {
    if (!activePipeline || runPhase === 'running') return;
    const task = activePipeline.task;

    if (task === 'preview') {
      setActiveTab('preview');
      return;
    }

    if (task === 'checkpoint') {
      await handleSaveCheckpoint();
      return;
    }

    if (!task) return;
    if (!confirmDirtyIfNeeded()) return;

    resetRunView();
    setRunPhase('running');
    const totalSteps = activePipeline.steps.length;
    pushLog('Starting "' + activePipeline.title + '" (' + task + ') on op_seq #' + state.opSeq);

    try {
      const res = await ${ref(ids.runRunnerBlock)}(task, projectId);
      if (res.eventId) setRecordedEventId(res.eventId);

      if (task === 'export') {
        const fileCount = res.files ? Object.keys(res.files).length : 0;
        setExportSummary({ fileCount, opSeq: res.opSeq, warnings: res.warnings ?? [] });
        setCompletedCount(totalSteps);
        setRunPhase('valid');
        pushLog(
          'Exported ' + fileCount + ' clean files at op_seq #' + res.opSeq,
          'valid',
        );
        if (res.warnings && res.warnings.length > 0) {
          pushLog('Warnings: ' + res.warnings.join(' | '), 'invalid');
        }
        return;
      }

      if (task === 'verify') {
        const diags = res.diagnostics ?? [];
        setRunDiagnostics(diags);
        await onRefreshState();
        if (res.ok) {
          setCompletedCount(totalSteps);
          setRunPhase('valid');
          pushLog('Verification passed at op_seq #' + res.opSeq, 'valid');
        } else {
          setFailedStepIndex(Math.min(1, Math.max(0, totalSteps - 1)));
          setCompletedCount(Math.min(1, totalSteps));
          setRunPhase('invalid');
          pushLog(
            'Verification failed with ' + diags.length + ' diagnostic(s) at op_seq #' + res.opSeq,
            'invalid',
          );
        }
        return;
      }

      if (task === 'rebuild') {
        const diags = res.diagnostics ?? [];
        setRunDiagnostics(diags);
        if (res.ok) {
          setCompletedCount(totalSteps);
          setRunPhase('valid');
          pushLog('Self-compile succeeded at op_seq #' + res.opSeq + ' — reloading studio…', 'valid');
          window.setTimeout(() => {
            window.location.reload();
          }, 450);
        } else {
          await onRefreshState();
          const hasTsError = diags.some((d) => d.code.startsWith('TS'));
          const failIdx = Math.min(hasTsError ? 1 : 2, Math.max(0, totalSteps - 1));
          setFailedStepIndex(failIdx);
          setCompletedCount(failIdx);
          setRunPhase('invalid');
          pushLog(
            'Rebuild failed with ' + diags.length + ' diagnostic(s) — live UI preserved.',
            'invalid',
          );
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Runner request failed';
      setRunError(msg);
      setFailedStepIndex(0);
      setRunPhase('invalid');
      pushLog('Error: ' + msg, 'invalid');
    }
  };

  const targetNode = index.nodes.get(request.targetNodeId);
  const runnerOnline = state.runner?.online ?? false;
  const runnerBusy = state.runner?.busy ?? false;
  const displayedDiagnostics =
    runDiagnostics.length > 0
      ? runDiagnostics
      : runPhase === 'idle' && (activePipeline?.task === 'verify' || activePipeline?.task === 'rebuild')
        ? state.diagnostics
        : [];

  const previewFileKeys = useMemo(() => {
    if (!preview) return [];
    return [...Object.keys(preview.files).sort((a, b) => a.localeCompare(b)), '.kolko-sourcemap.json'];
  }, [preview]);

  const previewContent = useMemo(() => {
    if (!preview) return '';
    if (selectedFile === '.kolko-sourcemap.json') {
      return JSON.stringify(preview.sourceMap, null, 2);
    }
    return preview.files[selectedFile] ?? '';
  }, [preview, selectedFile]);

  const latestStatus =
    recordedEventNode && typeof recordedEventNode.payload.status === 'string'
      ? recordedEventNode.payload.status
      : null;

  const isRunnerTask =
    activePipeline?.task === 'verify' ||
    activePipeline?.task === 'rebuild' ||
    activePipeline?.task === 'export';

  const runDisabled =
    !activePipeline ||
    runPhase === 'running' ||
    (isRunnerTask && (!runnerOnline || runnerBusy)) ||
    (activePipeline.task === 'checkpoint' && (!cpName.trim() || cpBusy));

  const checkpoints = useMemo(
    () => [...state.checkpoints].sort((a, b) => b.created_at - a.created_at),
    [state.checkpoints],
  );

  return createPortal(
    <div
      className="er-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Execution Runner"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="er-modal">
        <header className="er-header">
          <div className="er-header-left">
            <span className="er-kicker">
              <${ref(ids.iconComponentBlock)} name="play" size={11} />
              Execution Runner
            </span>
            <div className="er-title-row">
              <h2 className="er-title">{targetNode?.title ?? 'Studio Workspace'}</h2>
              <span className="er-contract-badge">
                {'op_seq #' + state.opSeq}
              </span>
            </div>
          </div>
          <div className="er-header-actions">
            {targetNode && (
              <button
                type="button"
                className="ko-btn"
                onClick={() => handleInspectAndClose(targetNode.id)}
              >
                <${ref(ids.iconComponentBlock)} name="arrowLeft" size={13} />
                Inspect node
              </button>
            )}
            <button
              type="button"
              className="ko-btn ko-btn-ghost ko-btn-icon"
              aria-label="Close execution runner"
              onClick={onClose}
            >
              <${ref(ids.iconComponentBlock)} name="x" size={16} />
            </button>
          </div>
        </header>

        <nav className="er-tabs" aria-label="Execution Runner views">
          <button
            type="button"
            className={'er-tab' + (activeTab === 'pipelines' ? ' er-tab--active' : '')}
            onClick={() => setActiveTab('pipelines')}
          >
            <${ref(ids.iconComponentBlock)} name="play" size={13} />
            Routines
          </button>
          <button
            type="button"
            className={'er-tab' + (activeTab === 'preview' ? ' er-tab--active' : '')}
            onClick={() => setActiveTab('preview')}
          >
            <${ref(ids.iconComponentBlock)} name="code" size={13} />
            Export Preview
          </button>
          <button
            type="button"
            className={'er-tab' + (activeTab === 'history' ? ' er-tab--active' : '')}
            onClick={() => setActiveTab('history')}
          >
            <${ref(ids.iconComponentBlock)} name="history" size={13} />
            Checkpoints &amp; History
          </button>
        </nav>

        <div className="er-body">
          {activeTab === 'pipelines' && (
            <>
              <div className="er-isolation-note" style={{ flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', gap: 8, flexWrap: 'wrap' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <span
                      className={
                        'vs-status-dot ' +
                        (runnerBusy
                          ? 'vs-status-dot--running'
                          : runnerOnline
                            ? 'vs-status-dot--valid'
                            : 'vs-status-dot--invalid')
                      }
                    />
                    <strong>Local Runner</strong>
                    <span className="mono" style={{ fontSize: 11 }}>
                      {runnerBusy ? 'Busy' : runnerOnline ? 'Online' : 'Offline'}
                    </span>
                  </span>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                    {(state.runner?.capabilities ?? []).map((cap) => (
                      <span key={cap} className="ko-pill ko-pill-muted mono" style={{ fontSize: 10.5 }}>
                        {cap}
                      </span>
                    ))}
                  </div>
                </div>
                {usingFallbackList && (
                  <span style={{ fontSize: 11.5 }}>
                    No routines are directly linked to this node via <code>has_routine</code> — showing all workspace pipelines.
                  </span>
                )}
              </div>

              {recordedEventNode && (
                <div
                  className={
                    'er-event-banner ' +
                    (latestStatus === 'invalid' ? 'er-event-banner--invalid' : 'er-event-banner--valid')
                  }
                >
                  <div className="er-event-info">
                    <${ref(ids.iconComponentBlock)}
                      name={latestStatus === 'invalid' ? 'alert' : 'check'}
                      size={15}
                      style={{
                        color: latestStatus === 'invalid' ? 'var(--danger)' : 'var(--valid)',
                        flexShrink: 0,
                      }}
                    />
                    <span>
                      Latest Event: <strong>{recordedEventNode.title}</strong>
                      {latestStatus ? ' · ' + (latestStatus === 'valid' ? 'Valid' : 'Invalid') : ''}
                      {typeof recordedEventNode.payload.opSeq === 'number'
                        ? ' · op_seq #' + recordedEventNode.payload.opSeq
                        : ''}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="ko-btn"
                    onClick={() => handleInspectAndClose(recordedEventNode.id)}
                  >
                    Inspect Event
                    <${ref(ids.iconComponentBlock)} name="arrowUpRight" size={13} />
                  </button>
                </div>
              )}

              {pipelines.length === 0 ? (
                <p className="ui-empty-note">
                  No <code>Pipeline</code> / <code>StateMachine</code> nodes found in this graph yet.
                </p>
              ) : (
                <>
                  <div>
                    <p className="er-section-label">Graph Pipeline Nodes</p>
                    <div className="er-routine-list">
                      {pipelines.map((pipeline) => {
                        const active = pipeline.pipelineNodeId === activePipeline?.pipelineNodeId;
                        return (
                          <div
                            key={pipeline.pipelineNodeId}
                            className={'er-routine-row' + (active ? ' er-routine-row--active' : '')}
                          >
                            <button
                              type="button"
                              className="er-routine-select"
                              onClick={() => handleSelectPipeline(pipeline.pipelineNodeId)}
                            >
                              <span className="er-routine-title-line">
                                <span className="er-routine-title">{pipeline.title}</span>
                                <span className="er-routine-meta">
                                  {pipeline.steps.length +
                                    (pipeline.steps.length === 1 ? ' step' : ' steps') +
                                    (pipeline.task ? ' · ' + pipeline.task : '')}
                                </span>
                              </span>
                              {pipeline.description && (
                                <span className="er-routine-desc">{pipeline.description}</span>
                              )}
                            </button>
                            <button
                              type="button"
                              className="er-routine-inspect-btn"
                              title={'Inspect Pipeline node "' + pipeline.title + '"'}
                              onClick={() => handleInspectAndClose(pipeline.pipelineNodeId)}
                            >
                              Inspect Pipeline
                              <${ref(ids.iconComponentBlock)} name="arrowUpRight" size={11} />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {activePipeline && (
                    <div className="er-pipeline-card">
                      <div className="er-pipeline-status-row">
                        <span className="er-section-label" style={{ margin: 0 }}>
                          {activePipeline.title + ' · ActionSteps'}
                        </span>
                        <span className={'er-status-pill er-status-pill--' + runPhase}>
                          {runPhase === 'running' && (
                            <${ref(ids.iconComponentBlock)} name="refresh" size={11} className="er-spin" />
                          )}
                          {runPhase === 'valid' && <${ref(ids.iconComponentBlock)} name="check" size={11} />}
                          {runPhase === 'invalid' && <${ref(ids.iconComponentBlock)} name="alert" size={11} />}
                          {runPhase === 'idle'
                            ? 'Idle'
                            : runPhase === 'running'
                              ? 'Running'
                              : runPhase === 'valid'
                                ? 'Complete · Valid'
                                : 'Failed · Invalid'}
                        </span>
                      </div>

                      {activePipeline.steps.length === 0 ? (
                        <p className="ui-empty-note">
                          This pipeline has no <code>has_step</code> ActionStep nodes yet.
                        </p>
                      ) : (
                        <div className="er-pipeline-track">
                          {activePipeline.steps.map((step, idx) => {
                            const isFailed = failedStepIndex === idx;
                            const isPassed = !isFailed && idx < completedCount;
                            const isActive =
                              !isFailed && !isPassed && runPhase === 'running' && idx === completedCount;
                            const itemState = isFailed
                              ? 'failed'
                              : isPassed
                                ? 'passed'
                                : isActive
                                  ? 'active'
                                  : 'pending';

                            return (
                              <div key={step.stepNodeId} className={'er-step-item er-step-item--' + itemState}>
                                <div className="er-step-rail">
                                  <div className={'er-step-dot er-step-dot--' + itemState}>
                                    {isPassed ? (
                                      <${ref(ids.iconComponentBlock)} name="check" size={11} />
                                    ) : isFailed ? (
                                      <${ref(ids.iconComponentBlock)} name="x" size={11} />
                                    ) : isActive ? (
                                      <${ref(ids.iconComponentBlock)} name="refresh" size={11} className="er-spin" />
                                    ) : (
                                      idx + 1
                                    )}
                                  </div>
                                </div>
                                <div className="er-step-content">
                                  <button
                                    type="button"
                                    className="er-step-title-btn"
                                    title={'Inspect Step node "' + step.title + '"'}
                                    onClick={() => handleInspectAndClose(step.stepNodeId)}
                                  >
                                    <span>{step.title}</span>
                                    <${ref(ids.iconComponentBlock)} name="arrowUpRight" size={11} className="er-step-link-icon" />
                                  </button>
                                  {step.description && (
                                    <div className="er-step-desc">{step.description}</div>
                                  )}
                                  <div className="er-step-sub">
                                    {isPassed
                                      ? 'passed'
                                      : isFailed
                                        ? 'failed'
                                        : isActive
                                          ? 'running…'
                                          : 'step ' + (idx + 1) + ' · order ' + step.orderIndex}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {activePipeline.task === 'checkpoint' && (
                        <form className="er-checkpoint-form" onSubmit={(e) => void handleSaveCheckpoint(e)}>
                          <input
                            type="text"
                            className="ko-input"
                            placeholder="Checkpoint name (e.g. before-refactor)"
                            value={cpName}
                            disabled={cpBusy}
                            onChange={(e) => setCpName(e.target.value)}
                          />
                          <input
                            type="text"
                            className="ko-input"
                            placeholder="Description (optional)"
                            value={cpDesc}
                            disabled={cpBusy}
                            onChange={(e) => setCpDesc(e.target.value)}
                          />
                          <button
                            type="submit"
                            className="ko-btn ko-btn-primary"
                            disabled={cpBusy || !cpName.trim()}
                          >
                            <${ref(ids.iconComponentBlock)} name="gitBranch" size={12} />
                            Save
                          </button>
                        </form>
                      )}

                      {exportSummary && (
                        <div className="er-event-banner er-event-banner--valid">
                          <div className="er-event-info">
                            <${ref(ids.iconComponentBlock)} name="check" size={14} style={{ color: 'var(--valid)' }} />
                            <span>
                              Exported <strong>{exportSummary.fileCount} files</strong> at{' '}
                              <span className="mono">{'op_seq #' + exportSummary.opSeq}</span>
                              {exportSummary.warnings.length > 0
                                ? ' · ' + exportSummary.warnings.length + ' warning(s)'
                                : ''}
                            </span>
                          </div>
                        </div>
                      )}

                      {runError && (
                        <div className="er-event-banner er-event-banner--invalid">
                          <div className="er-event-info">
                            <${ref(ids.iconComponentBlock)} name="alert" size={14} style={{ color: 'var(--danger)' }} />
                            <span>{runError}</span>
                          </div>
                        </div>
                      )}

                      {logs.length > 0 && (
                        <pre className="er-log" aria-live="polite">
                          {logs.map((line) => (
                            <div
                              key={line.id}
                              className={
                                line.tone === 'valid'
                                  ? 'er-log-line--valid'
                                  : line.tone === 'invalid'
                                    ? 'er-log-line--invalid'
                                    : undefined
                              }
                            >
                              {line.text}
                            </div>
                          ))}
                        </pre>
                      )}

                      {displayedDiagnostics.length > 0 && (
                        <div className="er-diag-list">
                          <span className="er-section-label" style={{ margin: 0, color: 'var(--danger)' }}>
                            {'Diagnostics (' + displayedDiagnostics.length + ')'}
                          </span>
                          {displayedDiagnostics.map((diag, idx) => (
                            <div key={diag.code + '-' + diag.line + '-' + idx} className="er-diag-item">
                              <div className="er-diag-head">
                                <span>
                                  {diag.code +
                                    (diag.filePath ? ' · ' + diag.filePath + ':' + diag.line + ':' + diag.column : '')}
                                </span>
                                {diag.nodeId && (
                                  <button
                                    type="button"
                                    className="ui-inline-link-btn"
                                    onClick={() => handleInspectAndClose(diag.nodeId!)}
                                  >
                                    {'Inspect ' + (diag.symbolName ?? diag.nodeId.slice(-6))}
                                    <${ref(ids.iconComponentBlock)} name="arrowUpRight" size={11} />
                                  </button>
                                )}
                              </div>
                              <div className="er-diag-msg">{diag.message}</div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </>
          )}

          {activeTab === 'preview' && (
            <>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                <span className="er-section-label" style={{ margin: 0 }}>
                  {preview
                    ? Object.keys(preview.files).length + ' generated files · op_seq #' + preview.opSeq
                    : 'One-Way Compiled Clean TypeScript & Source Map'}
                </span>
                <button
                  type="button"
                  className="ko-btn"
                  disabled={previewLoading}
                  onClick={() => {
                    previewAttemptSeqRef.current = state.opSeq;
                    void loadPreview();
                  }}
                >
                  <${ref(ids.iconComponentBlock)} name="refresh" size={12} className={previewLoading ? 'er-spin' : undefined} />
                  Refresh
                </button>
              </div>

              {previewError && (
                <div className="er-event-banner er-event-banner--invalid">
                  <div className="er-event-info">
                    <${ref(ids.iconComponentBlock)} name="alert" size={14} style={{ color: 'var(--danger)' }} />
                    <span>{previewError}</span>
                  </div>
                </div>
              )}

              {preview && preview.warnings.length > 0 && (
                <div className="er-event-banner er-event-banner--invalid">
                  <div className="er-event-info">
                    <${ref(ids.iconComponentBlock)} name="alert" size={14} style={{ color: 'var(--warn)' }} />
                    <span>{preview.warnings.join(' · ')}</span>
                  </div>
                </div>
              )}

              {previewLoading && !preview ? (
                <p className="ui-empty-note">Compiling preview from active graph…</p>
              ) : preview ? (
                <div className="er-preview-grid">
                  <div className="er-preview-files" role="listbox" aria-label="Exported files">
                    {previewFileKeys.map((filePath) => (
                      <button
                        key={filePath}
                        type="button"
                        role="option"
                        aria-selected={selectedFile === filePath}
                        className={
                          'er-preview-file' + (selectedFile === filePath ? ' er-preview-file--active' : '')
                        }
                        title={filePath}
                        onClick={() => setSelectedFile(filePath)}
                      >
                        {filePath}
                      </button>
                    ))}
                  </div>
                  <pre className="er-preview-code">{previewContent}</pre>
                </div>
              ) : null}
            </>
          )}

          {activeTab === 'history' && (
            <>
              <div>
                <p className="er-section-label">Save Named Checkpoint</p>
                <form className="er-checkpoint-form" onSubmit={(e) => void handleSaveCheckpoint(e)}>
                  <input
                    type="text"
                    className="ko-input"
                    placeholder="Checkpoint name"
                    value={cpName}
                    disabled={cpBusy}
                    onChange={(e) => setCpName(e.target.value)}
                  />
                  <input
                    type="text"
                    className="ko-input"
                    placeholder="Description (optional)"
                    value={cpDesc}
                    disabled={cpBusy}
                    onChange={(e) => setCpDesc(e.target.value)}
                  />
                  <button
                    type="submit"
                    className="ko-btn ko-btn-primary"
                    disabled={cpBusy || !cpName.trim()}
                  >
                    <${ref(ids.iconComponentBlock)} name="gitBranch" size={12} />
                    Save Checkpoint
                  </button>
                </form>
              </div>

              <div>
                <p className="er-section-label">{'Checkpoints (' + checkpoints.length + ')'}</p>
                {checkpoints.length === 0 ? (
                  <p className="ui-empty-note">No checkpoints saved yet.</p>
                ) : (
                  <div className="er-list">
                    {checkpoints.map((cp) => (
                      <div key={cp.id} className="er-list-row">
                        <div className="er-list-main">
                          <span className="er-list-title">{cp.name}</span>
                          <span className="er-list-meta">
                            {'op_seq #' + cp.op_seq + ' · ' + formatRunTime(cp.created_at) + (cp.description ? ' · ' + cp.description : '')}
                          </span>
                        </div>
                        <button
                          type="button"
                          className="ko-btn"
                          onClick={() => {
                            if (window.confirm('Restore graph to checkpoint "' + cp.name + '" (op_seq #' + cp.op_seq + ')?')) {
                              void onDispatch({ type: 'RestoreCheckpoint', name: cp.name });
                            }
                          }}
                        >
                          Restore
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <p className="er-section-label">{'Semantic Op-Log (' + state.opLog.length + ')'}</p>
                {state.opLog.length === 0 ? (
                  <p className="ui-empty-note">No recorded operations yet.</p>
                ) : (
                  <div className="er-list">
                    {state.opLog.map((entry) => {
                      const target = entry.target_id ? index.nodes.get(entry.target_id) : undefined;
                      const isUndoable =
                        entry.op_type !== 'CreateCheckpoint' &&
                        entry.op_type !== 'RestoreCheckpoint' &&
                        entry.op_type !== 'UndoOp';
                      return (
                        <div key={entry.op_seq} className="er-list-row">
                          <div className="er-list-main">
                            <span className="er-list-title mono" style={{ fontSize: 12 }}>
                              {'#' + entry.op_seq + ' · ' + entry.op_type}
                            </span>
                            <span className="er-list-meta">
                              {entry.target_id ? (
                                <button
                                  type="button"
                                  className="ui-inline-link-btn"
                                  onClick={() => handleInspectAndClose(entry.target_id!)}
                                >
                                  {target ? target.title : entry.target_id.slice(-8)}
                                  <${ref(ids.iconComponentBlock)} name="arrowUpRight" size={11} />
                                </button>
                              ) : (
                                '—'
                              )}
                            </span>
                          </div>
                          {isUndoable && (
                            <button
                              type="button"
                              className="ko-btn ko-btn-ghost"
                              style={{ height: 26, padding: '0 8px', fontSize: 11.5 }}
                              onClick={() => void onDispatch({ type: 'UndoOp', op_seq: entry.op_seq })}
                            >
                              Undo
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        <footer className="er-footer">
          <div className="er-controls">
            {activeTab === 'pipelines' && activePipeline && (
              <>
                <button
                  type="button"
                  className="ko-btn ko-btn-primary"
                  disabled={runDisabled}
                  onClick={() => void handleRunPipeline()}
                >
                  <${ref(ids.iconComponentBlock)}
                    name={runPhase === 'running' ? 'refresh' : 'play'}
                    size={13}
                    className={runPhase === 'running' ? 'er-spin' : undefined}
                  />
                  {runPhase === 'running' ? 'Running…' : taskButtonLabel(activePipeline.task)}
                </button>
                {runPhase !== 'idle' && runPhase !== 'running' && (
                  <button
                    type="button"
                    className="ko-btn ko-btn-ghost"
                    onClick={resetRunView}
                  >
                    Reset
                  </button>
                )}
              </>
            )}
          </div>
          <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            {'op_seq #' + state.opSeq + ' · Esc to close'}
          </span>
        </footer>
      </div>
    </div>,
    document.body,
  );
}`,
    ),
  ],
};
