import { block, ref, SELF_HOST_IDS as ids, type SeedModule } from './model.ts';

export const paletteModule: SeedModule = {
  id: ids.commandPaletteModule,
  realizes: ids.paletteFeature,
  payload: {
    filePath: 'src/components/CommandPalette.tsx',
    language: 'tsx',
    header:
      "import { useEffect, useMemo, useRef, useState } from 'react';\nimport type { FormEvent, KeyboardEvent as ReactKeyboardEvent } from 'react';\nimport { createPortal } from 'react-dom';",
  },
  blocks: [
    block(
      ids.commandPalettePropsType,
      'CommandPaletteProps',
      'interface',
      `export interface CommandPaletteProps {
  index: ${ref(ids.graphIndexType)};
  open: boolean;
  onOpenChange: (open: boolean) => void;
  focusedRootId: string | null;
  subgraphLenses: ${ref(ids.subgraphLensType)}[];
  enabledPredicates: ReadonlySet<string> | null;
  onChangeEnabledPredicates: (next: Set<string> | null) => void;
  onSelectNode: (nodeId: string) => void;
  onInspectNode: (nodeId: string) => void;
  onReroot: (nodeId: string | null) => void;
  onOpenRunner: (req: ${ref(ids.runnerRequestType)}) => void;
  onDispatch: (action: ${ref(ids.studioActionType)}) => Promise<boolean>;
  theme: ${ref(ids.themeModeType)};
  onToggleTheme: () => void;
  projectId: string;
}`,
    ),
    block(
      ids.commandPaletteBlock,
      'CommandPalette',
      'component',
      `type PaletteNodeKind = 'thing' | 'code_module' | 'code_block' | 'event';

type PaletteEntry =
  | {
      id: string;
      section: 'lenses';
      lens: ${ref(ids.subgraphLensType)};
      isActive: boolean;
    }
  | {
      id: string;
      section: 'lenses';
      isResetAll: true;
    }
  | {
      id: string;
      section: 'nodes';
      node: ${ref(ids.nodeType)};
      snippet: string;
    }
  | {
      id: string;
      section: 'pipelines';
      pipeline: ${ref(ids.graphPipelineType)};
    }
  | {
      id: string;
      section: 'commands';
      label: string;
      description: string;
      icon: 'create' | 'roots' | 'history' | 'preview' | 'theme';
      tag?: string;
      run: () => void;
    };

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (target.isContentEditable) return true;
  return false;
}

function setsMatch(active: ReadonlySet<string> | null, predicates: string[]): boolean {
  if (active === null || active.size !== predicates.length) return false;
  return predicates.every((p) => active.has(p));
}

function makeUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function getKindIconName(kind: ${ref(ids.nodeType)}['kind']): ${ref(ids.iconNameType)} {
  switch (kind) {
    case 'code_module':
    case 'code_block':
      return 'code';
    case 'event':
      return 'clock';
    case 'link':
      return 'link';
    default:
      return 'fileText';
  }
}

function getNodeSnippet(index: ${ref(ids.graphIndexType)}, node: ${ref(ids.nodeType)}): string {
  if (typeof node.payload.filePath === 'string' && node.payload.filePath) {
    return node.payload.filePath;
  }
  if (node.kind === 'link') {
    const edge = index.linkById.get(node.id);
    if (edge) {
      const src = index.nodes.get(edge.source_id)?.title ?? edge.source_id.slice(-6);
      const tgt = index.nodes.get(edge.target_id)?.title ?? edge.target_id.slice(-6);
      return src + ' → ' + edge.predicate + ' → ' + tgt;
    }
  }
  if (typeof node.payload.text === 'string' && node.payload.text.trim()) {
    return node.payload.text.trim().slice(0, 120);
  }
  if (typeof node.payload.template === 'string' && node.payload.template.trim()) {
    return node.payload.template.trim().slice(0, 120);
  }
  return '';
}

function searchGraphNodes(
  index: ${ref(ids.graphIndexType)},
  query: string,
  limit: number,
): Array<{ node: ${ref(ids.nodeType)}; snippet: string }> {
  const q = query.trim().toLowerCase();
  const primary: Array<{ node: ${ref(ids.nodeType)}; snippet: string; score: number }> = [];
  for (const node of index.nodes.values()) {
    const isAux = node.kind === 'link' || node.kind === 'event';
    if (!q && isAux) continue;

    const title = node.title.toLowerCase();
    const id = node.id.toLowerCase();
    const text = typeof node.payload.text === 'string' ? node.payload.text.toLowerCase() : '';
    const template =
      typeof node.payload.template === 'string' ? node.payload.template.toLowerCase() : '';
    const filePath =
      typeof node.payload.filePath === 'string' ? node.payload.filePath.toLowerCase() : '';
    const edge = node.kind === 'link' ? index.linkById.get(node.id) : undefined;
    const predicate = edge ? edge.predicate.toLowerCase() : '';

    let score = 0;
    if (!q) {
      score = node.payload.isIndex === true ? 3 : 1;
    } else if (title === q) {
      score = 100;
    } else if (title.startsWith(q)) {
      score = 80;
    } else if (title.includes(q)) {
      score = 60;
    } else if (id === q || id.includes(q)) {
      score = 55;
    } else if (predicate && predicate.includes(q)) {
      score = 50;
    } else if (filePath && filePath.includes(q)) {
      score = 45;
    } else if (text.includes(q)) {
      score = 35;
    } else if (template.includes(q)) {
      score = 25;
    } else {
      continue;
    }

    if (isAux && q && !id.includes(q) && !predicate.includes(q) && !title.includes(q)) {
      continue;
    }
    primary.push({ node, snippet: getNodeSnippet(index, node), score });
  }

  primary.sort(
    (a, b) => b.score - a.score || a.node.title.localeCompare(b.node.title),
  );
  return primary.slice(0, limit).map((item) => ({ node: item.node, snippet: item.snippet }));
}

export function CommandPalette({
  index,
  open,
  onOpenChange,
  focusedRootId,
  subgraphLenses,
  enabledPredicates,
  onChangeEnabledPredicates,
  onSelectNode,
  onInspectNode,
  onReroot,
  onOpenRunner,
  onDispatch,
  theme,
  onToggleTheme,
  projectId,
}: ${ref(ids.commandPalettePropsType)}) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [mode, setMode] = useState<'search' | 'create'>('search');
  const [createTitle, setCreateTitle] = useState('');
  const [createKind, setCreateKind] = useState<PaletteNodeKind>('thing');
  const [createIsRoot, setCreateIsRoot] = useState(false);
  const [createUnderFocus, setCreateUnderFocus] = useState(false);
  const [creating, setCreating] = useState(false);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const createInputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
        return;
      }
      if (
        !open &&
        e.key === '/' &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        !isTypingTarget(e.target)
      ) {
        e.preventDefault();
        onOpenChange(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (!open) {
      setMode('search');
      setQuery('');
      setActiveIndex(0);
      setCreateTitle('');
      setCreateKind('thing');
      setCreateIsRoot(false);
      setCreateUnderFocus(false);
      setCreating(false);
      return;
    }
    const rafId = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [open]);

  useEffect(() => {
    if (open && mode === 'create') {
      const rafId = window.requestAnimationFrame(() => {
        createInputRef.current?.focus();
      });
      return () => window.cancelAnimationFrame(rafId);
    }
  }, [open, mode]);

  const pipelines = useMemo(() => ${ref(ids.getAllPipelinesBlock)}(index), [index]);

  const entries = useMemo<PaletteEntry[]>(() => {
    const q = query.trim().toLowerCase();
    const list: PaletteEntry[] = [];

    if (subgraphLenses.length > 0) {
      const matchingLenses = subgraphLenses.filter(
        (l) =>
          !q ||
          l.name.toLowerCase().includes(q) ||
          l.description.toLowerCase().includes(q) ||
          'lens'.includes(q) ||
          l.predicates.some((p) => p.toLowerCase().includes(q)),
      );
      for (const lens of matchingLenses) {
        list.push({
          id: 'lens:' + lens.lensNodeId,
          section: 'lenses',
          lens,
          isActive: setsMatch(enabledPredicates, lens.predicates),
        });
      }
    }
    if (
      enabledPredicates !== null &&
      (!q || 'all relations reset clear lens'.includes(q))
    ) {
      list.push({
        id: 'lens:reset-all',
        section: 'lenses',
        isResetAll: true,
      });
    }

    const matchingNodes = searchGraphNodes(index, query, q ? 12 : 6);
    for (const match of matchingNodes) {
      list.push({
        id: 'node:' + match.node.id,
        section: 'nodes',
        node: match.node,
        snippet: match.snippet,
      });
    }

    const matchingPipelines = pipelines.filter(
      (p) =>
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        (p.task?.toLowerCase().includes(q) ?? false) ||
        'routine pipeline run runner'.includes(q),
    );
    for (const pipeline of matchingPipelines) {
      list.push({
        id: 'pipeline:' + pipeline.pipelineNodeId,
        section: 'pipelines',
        pipeline,
      });
    }

    const commands: Array<Extract<PaletteEntry, { section: 'commands' }>> = [
      {
        id: 'cmd:create-node',
        section: 'commands',
        label: '+ Create New Node',
        description: 'Create a node inline in the live Kolko graph',
        icon: 'create',
        tag: 'action',
        run: () => {
          setCreateTitle(query.trim());
          setCreateUnderFocus(focusedRootId !== null);
          setMode('create');
        },
      },
      {
        id: 'cmd:open-history',
        section: 'commands',
        label: 'Open Checkpoints & Semantic History',
        description: 'Inspect op_seq history, undo entries, and named checkpoints',
        icon: 'history',
        tag: 'runner',
        run: () => {
          onOpenRunner({ targetNodeId: projectId, initialTab: 'history' });
          onOpenChange(false);
        },
      },
      {
        id: 'cmd:open-preview',
        section: 'commands',
        label: 'Preview Exported TypeScript',
        description: 'Inspect generated files and source maps in Execution Runner',
        icon: 'preview',
        tag: 'preview',
        run: () => {
          onOpenRunner({ targetNodeId: projectId, initialTab: 'preview' });
          onOpenChange(false);
        },
      },
      {
        id: 'cmd:reset-roots',
        section: 'commands',
        label: 'Reset to All Roots',
        description: 'Clear focused viewport root and show all Root Indexes',
        icon: 'roots',
        run: () => {
          onReroot(null);
          onOpenChange(false);
        },
      },
      {
        id: 'cmd:toggle-theme',
        section: 'commands',
        label: theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme',
        description:
          'Currently using ' + (theme === 'dark' ? 'Dark' : 'Light') + ' studio surface',
        icon: 'theme',
        tag: theme === 'dark' ? 'dark' : 'light',
        run: () => {
          onToggleTheme();
          onOpenChange(false);
        },
      },
    ];

    const filteredCommands = !q
      ? commands
      : commands.filter(
          (c) =>
            c.label.toLowerCase().includes(q) ||
            c.description.toLowerCase().includes(q) ||
            (c.tag?.toLowerCase().includes(q) ?? false),
        );
    list.push(...filteredCommands);

    return list;
  }, [
    query,
    subgraphLenses,
    enabledPredicates,
    index,
    pipelines,
    focusedRootId,
    projectId,
    theme,
    onOpenRunner,
    onReroot,
    onToggleTheme,
    onOpenChange,
  ]);

  useEffect(() => {
    setActiveIndex((prev) => {
      if (entries.length === 0) return 0;
      return Math.min(prev, entries.length - 1);
    });
  }, [entries.length]);

  useEffect(() => {
    if (!open || mode !== 'search') return;
    const el = listRef.current?.querySelector('[data-cp-index="' + activeIndex + '"]');
    if (el instanceof HTMLElement) {
      el.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex, open, mode]);

  const executeEntry = (entry: PaletteEntry, inspect = false) => {
    if (entry.section === 'lenses') {
      if ('isResetAll' in entry) {
        onChangeEnabledPredicates(null);
      } else {
        onChangeEnabledPredicates(new Set(entry.lens.predicates));
      }
      onOpenChange(false);
      return;
    }
    if (entry.section === 'nodes') {
      if (inspect) onInspectNode(entry.node.id);
      else onSelectNode(entry.node.id);
      onOpenChange(false);
      return;
    }
    if (entry.section === 'pipelines') {
      onOpenRunner({
        targetNodeId: projectId,
        pipelineNodeId: entry.pipeline.pipelineNodeId,
        initialTab: 'pipelines',
      });
      onOpenChange(false);
      return;
    }
    entry.run();
  };

  const handleSearchKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onOpenChange(false);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => (entries.length === 0 ? 0 : (i + 1) % entries.length));
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) =>
        entries.length === 0 ? 0 : (i - 1 + entries.length) % entries.length,
      );
      return;
    }
    if (e.key === 'Enter') {
      const target = entries[activeIndex];
      if (!target) return;
      e.preventDefault();
      executeEntry(target, e.metaKey || e.ctrlKey);
    }
  };

  const handleCreateSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const title = createTitle.trim();
    if (!title || creating) return;
    setCreating(true);
    const newId = makeUuid();
    let payload: Record<string, unknown>;
    if (createKind === 'code_module') {
      const lower = title.toLowerCase();
      const language = lower.endsWith('.tsx')
        ? 'tsx'
        : lower.endsWith('.css')
          ? 'css'
          : lower.endsWith('.html')
            ? 'html'
            : lower.endsWith('.json')
              ? 'json'
              : 'ts';
      payload = { filePath: title, language, rawContent: '' };
      if (createIsRoot) payload.isIndex = true;
    } else if (createKind === 'code_block') {
      payload = {
        symbolName: title,
        blockKind: 'const',
        exported: true,
        template: 'export const ' + title + ' = null;',
      };
      if (createIsRoot) payload.isIndex = true;
    } else if (createKind === 'event') {
      payload = {
        eventType: 'verification',
        opSeq: index.state.opSeq,
        status: 'valid',
        summary: title,
      };
    } else {
      payload = createIsRoot ? { isIndex: true } : {};
    }
    const action: ${ref(ids.studioActionType)} = {
      type: 'CreateNode',
      id: newId,
      title,
      kind: createKind,
      payload,
      ...(createUnderFocus && focusedRootId
        ? { parentId: focusedRootId, parentPredicate: 'contains' as const }
        : {}),
    };
    const ok = await onDispatch(action);
    setCreating(false);
    if (ok) {
      onInspectNode(newId);
      onOpenChange(false);
    }
  };

  const grouped = useMemo(() => {
    const lenses: Array<{
      entry: Extract<PaletteEntry, { section: 'lenses' }>;
      index: number;
    }> = [];
    const nodes: Array<{
      entry: Extract<PaletteEntry, { section: 'nodes' }>;
      index: number;
    }> = [];
    const routineItems: Array<{
      entry: Extract<PaletteEntry, { section: 'pipelines' }>;
      index: number;
    }> = [];
    const commands: Array<{
      entry: Extract<PaletteEntry, { section: 'commands' }>;
      index: number;
    }> = [];
    entries.forEach((entry, idx) => {
      if (entry.section === 'lenses') lenses.push({ entry, index: idx });
      else if (entry.section === 'nodes') nodes.push({ entry, index: idx });
      else if (entry.section === 'pipelines') routineItems.push({ entry, index: idx });
      else commands.push({ entry, index: idx });
    });
    return { lenses, nodes, routineItems, commands };
  }, [entries]);

  const lensOwnerTitle = subgraphLenses[0]?.ownerTitle;
  const focusedRootTitle = focusedRootId ? index.nodes.get(focusedRootId)?.title : null;

  const renderCommandIconName = (
    icon: Extract<PaletteEntry, { section: 'commands' }>['icon'],
  ): ${ref(ids.iconNameType)} => {
    switch (icon) {
      case 'create':
        return 'plus';
      case 'roots':
        return 'layers';
      case 'history':
        return 'history';
      case 'preview':
        return 'code';
      case 'theme':
        return theme === 'dark' ? 'sun' : 'moon';
    }
  };

  return (
    <>
      <button
        type="button"
        className="cp-trigger"
        onClick={() => onOpenChange(true)}
        aria-label="Search nodes, lenses, routines"
        aria-keyshortcuts="Meta+K Control+K /"
      >
        <${ref(ids.iconComponentBlock)} name="search" size={14} className="cp-trigger-icon" />
        <span className="cp-trigger-label">Search nodes, lenses, routines…</span>
        {enabledPredicates !== null && (
          <span
            className="cp-trigger-lens-dot"
            title="Active subgraph lens filter"
            aria-hidden="true"
          />
        )}
        <span className="cp-trigger-keys" aria-hidden="true">
          <kbd className="cp-kbd">⌘K</kbd>
        </span>
      </button>

      {open &&
        createPortal(
          <div
            className="cp-backdrop"
            role="presentation"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) onOpenChange(false);
            }}
          >
            <div
              className="cp-modal"
              role="dialog"
              aria-modal="true"
              aria-label="Universal Search and Command Palette"
            >
              {mode === 'create' ? (
                <form
                  className="cp-create-form"
                  onSubmit={(e) => {
                    void handleCreateSubmit(e);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      e.preventDefault();
                      e.stopPropagation();
                      setMode('search');
                    }
                  }}
                >
                  <div className="cp-create-header">
                    <span className="cp-create-title">Create New Node</span>
                    <button
                      type="button"
                      className="ko-btn ko-btn-ghost ko-btn-icon"
                      onClick={() => setMode('search')}
                      aria-label="Back to search"
                    >
                      <${ref(ids.iconComponentBlock)} name="x" size={14} />
                    </button>
                  </div>

                  <div className="cp-create-field">
                    <label className="cp-create-label" htmlFor="cp-create-title">
                      Title
                    </label>
                    <input
                      id="cp-create-title"
                      ref={createInputRef}
                      type="text"
                      className="ko-input"
                      placeholder="e.g., Architecture Notes"
                      value={createTitle}
                      onChange={(e) => setCreateTitle(e.target.value)}
                    />
                  </div>

                  <div className="cp-create-row">
                    <div className="cp-create-field">
                      <label className="cp-create-label" htmlFor="cp-create-kind">
                        Kind
                      </label>
                      <select
                        id="cp-create-kind"
                        className="ko-select"
                        value={createKind}
                        onChange={(e) => setCreateKind(e.target.value as PaletteNodeKind)}
                      >
                        <option value="thing">thing</option>
                        <option value="code_module">code_module</option>
                        <option value="code_block">code_block</option>
                        <option value="event">event</option>
                      </select>
                    </div>
                  </div>

                  {focusedRootId && (
                    <label className="cp-checkbox-row">
                      <input
                        type="checkbox"
                        checked={createUnderFocus}
                        onChange={(e) => setCreateUnderFocus(e.target.checked)}
                      />
                      Attach under “{focusedRootTitle ?? focusedRootId.slice(-6)}” via contains
                    </label>
                  )}

                  {createKind !== 'event' && (
                    <label className="cp-checkbox-row">
                      <input
                        type="checkbox"
                        checked={createIsRoot}
                        onChange={(e) => setCreateIsRoot(e.target.checked)}
                      />
                      Mark as explicit Root Index
                    </label>
                  )}

                  <div className="cp-create-actions">
                    <button
                      type="button"
                      className="ko-btn ko-btn-ghost"
                      onClick={() => setMode('search')}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="ko-btn ko-btn-primary"
                      disabled={!createTitle.trim() || creating}
                    >
                      <${ref(ids.iconComponentBlock)} name="plus" size={13} />
                      <span>{creating ? 'Creating…' : 'Create Node'}</span>
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="cp-input-row">
                    <${ref(ids.iconComponentBlock)} name="search" size={16} className="cp-input-icon" />
                    <input
                      ref={inputRef}
                      type="text"
                      className="cp-input"
                      placeholder="Search nodes, apply lenses, or run routines…"
                      value={query}
                      onChange={(e) => {
                        setQuery(e.target.value);
                        setActiveIndex(0);
                      }}
                      onKeyDown={handleSearchKeyDown}
                      aria-label="Command palette search"
                    />
                    {query && (
                      <button
                        type="button"
                        className="cp-clear-btn"
                        onClick={() => {
                          setQuery('');
                          setActiveIndex(0);
                          inputRef.current?.focus();
                        }}
                        aria-label="Clear search"
                      >
                        <${ref(ids.iconComponentBlock)} name="x" size={12} />
                      </button>
                    )}
                    <kbd className="cp-kbd">esc</kbd>
                  </div>

                  <div className="cp-body" ref={listRef}>
                    {entries.length === 0 ? (
                      <div className="cp-empty">No matching nodes, lenses, or routines.</div>
                    ) : (
                      <>
                        {grouped.lenses.length > 0 && (
                          <div className="cp-section">
                            <div className="cp-section-header">
                              <span>Subgraph Lenses</span>
                              {lensOwnerTitle && (
                                <span className="cp-section-scope">from {lensOwnerTitle}</span>
                              )}
                            </div>
                            {grouped.lenses.map(({ entry, index: entryIndex }) => {
                              const isActiveRow = entryIndex === activeIndex;
                              if ('isResetAll' in entry) {
                                return (
                                  <div
                                    key={entry.id}
                                    data-cp-index={entryIndex}
                                    role="option"
                                    aria-selected={isActiveRow}
                                    className={'cp-item ' + (isActiveRow ? 'cp-item--active' : '')}
                                    onMouseEnter={() => setActiveIndex(entryIndex)}
                                    onClick={() => executeEntry(entry)}
                                  >
                                    <span className="cp-item-icon">
                                      <${ref(ids.iconComponentBlock)} name="refresh" size={13} />
                                    </span>
                                    <span className="cp-item-main">
                                      <span className="cp-item-title">Show All Relations</span>
                                      <span className="cp-item-desc">
                                        Clear active predicate filter lens
                                      </span>
                                    </span>
                                    <span className="cp-item-tag">reset</span>
                                  </div>
                                );
                              }
                              return (
                                <div
                                  key={entry.id}
                                  data-cp-index={entryIndex}
                                  role="option"
                                  aria-selected={isActiveRow}
                                  className={'cp-item ' + (isActiveRow ? 'cp-item--active' : '')}
                                  onMouseEnter={() => setActiveIndex(entryIndex)}
                                  onClick={() => executeEntry(entry)}
                                >
                                  <span className="cp-item-icon cp-item-icon--accent">
                                    <${ref(ids.iconComponentBlock)}
                                      name={entry.isActive ? 'check' : 'filter'}
                                      size={13}
                                    />
                                  </span>
                                  <span className="cp-item-main">
                                    <span className="cp-item-title-row">
                                      <span className="cp-item-title">{entry.lens.name}</span>
                                      <span
                                        className={'cp-item-tag ' + (entry.isActive ? 'cp-item-tag--active' : '')}
                                      >
                                        {entry.lens.predicates.length} rels
                                      </span>
                                    </span>
                                    {entry.lens.description && (
                                      <span className="cp-item-desc">{entry.lens.description}</span>
                                    )}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {grouped.nodes.length > 0 && (
                          <div className="cp-section">
                            <div className="cp-section-header">
                              <span>Nodes</span>
                            </div>
                            {grouped.nodes.map(({ entry, index: entryIndex }) => {
                              const isActiveRow = entryIndex === activeIndex;
                              const { node, snippet } = entry;
                              return (
                                <div
                                  key={entry.id}
                                  data-cp-index={entryIndex}
                                  role="option"
                                  aria-selected={isActiveRow}
                                  className={'cp-item ' + (isActiveRow ? 'cp-item--active' : '')}
                                  onMouseEnter={() => setActiveIndex(entryIndex)}
                                  onClick={() => executeEntry(entry)}
                                >
                                  <span className="cp-item-icon">
                                    <${ref(ids.iconComponentBlock)}
                                      name={getKindIconName(node.kind)}
                                      size={14}
                                    />
                                  </span>
                                  <span className="cp-item-main">
                                    <span className="cp-item-title-row">
                                      <span className="cp-item-title">{node.title}</span>
                                      <span className="cp-item-tag">{node.kind}</span>
                                    </span>
                                    {snippet && <span className="cp-item-desc">{snippet}</span>}
                                  </span>
                                  <span className="cp-item-actions">
                                    <button
                                      type="button"
                                      className="cp-mini-btn"
                                      title="Inspect node (⌘↵)"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        onInspectNode(node.id);
                                        onOpenChange(false);
                                      }}
                                    >
                                      <span>Inspect</span>
                                      <${ref(ids.iconComponentBlock)} name="arrowUpRight" size={11} />
                                    </button>
                                    <button
                                      type="button"
                                      className="cp-mini-btn cp-mini-btn--icon"
                                      title="Re-root Outliner here"
                                      aria-label={'Re-root Outliner at ' + node.title}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        onReroot(node.id);
                                        onOpenChange(false);
                                      }}
                                    >
                                      <${ref(ids.iconComponentBlock)} name="crosshair" size={12} />
                                    </button>
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {grouped.routineItems.length > 0 && (
                          <div className="cp-section">
                            <div className="cp-section-header">
                              <span>Graph Routines</span>
                            </div>
                            {grouped.routineItems.map(({ entry, index: entryIndex }) => {
                              const isActiveRow = entryIndex === activeIndex;
                              const { pipeline } = entry;
                              return (
                                <div
                                  key={entry.id}
                                  data-cp-index={entryIndex}
                                  role="option"
                                  aria-selected={isActiveRow}
                                  className={'cp-item ' + (isActiveRow ? 'cp-item--active' : '')}
                                  onMouseEnter={() => setActiveIndex(entryIndex)}
                                  onClick={() => executeEntry(entry)}
                                >
                                  <span className="cp-item-icon cp-item-icon--accent">
                                    <${ref(ids.iconComponentBlock)} name="play" size={13} />
                                  </span>
                                  <span className="cp-item-main">
                                    <span className="cp-item-title-row">
                                      <span className="cp-item-title">{pipeline.title}</span>
                                      <span className="cp-item-tag">
                                        {pipeline.steps.length} steps
                                      </span>
                                    </span>
                                    <span className="cp-item-desc">
                                      {pipeline.description || 'Execute graph Pipeline node'}
                                    </span>
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {grouped.commands.length > 0 && (
                          <div className="cp-section">
                            <div className="cp-section-header">
                              <span>Quick Actions</span>
                            </div>
                            {grouped.commands.map(({ entry, index: entryIndex }) => {
                              const isActiveRow = entryIndex === activeIndex;
                              return (
                                <div
                                  key={entry.id}
                                  data-cp-index={entryIndex}
                                  role="option"
                                  aria-selected={isActiveRow}
                                  className={'cp-item ' + (isActiveRow ? 'cp-item--active' : '')}
                                  onMouseEnter={() => setActiveIndex(entryIndex)}
                                  onClick={() => executeEntry(entry)}
                                >
                                  <span
                                    className={'cp-item-icon ' + (entry.icon === 'history' || entry.icon === 'preview' ? 'cp-item-icon--accent' : '')}
                                  >
                                    <${ref(ids.iconComponentBlock)}
                                      name={renderCommandIconName(entry.icon)}
                                      size={14}
                                    />
                                  </span>
                                  <span className="cp-item-main">
                                    <span className="cp-item-title-row">
                                      <span className="cp-item-title">{entry.label}</span>
                                      {entry.tag && <span className="cp-item-tag">{entry.tag}</span>}
                                    </span>
                                    <span className="cp-item-desc">{entry.description}</span>
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </>
                    )}
                  </div>

                  <div className="cp-footer">
                    <div className="cp-footer-hints">
                      <span className="cp-hint">
                        <kbd className="cp-kbd">↑</kbd>
                        <kbd className="cp-kbd">↓</kbd> navigate
                      </span>
                      <span className="cp-hint">
                        <kbd className="cp-kbd">↵</kbd> select
                      </span>
                      <span className="cp-hint">
                        <kbd className="cp-kbd">⌘↵</kbd> inspect
                      </span>
                    </div>
                    <span>{index.nodes.size} nodes</span>
                  </div>
                </>
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}`,
    ),
  ],
};
