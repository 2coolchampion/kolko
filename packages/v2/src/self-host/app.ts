import { block, ref, SELF_HOST_IDS as ids, SELF_HOST_PROJECT_ID, type SeedModule } from './model.ts';

export const app: SeedModule = {
  id: ids.appModule,
  payload: {
    filePath: 'src/App.tsx',
    language: 'tsx',
    header: "import { useCallback, useEffect, useMemo, useRef, useState } from 'react';",
  },
  blocks: [
    block(
      ids.appBlock,
      'App',
      'component',
      `const THEME_STORAGE_KEY = 'kolko-v2-theme';

function readInitialTheme(): ${ref(ids.themeModeType)} {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore storage access errors in restricted contexts.
  }
  return 'light';
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  return target.isContentEditable;
}

function findActiveLensLabel(
  lenses: ${ref(ids.subgraphLensType)}[],
  enabledPredicates: ReadonlySet<string> | null,
): string | null {
  if (enabledPredicates === null) return null;
  for (const lens of lenses) {
    if (
      lens.predicates.length === enabledPredicates.size &&
      lens.predicates.every((p) => enabledPredicates.has(p))
    ) {
      return lens.name;
    }
  }
  return enabledPredicates.size + (enabledPredicates.size === 1 ? ' relation' : ' relations');
}

export function App() {
  const projectId = '${SELF_HOST_PROJECT_ID}';
  const [state, setState] = useState<${ref(ids.stateType)}>();
  const [bootError, setBootError] = useState('');
  const [pending, setPending] = useState(false);

  const [theme, setTheme] = useState<${ref(ids.themeModeType)}>(readInitialTheme);
  const [focusedRootId, setFocusedRootId] = useState<string | null>(null);
  const [enabledPredicates, setEnabledPredicates] = useState<Set<string> | null>(null);
  const [ordering, setOrdering] = useState<${ref(ids.viewOrderingType)}>({ mode: 'grouped' });

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(() => {
    const hashId = window.location.hash.slice(1);
    return hashId || projectId;
  });
  const [inspectTrail, setInspectTrail] = useState<string[]>(() => {
    const hashId = window.location.hash.slice(1);
    return [hashId || projectId];
  });
  const [highlightKey, setHighlightKey] = useState<string | undefined>(undefined);
  const [highlightNonce, setHighlightNonce] = useState(0);

  const [paletteOpen, setPaletteOpen] = useState(false);
  const [runnerRequest, setRunnerRequest] = useState<${ref(ids.runnerRequestType)} | null>(null);
  const [toast, setToast] = useState<{ message: string; tone: 'info' | 'error' } | null>(null);

  const dirtyRef = useRef(false);
  const toastTimerRef = useRef<number | null>(null);
  const validatedInitialHashRef = useRef(false);

  const showToast = useCallback((message: string, tone: 'info' | 'error' = 'info') => {
    setToast({ message, tone });
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(
      () => {
        setToast(null);
        toastTimerRef.current = null;
      },
      tone === 'error' ? 4800 : 2800,
    );
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage access errors in restricted contexts.
    }
  }, [theme]);

  const handleDirtyChange = useCallback((dirty: boolean) => {
    dirtyRef.current = dirty;
  }, []);

  const canDiscardDirty = useCallback(() => {
    if (!dirtyRef.current) return true;
    const ok = window.confirm('Discard unsaved edits?');
    if (ok) dirtyRef.current = false;
    return ok;
  }, []);

  const refresh = useCallback(async () => {
    const next = await ${ref(ids.fetchStateBlock)}();
    setState(next);
    setBootError('');
    return next;
  }, []);

  useEffect(() => {
    let cancelled = false;
    setPending(true);
    ${ref(ids.fetchStateBlock)}()
      .then((next) => {
        if (!cancelled) {
          setState(next);
          setBootError('');
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setBootError(err instanceof Error ? err.message : String(err));
        }
      })
      .finally(() => {
        if (!cancelled) setPending(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const index = useMemo(() => (state ? ${ref(ids.buildGraphIndexBlock)}(state) : null), [state]);
  const rootIds = useMemo(() => (index ? ${ref(ids.getRootIndexIdsBlock)}(index) : []), [index]);
  const orphanIds = useMemo(() => (index ? ${ref(ids.getOrphanIdsBlock)}(index) : []), [index]);

  const currentInspectNodeId = useMemo(() => {
    if (!index || inspectTrail.length === 0) return null;
    const head = inspectTrail[inspectTrail.length - 1];
    if (head && index.nodes.has(head)) return head;
    if (inspectTrail.length === 1 && !validatedInitialHashRef.current && index.nodes.has(projectId)) {
      return projectId;
    }
    return null;
  }, [index, inspectTrail, projectId]);

  useEffect(() => {
    if (!index) return;
    if (!validatedInitialHashRef.current) {
      validatedInitialHashRef.current = true;
      if (inspectTrail.length === 1 && !index.nodes.has(inspectTrail[0]!)) {
        if (index.nodes.has(projectId)) {
          setInspectTrail([projectId]);
          setSelectedNodeId(projectId);
        } else {
          setInspectTrail([]);
          setHighlightKey(undefined);
        }
      }
      return;
    }
    if (inspectTrail.length === 0) return;
    const filtered = inspectTrail.filter((id) => index.nodes.has(id));
    if (filtered.length !== inspectTrail.length) {
      setInspectTrail(filtered);
      if (filtered.length === 0) setHighlightKey(undefined);
    }
  }, [index, inspectTrail, projectId]);

  const activeLensFocusId = focusedRootId ?? currentInspectNodeId ?? selectedNodeId ?? projectId;
  const subgraphLenses = useMemo(
    () => (index ? ${ref(ids.getNearestSubgraphLensesBlock)}(index, activeLensFocusId) : []),
    [index, activeLensFocusId],
  );

  // Sync URL hash to inspected node so Build & Reload preserves context cleanly.
  useEffect(() => {
    if (!index) return;
    if (currentInspectNodeId) {
      const nextHash = '#' + currentInspectNodeId;
      if (window.location.hash !== nextHash) {
        window.history.replaceState(null, '', nextHash);
      }
    } else if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }, [index, currentInspectNodeId]);

  // Respond to browser hash changes cleanly.
  useEffect(() => {
    if (!index) return;
    const onHashChange = () => {
      const id = window.location.hash.slice(1);
      if (!id || !index.nodes.has(id)) return;
      if (id === currentInspectNodeId) return;
      if (!canDiscardDirty()) {
        if (currentInspectNodeId) {
          window.history.replaceState(null, '', '#' + currentInspectNodeId);
        }
        return;
      }
      setSelectedNodeId(id);
      setInspectTrail([id]);
      setHighlightKey(undefined);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [index, currentInspectNodeId, canDiscardDirty]);

  // Escape unwinds one layer at a time: Runner modal -> Command Palette -> Inspector.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      if (runnerRequest !== null) return;
      if (paletteOpen) {
        setPaletteOpen(false);
        return;
      }
      if (inspectTrail.length > 0 && !isEditableTarget(e.target)) {
        if (!canDiscardDirty()) return;
        setInspectTrail([]);
        setHighlightKey(undefined);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [runnerRequest, paletteOpen, inspectTrail.length, canDiscardDirty]);

  const handleDispatch = useCallback(
    async (action: ${ref(ids.studioActionType)}): Promise<boolean> => {
      const isReset = action.type === 'RestoreCheckpoint' || action.type === 'UndoOp';
      if (isReset && !canDiscardDirty()) return false;
      setPending(true);
      try {
        await ${ref(ids.dispatchActionBlock)}(action);
        await refresh();
        if (action.type === 'RestoreCheckpoint') {
          showToast('Checkpoint restored — rebuild to run restored source');
        } else {
          showToast(action.type + ' saved');
        }
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : String(err), 'error');
        return false;
      } finally {
        setPending(false);
      }
    },
    [canDiscardDirty, refresh, showToast],
  );

  // Single-click Tandem Preview: updates selection and, if Inspector is open, previews in place.
  const handleSelectNode = useCallback(
    (nodeId: string | null) => {
      if (nodeId !== null && inspectTrail.length > 0 && nodeId !== currentInspectNodeId) {
        if (!canDiscardDirty()) return;
        setSelectedNodeId(nodeId);
        setInspectTrail([nodeId]);
        setHighlightKey(undefined);
        return;
      }
      setSelectedNodeId(nodeId);
    },
    [inspectTrail.length, currentInspectNodeId, canDiscardDirty],
  );

  // Explicit inspect (double-click row or right-rail pill): always opens Inspector and pulses highlight.
  const handleInspectNode = useCallback(
    (nodeId: string, nextHighlightKey?: string) => {
      if (nodeId !== currentInspectNodeId && !canDiscardDirty()) return;
      setSelectedNodeId(nodeId);
      setInspectTrail([nodeId]);
      setHighlightKey(nextHighlightKey);
      setHighlightNonce((n) => n + 1);
    },
    [currentInspectNodeId, canDiscardDirty],
  );

  // Internal Inspector navigation pushes onto historyTrail so Back / breadcrumbs work independently.
  const handleNavigateInspect = useCallback(
    (nodeId: string, nextHighlightKey?: string) => {
      if (nodeId === currentInspectNodeId) {
        if (nextHighlightKey !== undefined) {
          setHighlightKey(nextHighlightKey);
          setHighlightNonce((n) => n + 1);
        }
        return;
      }
      if (!canDiscardDirty()) return;
      setInspectTrail((prev) => {
        const last = prev[prev.length - 1];
        if (last === nodeId) return prev;
        return [...prev, nodeId];
      });
      setHighlightKey(nextHighlightKey);
      setHighlightNonce((n) => n + 1);
    },
    [currentInspectNodeId, canDiscardDirty],
  );

  const handleBackInspect = useCallback(() => {
    if (inspectTrail.length <= 1) return;
    if (!canDiscardDirty()) return;
    setInspectTrail((prev) => prev.slice(0, -1));
    setHighlightKey(undefined);
  }, [inspectTrail.length, canDiscardDirty]);

  const handleJumpTrail = useCallback(
    (targetIdx: number) => {
      if (targetIdx < 0 || targetIdx >= inspectTrail.length - 1) return;
      if (!canDiscardDirty()) return;
      setInspectTrail((prev) => prev.slice(0, targetIdx + 1));
      setHighlightKey(undefined);
    },
    [inspectTrail.length, canDiscardDirty],
  );

  const handleCloseInspector = useCallback(() => {
    if (!canDiscardDirty()) return;
    setInspectTrail([]);
    setHighlightKey(undefined);
  }, [canDiscardDirty]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const handleOpenRunner = useCallback((req: ${ref(ids.runnerRequestType)}) => {
    setRunnerRequest(req);
  }, []);

  const handleRefreshState = useCallback(async () => {
    await refresh();
  }, [refresh]);

  const latestVerificationStatus = useMemo<'valid' | 'invalid' | 'stale' | 'idle'>(() => {
    if (!state) return 'idle';
    let latestSeq = -1;
    let latestCreated = -1;
    let latestStatus: unknown = null;
    for (const node of state.nodes) {
      if (node.kind !== 'event' || node.deleted_at !== null) continue;
      if (node.payload.eventType !== 'verification') continue;
      const evSeq = typeof node.payload.opSeq === 'number' ? node.payload.opSeq : 0;
      if (evSeq > latestSeq || (evSeq === latestSeq && node.created_at > latestCreated)) {
        latestSeq = evSeq;
        latestCreated = node.created_at;
        latestStatus = node.payload.status;
      }
    }
    if (latestSeq < 0) return 'idle';
    if (state.lastEditSeq > latestSeq) return 'stale';
    if (latestStatus === 'valid') return 'valid';
    if (latestStatus === 'invalid') return 'invalid';
    return 'idle';
  }, [state]);

  const activeLensLabel = useMemo(
    () => findActiveLensLabel(subgraphLenses, enabledPredicates),
    [subgraphLenses, enabledPredicates],
  );

  const handleRetryBoot = () => {
    setPending(true);
    setBootError('');
    void refresh()
      .catch((err) => setBootError(err instanceof Error ? err.message : String(err)))
      .finally(() => setPending(false));
  };

  if (!state || !index) {
    return (
      <div className="vs-shell">
        <div className="vs-boot-error">
          <h1>{${ref(ids.formatHeaderTitleBlock)}()}</h1>
          {bootError ? (
            <>
              <p role="alert">{bootError}</p>
              <div>
                <button
                  type="button"
                  className="ko-btn ko-btn-primary"
                  disabled={pending}
                  onClick={handleRetryBoot}
                >
                  Retry
                </button>
              </div>
            </>
          ) : (
            <p>Opening workspace…</p>
          )}
        </div>
      </div>
    );
  }

  const isInspectorOpen = currentInspectNodeId !== null;
  const statusDotClass =
    latestVerificationStatus === 'valid'
      ? 'vs-status-dot vs-status-dot--valid'
      : latestVerificationStatus === 'invalid'
        ? 'vs-status-dot vs-status-dot--invalid'
        : latestVerificationStatus === 'stale'
          ? 'vs-status-dot vs-status-dot--stale'
          : 'vs-status-dot';

  return (
    <div className="vs-shell">
      <header className="vs-header">
        <div className="vs-header-left">
          <button
            type="button"
            className="vs-brand"
            onClick={() => setFocusedRootId(null)}
            title="Return to all Root Indexes"
          >
            <span className="vs-brand-dot" aria-hidden="true" />
            <h1
              className="vs-brand-title"
              style={{ margin: 0, fontSize: 'inherit', fontWeight: 'inherit', lineHeight: 'inherit' }}
            >
              {${ref(ids.formatHeaderTitleBlock)}()}
            </h1>
          </button>
        </div>

        <div className="vs-header-center">
          <${ref(ids.commandPaletteBlock)}
            index={index}
            open={paletteOpen}
            onOpenChange={setPaletteOpen}
            focusedRootId={focusedRootId}
            subgraphLenses={subgraphLenses}
            enabledPredicates={enabledPredicates}
            onChangeEnabledPredicates={setEnabledPredicates}
            onSelectNode={handleSelectNode}
            onInspectNode={(id) => handleInspectNode(id)}
            onReroot={setFocusedRootId}
            onOpenRunner={handleOpenRunner}
            onDispatch={handleDispatch}
            theme={theme}
            onToggleTheme={handleToggleTheme}
            projectId={projectId}
          />
        </div>

        <div className="vs-header-right">
          {activeLensLabel && (
            <span className="vs-lens-pill" title="Active subgraph predicate filter lens">
              <${ref(ids.iconComponentBlock)} name="filter" size={11} />
              <span>{activeLensLabel}</span>
              <button
                type="button"
                className="vs-lens-pill-clear"
                onClick={() => setEnabledPredicates(null)}
                aria-label="Clear active lens filter"
                title="Show all relations"
              >
                <${ref(ids.iconComponentBlock)} name="x" size={10} />
              </button>
            </span>
          )}

          <button
            type="button"
            className="ko-btn ko-btn-ghost ko-btn-icon"
            onClick={handleToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          >
            <${ref(ids.iconComponentBlock)} name={theme === 'dark' ? 'sun' : 'moon'} size={15} />
          </button>

          <button
            type="button"
            className="vs-op-badge"
            onClick={() => handleOpenRunner({ targetNodeId: projectId, initialTab: 'history' })}
            title={'Verification status: ' + latestVerificationStatus + ' — open history & checkpoints'}
          >
            <span className={statusDotClass} aria-hidden="true" />
            <span>{${ref(ids.formatOpBadgeBlock)}(state.opSeq)}</span>
          </button>
        </div>
      </header>

      <div className="vs-body">
        <div className={'vs-stage ' + (isInspectorOpen ? 'vs-stage--split' : 'vs-stage--solo')}>
          <main className="vs-outliner-pane">
            <${ref(ids.outlinerBlock)}
              index={index}
              rootIds={rootIds}
              orphanIds={orphanIds}
              focusedRootId={focusedRootId}
              subgraphLenses={subgraphLenses}
              enabledPredicates={enabledPredicates}
              onChangeEnabledPredicates={setEnabledPredicates}
              ordering={ordering}
              onChangeOrdering={setOrdering}
              selectedNodeId={selectedNodeId}
              onSelectNode={handleSelectNode}
              onInspectNode={handleInspectNode}
              onReroot={setFocusedRootId}
              onDispatch={handleDispatch}
              pending={pending}
            />
          </main>

          {isInspectorOpen && currentInspectNodeId && (
            <aside className="vs-inspector-pane">
              <${ref(ids.inspectorBlock)}
                index={index}
                state={state}
                nodeId={currentInspectNodeId}
                historyTrail={inspectTrail}
                highlightKey={highlightKey}
                highlightNonce={highlightNonce}
                onNavigate={handleNavigateInspect}
                onBack={handleBackInspect}
                onJumpTrail={handleJumpTrail}
                onClose={handleCloseInspector}
                onReroot={setFocusedRootId}
                onOpenRunner={handleOpenRunner}
                onDispatch={handleDispatch}
                onDirtyChange={handleDirtyChange}
                pending={pending}
              />
            </aside>
          )}
        </div>
      </div>

      {runnerRequest !== null && (
        <${ref(ids.runnerModalBlock)}
          index={index}
          state={state}
          projectId={projectId}
          request={runnerRequest}
          onClose={() => setRunnerRequest(null)}
          onInspectNode={(id) => handleInspectNode(id)}
          onDispatch={handleDispatch}
          onRefreshState={handleRefreshState}
          onDirtyCheck={() => dirtyRef.current}
        />
      )}

      {toast && (
        <div
          className={'vs-toast' + (toast.tone === 'error' ? ' vs-toast--error' : '')}
          role={toast.tone === 'error' ? 'alert' : 'status'}
        >
          <span className="vs-toast-dot" aria-hidden="true" />
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}`,
    ),
  ],
};

export const main: SeedModule = {
  id: ids.mainModule,
  payload: {
    filePath: 'src/main.tsx',
    language: 'tsx',
    header: "import { createRoot } from 'react-dom/client';\nimport './styles.css';",
  },
  blocks: [
    block(
      ids.mountAppBlock,
      'mountApp',
      'function',
      `export function mountApp() {
  const root = document.getElementById('root');
  if (root) createRoot(root).render(<${ref(ids.appBlock)} />);
}

mountApp();`,
    ),
  ],
};
