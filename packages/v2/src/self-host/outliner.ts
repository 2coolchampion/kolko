import { block, ref, SELF_HOST_IDS as ids, type SeedModule } from './model.ts';

export const outlinerModule: SeedModule = {
  id: ids.outlinerModule,
  realizes: ids.outlinerFeature,
  payload: {
    filePath: 'src/components/OutlinerGuides.tsx',
    language: 'tsx',
    header:
      "import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';",
  },
  blocks: [
    block(
      ids.outlinerPropsType,
      'OutlinerGuidesProps',
      'interface',
      `export interface OutlinerGuidesProps {
  index: ${ref(ids.graphIndexType)};
  rootIds: string[];
  orphanIds: string[];
  focusedRootId: string | null;
  subgraphLenses: ${ref(ids.subgraphLensType)}[];
  enabledPredicates: ReadonlySet<string> | null;
  onChangeEnabledPredicates: (next: Set<string> | null) => void;
  ordering: ${ref(ids.viewOrderingType)};
  onChangeOrdering: (next: ${ref(ids.viewOrderingType)}) => void;
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string | null) => void;
  onInspectNode: (nodeId: string, highlightKey?: string) => void;
  onReroot: (nodeId: string | null) => void;
  onDispatch: (action: ${ref(ids.studioActionType)}) => Promise<boolean>;
  pending?: boolean;
}`,
    ),
    block(
      ids.outlinerBlock,
      'OutlinerGuides',
      'component',
      `const INDENT_PX = 20;
const SLIDING_WINDOW_SLOTS = 6;
const MAX_VISIBLE_PILLS = 3;
const SAFETY_MAX_DEPTH = 24;

type SortField = 'title' | 'updated' | 'links' | 'kind';

const SORT_OPTIONS: Array<{ field: SortField; label: string }> = [
  { field: 'title', label: 'Title' },
  { field: 'updated', label: 'Updated' },
  { field: 'links', label: 'Links' },
  { field: 'kind', label: 'Kind' },
];

function getDirectionGlyph(direction: ${ref(ids.traversalDirectionType)}): string {
  return direction === 'outbound' ? '→' : '←';
}

function getDirectionTooltip(direction: ${ref(ids.traversalDirectionType)}): string {
  return direction === 'outbound'
    ? 'Outgoing relationship (this node → target)'
    : 'Incoming relationship (source → this node)';
}

function setsEqual(a: ReadonlySet<string> | null, b: string[]): boolean {
  if (!a) return false;
  const bSet = new Set(b);
  if (a.size !== bSet.size) return false;
  for (const item of bSet) {
    if (!a.has(item)) return false;
  }
  return true;
}

function countFilteredEdges(
  index: ${ref(ids.graphIndexType)},
  nodeId: string,
  enabledPredicates: ReadonlySet<string> | null,
): { total: number; filtered: number } {
  const outs = index.outgoing.get(nodeId) ?? [];
  const ins = index.incoming.get(nodeId) ?? [];
  const total = outs.length + ins.length;
  if (!enabledPredicates) return { total, filtered: total };
  let filtered = 0;
  for (const l of outs) if (enabledPredicates.has(l.predicate)) filtered += 1;
  for (const l of ins) if (enabledPredicates.has(l.predicate)) filtered += 1;
  return { total, filtered };
}

function buildRootOutlinerItems(
  index: ${ref(ids.graphIndexType)},
  nodeIds: string[],
  enabledPredicates: ReadonlySet<string> | null,
  ordering: ${ref(ids.viewOrderingType)},
): ${ref(ids.outlinerChildItemType)}[] {
  const items: ${ref(ids.outlinerChildItemType)}[] = [];
  for (const nodeId of nodeIds) {
    const node = index.nodes.get(nodeId);
    if (!node) continue;
    const counts = countFilteredEdges(index, nodeId, enabledPredicates);
    items.push({
      nodeId,
      node,
      branchKey: nodeId,
      depth: 0,
      path: [nodeId],
      incoming: null,
      pills: ${ref(ids.deriveRightRailPillsBlock)}(index, node),
      filteredChildCount: counts.filtered,
      totalEdgeCount: counts.total,
      canExpand: counts.filtered > 0,
      matchesSearch: false,
    });
  }
  if (ordering.mode === 'flat') {
    const dir = ordering.direction === 'asc' ? 1 : -1;
    items.sort((a, b) => {
      if (ordering.sortBy === 'title') return dir * a.node.title.localeCompare(b.node.title);
      if (ordering.sortBy === 'updated') return dir * (a.node.updated_at - b.node.updated_at);
      if (ordering.sortBy === 'links') return dir * (a.totalEdgeCount - b.totalEdgeCount);
      return dir * a.node.kind.localeCompare(b.node.kind);
    });
  }
  return items;
}

interface SiblingRef {
  nodeId: string;
  label: string;
  branchKey: string;
}

interface AncestorRef {
  nodeId: string;
  label: string;
  branchKey: string;
  depth: number;
  siblings: SiblingRef[];
}

interface OutlinerNodeDisplay {
  kind: 'node';
  key: string;
  item: ${ref(ids.outlinerChildItemType)};
  isExpanded: boolean;
  siblings: SiblingRef[];
  ancestorItems: AncestorRef[];
}

interface OutlinerContainerDisplay {
  kind: 'container';
  key: string;
  parentBranchKey: string;
  depth: number;
  group: ${ref(ids.relationGroupType)};
  isCollapsed: boolean;
}

type FlatOutlinerEntry = OutlinerNodeDisplay | OutlinerContainerDisplay;

interface PathRailSegment {
  nodeId: string;
  label: string;
  branchKey: string;
  depth: number;
  siblings: Array<SiblingRef & { isCurrent: boolean }>;
}

function ViewFilterPopover({
  index,
  subgraphLenses,
  enabledPredicates,
  onChangeEnabledPredicates,
  ordering,
  onChangeOrdering,
  containersDefaultExpanded,
  onToggleContainersDefaultExpanded,
  onInspectNode,
  onOpenChange,
}: {
  index: ${ref(ids.graphIndexType)};
  subgraphLenses: ${ref(ids.subgraphLensType)}[];
  enabledPredicates: ReadonlySet<string> | null;
  onChangeEnabledPredicates: (next: Set<string> | null) => void;
  ordering: ${ref(ids.viewOrderingType)};
  onChangeOrdering: (next: ${ref(ids.viewOrderingType)}) => void;
  containersDefaultExpanded: boolean;
  onToggleContainersDefaultExpanded: (next: boolean) => void;
  onInspectNode: (nodeId: string, highlightKey?: string) => void;
  onOpenChange?: (open: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const [relSearch, setRelSearch] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);

  const setPopoverOpen = useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      setOpen((prev) => {
        const resolved = typeof next === 'function' ? next(prev) : next;
        onOpenChange?.(resolved);
        return resolved;
      });
    },
    [onOpenChange],
  );

  const allPredicates = useMemo(() => {
    const defs = Array.from(index.relationTypes.values());
    defs.sort((a, b) => b.edgeCount - a.edgeCount || a.predicate.localeCompare(b.predicate));
    return defs;
  }, [index]);

  const filteredPredicates = useMemo(() => {
    const q = relSearch.trim().toLowerCase();
    if (!q) return allPredicates;
    return allPredicates.filter(
      (p) =>
        p.predicate.toLowerCase().includes(q) ||
        p.inverseLabel.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q),
    );
  }, [allPredicates, relSearch]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setPopoverOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (document.querySelector('[aria-modal="true"]')) return;
        e.preventDefault();
        e.stopPropagation();
        setPopoverOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown, true);
    };
  }, [open, setPopoverOpen]);

  const activeCount =
    enabledPredicates === null ? allPredicates.length : enabledPredicates.size;
  const isFiltered =
    enabledPredicates !== null && enabledPredicates.size < allPredicates.length;

  const sortSummary = useMemo(() => {
    if (ordering.mode === 'grouped') return 'Grouped';
    const arrow = ordering.direction === 'asc' ? '↑' : '↓';
    const match = SORT_OPTIONS.find((s) => s.field === ordering.sortBy);
    return (match?.label ?? ordering.sortBy) + ' ' + arrow;
  }, [ordering]);

  const togglePredicate = (predicate: string) => {
    const next =
      enabledPredicates === null
        ? new Set(allPredicates.map((p) => p.predicate))
        : new Set(enabledPredicates);
    if (next.has(predicate)) next.delete(predicate);
    else next.add(predicate);
    onChangeEnabledPredicates(next.size === allPredicates.length ? null : next);
  };

  const selectSort = (field: SortField) => {
    const nextDir: 'asc' | 'desc' =
      ordering.mode === 'flat' && ordering.sortBy === field
        ? ordering.direction === 'asc'
          ? 'desc'
          : 'asc'
        : 'asc';
    onChangeOrdering({ mode: 'flat', sortBy: field, direction: nextDir });
  };

  const lensOwnerTitle = subgraphLenses[0]?.ownerTitle ?? '';

  return (
    <div ref={rootRef} className="og-popover-root">
      <button
        type="button"
        onClick={() => setPopoverOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="dialog"
        className={'og-popover-trigger ' + (open || isFiltered || ordering.mode === 'flat' ? 'og-popover-trigger--active' : '')}
      >
        <${ref(ids.iconComponentBlock)} name="filter" size={13} />
        <span>{sortSummary}</span>
        {isFiltered && (
          <span className="og-filter-ratio">
            {activeCount}/{allPredicates.length}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="View, grouping, and relation lenses"
          className="og-popover"
        >
          <div className="og-popover-header">
            <span className="og-popover-title">View, Grouping &amp; Lens Palette</span>
            <button
              type="button"
              className="og-popover-close"
              aria-label="Close view palette"
              onClick={() => setPopoverOpen(false)}
            >
              <${ref(ids.iconComponentBlock)} name="x" size={13} />
            </button>
          </div>

          <div className="og-popover-body">
            {subgraphLenses.length > 0 && (
              <>
                <div className="og-popover-section">
                  <div className="og-section-label-row">
                    <span className="og-section-label">
                      <${ref(ids.iconComponentBlock)} name="filter" size={11} />
                      <span>Subgraph Lenses (from {lensOwnerTitle})</span>
                    </span>
                    {isFiltered && (
                      <button
                        type="button"
                        className="og-link-btn"
                        onClick={() => onChangeEnabledPredicates(null)}
                      >
                        Reset
                      </button>
                    )}
                  </div>

                  <div className="og-lens-list">
                    {subgraphLenses.map((contract) => {
                      const active = setsEqual(enabledPredicates, contract.predicates);
                      return (
                        <div
                          key={contract.lensNodeId}
                          className={'og-lens-row ' + (active ? 'og-lens-row--active' : '')}
                        >
                          <button
                            type="button"
                            className="og-lens-apply"
                            onClick={() => {
                              if (active) {
                                onChangeEnabledPredicates(null);
                              } else {
                                onChangeEnabledPredicates(new Set(contract.predicates));
                              }
                            }}
                          >
                            <div className="og-lens-name-line">
                              <span className="og-lens-name">{contract.name}</span>
                              <span className="og-lens-count">
                                {contract.predicates.length} rels
                              </span>
                            </div>
                            {contract.description && (
                              <span className="og-lens-desc">{contract.description}</span>
                            )}
                          </button>
                          <button
                            type="button"
                            className="og-lens-inspect"
                            title={'Inspect lens contract "' + contract.name + '"'}
                            aria-label={'Inspect lens contract ' + contract.name}
                            onClick={(e) => {
                              e.stopPropagation();
                              setPopoverOpen(false);
                              onInspectNode(contract.lensNodeId);
                            }}
                          >
                            <${ref(ids.iconComponentBlock)} name="arrowUpRight" size={13} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
                <div className="og-popover-divider" />
              </>
            )}

            <div className="og-popover-section">
              <div className="og-section-label-row">
                <span className="og-section-label">Ordering Mode</span>
                <span className="og-section-hint">
                  {ordering.mode === 'grouped' ? 'Relation containers' : 'Flat across relations'}
                </span>
              </div>

              <div className="og-mode-grid">
                <button
                  type="button"
                  className={'og-mode-btn ' + (ordering.mode === 'grouped' ? 'og-mode-btn--active' : '')}
                  onClick={() => onChangeOrdering({ mode: 'grouped' })}
                >
                  <${ref(ids.iconComponentBlock)} name="layers" size={13} />
                  <span>Grouped</span>
                </button>
                <button
                  type="button"
                  className={'og-mode-btn ' + (ordering.mode === 'flat' ? 'og-mode-btn--active' : '')}
                  onClick={() => {
                    if (ordering.mode !== 'flat') {
                      onChangeOrdering({ mode: 'flat', sortBy: 'title', direction: 'asc' });
                    }
                  }}
                >
                  <${ref(ids.iconComponentBlock)} name="filter" size={12} />
                  <span>Flat Sort</span>
                </button>
              </div>

              {ordering.mode === 'grouped' ? (
                <label className="og-checkbox-row">
                  <span>Containers collapsed by default</span>
                  <input
                    type="checkbox"
                    checked={!containersDefaultExpanded}
                    onChange={(e) => onToggleContainersDefaultExpanded(!e.target.checked)}
                  />
                </label>
              ) : (
                <div className="og-sort-options">
                  {SORT_OPTIONS.map((opt) => {
                    const active = ordering.mode === 'flat' && ordering.sortBy === opt.field;
                    return (
                      <button
                        key={opt.field}
                        type="button"
                        className={'og-sort-chip ' + (active ? 'og-sort-chip--active' : '')}
                        onClick={() => selectSort(opt.field)}
                      >
                        <span>{opt.label}</span>
                        {active && (
                          <span className="mono">
                            {ordering.direction === 'asc' ? '↑' : '↓'}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="og-popover-divider" />

            <div className="og-popover-section">
              <div className="og-section-label-row">
                <span className="og-section-label">
                  <${ref(ids.iconComponentBlock)} name="filter" size={11} />
                  <span>
                    Relation Lenses ({activeCount}/{allPredicates.length})
                  </span>
                </span>
                <div className="og-inline-actions">
                  <button
                    type="button"
                    className="og-link-btn"
                    onClick={() => onChangeEnabledPredicates(null)}
                  >
                    All
                  </button>
                  <button
                    type="button"
                    className="og-link-btn"
                    onClick={() => onChangeEnabledPredicates(new Set())}
                  >
                    None
                  </button>
                </div>
              </div>

              <div className="og-search-wrap">
                <${ref(ids.iconComponentBlock)} name="search" size={13} className="og-search-icon" />
                <input
                  type="text"
                  value={relSearch}
                  onChange={(e) => setRelSearch(e.target.value)}
                  placeholder="Search relation types…"
                  aria-label="Search relation types"
                  className="og-search-input"
                />
              </div>

              <div className="og-rel-list">
                {filteredPredicates.map((rel) => {
                  const checked =
                    enabledPredicates === null || enabledPredicates.has(rel.predicate);
                  return (
                    <button
                      key={rel.predicate}
                      type="button"
                      aria-pressed={checked}
                      className="og-rel-item"
                      onClick={() => togglePredicate(rel.predicate)}
                    >
                      <div className="og-rel-left">
                        <span
                          className={'og-checkbox-box ' + (checked ? 'og-checkbox-box--checked' : '')}
                        >
                          {checked && (
                            <${ref(ids.iconComponentBlock)} name="check" size={10} strokeWidth={3} />
                          )}
                        </span>
                        <span className="og-rel-name">{rel.predicate}</span>
                        {rel.isHierarchical && <span className="og-rel-tree-badge">tree</span>}
                      </div>
                      <span className="og-rel-count">{rel.edgeCount}</span>
                    </button>
                  );
                })}
                {filteredPredicates.length === 0 && (
                  <div className="og-rel-empty">No relations match “{relSearch}”</div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function RightRailPills({
  nodeId,
  nodeTitle,
  pills,
  onInspectPill,
}: {
  nodeId: string;
  nodeTitle: string;
  pills: ${ref(ids.rightRailPillType)}[];
  onInspectPill: (nodeId: string, highlightKey: string) => void;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [expanded, setExpanded] = useState(false);

  if (pills.length === 0) return null;

  const visible = expanded ? pills : pills.slice(0, MAX_VISIBLE_PILLS);
  const hiddenCount = Math.max(0, pills.length - visible.length);

  return (
    <div className="og-pills" onDoubleClick={(e) => e.stopPropagation()}>
      {visible.map((pill, idx) => {
        const showRole = hoveredIdx === idx;
        return (
          <button
            key={pill.highlightKey + '-' + pill.valueLabel + '-' + idx}
            type="button"
            className="og-pill"
            title={pill.roleLabel + ': ' + pill.valueLabel + ' — click to inspect'}
            onMouseEnter={() => setHoveredIdx(idx)}
            onMouseLeave={() => setHoveredIdx((prev) => (prev === idx ? null : prev))}
            onFocus={() => setHoveredIdx(idx)}
            onBlur={() => setHoveredIdx((prev) => (prev === idx ? null : prev))}
            onClick={(e) => {
              e.stopPropagation();
              onInspectPill(nodeId, pill.highlightKey);
            }}
          >
            {showRole && <span className="og-pill-role">{pill.roleLabel}:</span>}
            <span>{pill.valueLabel}</span>
          </button>
        );
      })}
      {hiddenCount > 0 && (
        <button
          type="button"
          className="og-pill-more"
          aria-label={'Show ' + hiddenCount + ' more properties for ' + nodeTitle}
          onClick={(e) => {
            e.stopPropagation();
            setExpanded(true);
          }}
        >
          +{hiddenCount}
        </button>
      )}
      {expanded && pills.length > MAX_VISIBLE_PILLS && (
        <button
          type="button"
          className="og-pill-more"
          onClick={(e) => {
            e.stopPropagation();
            setExpanded(false);
          }}
        >
          less
        </button>
      )}
    </div>
  );
}

function TitleEditor({
  title,
  isEditing,
  isRoot,
  canRename = true,
  matchesSearch,
  onStartEdit,
  onCancel,
  onCommit,
}: {
  title: string;
  isEditing: boolean;
  isRoot: boolean;
  canRename?: boolean;
  matchesSearch: boolean;
  onStartEdit: () => void;
  onCancel: () => void;
  onCommit: (nextTitle: string) => void;
}) {
  const [draft, setDraft] = useState(title);
  const inputRef = useRef<HTMLInputElement>(null);
  const settledRef = useRef(false);

  useEffect(() => {
    setDraft(title);
  }, [title]);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      settledRef.current = false;
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const commit = () => {
    if (settledRef.current) return;
    settledRef.current = true;
    const trimmed = draft.trim();
    if (trimmed && trimmed !== title) {
      onCommit(trimmed);
    } else {
      setDraft(title);
    }
    onCancel();
  };

  const cancel = () => {
    if (settledRef.current) return;
    settledRef.current = true;
    setDraft(title);
    onCancel();
  };

  if (isEditing) {
    return (
      <input
        ref={inputRef}
        type="text"
        value={draft}
        aria-label={'Edit title for ' + title}
        className="og-title-input"
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onClick={(e) => e.stopPropagation()}
        onDoubleClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === 'Enter') {
            e.preventDefault();
            commit();
          } else if (e.key === 'Escape') {
            e.preventDefault();
            cancel();
          }
        }}
      />
    );
  }

  return (
    <span
      className={'og-title ' + (isRoot ? 'og-title--root ' : '') + (matchesSearch ? 'og-title--match' : '')}
      title={canRename ? 'Double-click title to rename · Double-click row space to inspect' : 'Double-click to inspect'}
      onDoubleClick={(e) => {
        if (!canRename) return;
        e.stopPropagation();
        onStartEdit();
      }}
    >
      {title}
    </span>
  );
}

function InlineCreateRow({
  placeholder,
  contextLabel,
  paddingLeft,
  pending,
  onSubmit,
  onCancel,
}: {
  placeholder: string;
  contextLabel?: string;
  paddingLeft: number;
  pending?: boolean;
  onSubmit: (title: string) => void;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const submit = () => {
    if (pending) return;
    const trimmed = draft.trim();
    if (!trimmed) {
      onCancel();
      return;
    }
    onSubmit(trimmed);
  };

  return (
    <div
      className="og-create-row"
      style={{ paddingLeft: paddingLeft + 'px' }}
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
    >
      <${ref(ids.iconComponentBlock)} name="plus" size={13} className="og-rail-sep" />
      <input
        ref={inputRef}
        type="text"
        value={draft}
        placeholder={placeholder}
        className="og-create-input"
        disabled={pending}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === 'Enter') {
            e.preventDefault();
            submit();
          } else if (e.key === 'Escape') {
            e.preventDefault();
            onCancel();
          }
        }}
      />
      {contextLabel && (
        <span
          className="og-create-context"
          title={contextLabel.startsWith('→') ? getDirectionTooltip('outbound') : undefined}
        >
          {contextLabel}
        </span>
      )}
      <button type="button" className="og-create-confirm" disabled={pending} onClick={submit}>
        Add
      </button>
      <button
        type="button"
        className="og-create-cancel"
        aria-label="Cancel creating node"
        onClick={onCancel}
      >
        <${ref(ids.iconComponentBlock)} name="x" size={13} />
      </button>
    </div>
  );
}

export function OutlinerGuides({
  index,
  rootIds,
  orphanIds,
  focusedRootId,
  subgraphLenses,
  enabledPredicates,
  onChangeEnabledPredicates,
  ordering,
  onChangeOrdering,
  selectedNodeId,
  onSelectNode,
  onInspectNode,
  onReroot,
  onDispatch,
  pending,
}: ${ref(ids.outlinerPropsType)}) {
  const effectiveRootIds = useMemo(
    () => (focusedRootId !== null ? [focusedRootId] : rootIds),
    [focusedRootId, rootIds],
  );

  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(() => {
    const initial = new Set<string>();
    if (focusedRootId) {
      initial.add(focusedRootId);
    } else if (rootIds[0]) {
      initial.add(rootIds[0]);
    }
    return initial;
  });
  const [containersDefaultExpanded, setContainersDefaultExpanded] = useState(false);
  const [containerToggleOverrides, setContainerToggleOverrides] = useState<
    Record<string, boolean>
  >({});
  const [cursorKey, setCursorKey] = useState<string | null>(
    focusedRootId ?? rootIds[0] ?? null,
  );
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [scrollTopDepth, setScrollTopDepth] = useState(0);
  const [openDropdownDepth, setOpenDropdownDepth] = useState<number | null>(null);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [creatingRoot, setCreatingRoot] = useState(false);
  const [quickAddParent, setQuickAddParent] = useState<{
    branchKey: string;
    nodeId: string;
    title: string;
    depth: number;
  } | null>(null);
  const [orphansExpanded, setOrphansExpanded] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const lastFocusedRootRef = useRef<string | null>(focusedRootId);
  const lastSelectedPropRef = useRef<string | null>(selectedNodeId);
  const pendingRevealKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (lastFocusedRootRef.current === focusedRootId) return;
    lastFocusedRootRef.current = focusedRootId;
    pendingRevealKeyRef.current = null;
    setScrollTopDepth(0);
    setEditingKey(null);
    setQuickAddParent(null);
    setCreatingRoot(false);
    setOpenDropdownDepth(null);
    if (focusedRootId) {
      setExpandedNodes((prev) => {
        const next = new Set(prev);
        next.add(focusedRootId);
        return next;
      });
      setCursorKey(focusedRootId);
    } else if (rootIds[0]) {
      setExpandedNodes((prev) => {
        const next = new Set(prev);
        next.add(rootIds[0]);
        return next;
      });
      setCursorKey(rootIds[0]);
    }
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, [focusedRootId, rootIds]);

  useEffect(() => {
    if (openDropdownDepth === null) return;
    const onPointerDown = (e: MouseEvent) => {
      if (railRef.current && !railRef.current.contains(e.target as Node)) {
        setOpenDropdownDepth(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (document.querySelector('[aria-modal="true"]')) return;
        e.preventDefault();
        e.stopPropagation();
        setOpenDropdownDepth(null);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown, true);
    };
  }, [openDropdownDepth]);

  const isContainerCollapsed = useCallback(
    (containerKey: string): boolean => {
      if (containerKey in containerToggleOverrides) {
        return containerToggleOverrides[containerKey]!;
      }
      return !containersDefaultExpanded;
    },
    [containerToggleOverrides, containersDefaultExpanded],
  );

  const buildBranchEntries = useCallback(
    (
      sourceRootIds: string[],
      keyPrefix = '',
    ): { flat: FlatOutlinerEntry[]; byKey: Map<string, OutlinerNodeDisplay> } => {
      const flat: FlatOutlinerEntry[] = [];
      const byKey = new Map<string, OutlinerNodeDisplay>();

      const rawRoots = buildRootOutlinerItems(
        index,
        sourceRootIds,
        enabledPredicates,
        ordering,
      );
      const rootItems = keyPrefix
        ? rawRoots.map((r) => ({ ...r, branchKey: keyPrefix + r.branchKey }))
        : rawRoots;

      const rootSiblings: SiblingRef[] = rootItems.map((r) => ({
        nodeId: r.nodeId,
        label: r.node.title,
        branchKey: r.branchKey,
      }));

      const visit = (
        item: ${ref(ids.outlinerChildItemType)},
        siblings: SiblingRef[],
        ancestors: AncestorRef[],
        safetyDepth: number,
      ) => {
        const isExpanded = item.canExpand && expandedNodes.has(item.branchKey);
        const entry: OutlinerNodeDisplay = {
          kind: 'node',
          key: item.branchKey,
          item,
          isExpanded,
          siblings,
          ancestorItems: ancestors,
        };
        flat.push(entry);
        byKey.set(entry.key, entry);

        if (!isExpanded || safetyDepth >= SAFETY_MAX_DEPTH) return;

        const prevParentId =
          item.path.length >= 2 ? item.path[item.path.length - 2]! : null;
        const children = ${ref(ids.getOutlinerChildrenBlock)}(index, item.nodeId, {
          branchKey: item.branchKey,
          path: item.path,
          depth: item.depth,
          prevParentId,
          viaEdgeId: item.incoming?.edgeId ?? null,
          direction: 'both',
          enabledPredicates,
          ordering,
        });

        const nextAncestors: AncestorRef[] = [
          ...ancestors,
          {
            nodeId: item.nodeId,
            label: item.node.title,
            branchKey: item.branchKey,
            depth: item.depth,
            siblings,
          },
        ];

        if (ordering.mode === 'grouped') {
          const groups = ${ref(ids.groupChildrenByRelationBlock)}(children);
          for (const group of groups) {
            const containerKey = item.branchKey + '::grp::' + group.groupKey;
            const collapsed = isContainerCollapsed(containerKey);
            flat.push({
              kind: 'container',
              key: containerKey,
              parentBranchKey: item.branchKey,
              depth: item.depth + 1,
              group,
              isCollapsed: collapsed,
            });
            if (!collapsed) {
              const groupSiblings: SiblingRef[] = group.items.map((gi) => ({
                nodeId: gi.nodeId,
                label: gi.node.title,
                branchKey: gi.branchKey,
              }));
              for (const child of group.items) {
                visit(child, groupSiblings, nextAncestors, safetyDepth + 1);
              }
            }
          }
        } else {
          const flatSiblings: SiblingRef[] = children.map((ci) => ({
            nodeId: ci.nodeId,
            label: ci.node.title,
            branchKey: ci.branchKey,
          }));
          for (const child of children) {
            visit(child, flatSiblings, nextAncestors, safetyDepth + 1);
          }
        }
      };

      for (const rootItem of rootItems) {
        visit(rootItem, rootSiblings, [], 0);
      }

      return { flat, byKey };
    },
    [index, enabledPredicates, ordering, expandedNodes, isContainerCollapsed],
  );

  const visibleOrphanIds = useMemo(
    () => (focusedRootId === null ? orphanIds.filter((oid) => index.nodes.has(oid)) : []),
    [focusedRootId, orphanIds, index],
  );

  const { mainEntries, orphanEntries, flatEntries, nodeEntryByKey } = useMemo(() => {
    const main = buildBranchEntries(effectiveRootIds);
    const orphans =
      focusedRootId === null && orphansExpanded && visibleOrphanIds.length > 0
        ? buildBranchEntries(visibleOrphanIds, 'orphan::')
        : { flat: [] as FlatOutlinerEntry[], byKey: new Map<string, OutlinerNodeDisplay>() };

    const mergedByKey = new Map<string, OutlinerNodeDisplay>(main.byKey);
    for (const [k, v] of orphans.byKey) mergedByKey.set(k, v);

    return {
      mainEntries: main.flat,
      orphanEntries: orphans.flat,
      flatEntries: [...main.flat, ...orphans.flat],
      nodeEntryByKey: mergedByKey,
    };
  }, [buildBranchEntries, effectiveRootIds, focusedRootId, orphansExpanded, visibleOrphanIds]);

  useEffect(() => {
    if (flatEntries.length === 0) {
      if (cursorKey !== null) setCursorKey(null);
      return;
    }
    if (cursorKey && !flatEntries.some((e) => e.key === cursorKey)) {
      setCursorKey(flatEntries[0]!.key);
    }
  }, [flatEntries, cursorKey]);

  const scrollEntryIntoView = useCallback((key: string) => {
    const escaped =
      typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
        ? CSS.escape(key)
        : key.replace(/"/g, '\\\\"');
    const el = scrollContainerRef.current?.querySelector(
      '[data-og-entry-key="' + escaped + '"]',
    );
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, []);

  useEffect(() => {
    if (selectedNodeId === lastSelectedPropRef.current) return;
    lastSelectedPropRef.current = selectedNodeId;
    if (!selectedNodeId) return;
    const match = flatEntries.find(
      (e) => e.kind === 'node' && e.item.nodeId === selectedNodeId,
    );
    if (match) {
      pendingRevealKeyRef.current = null;
      setCursorKey(match.key);
      window.requestAnimationFrame(() => scrollEntryIntoView(match.key));
      return;
    }

    const fullPath = ${ref(ids.getPathToRootBlock)}(index, selectedNodeId);
    if (fullPath.length === 0) return;

    let path = fullPath;
    let keyPrefix = '';
    if (focusedRootId !== null) {
      const focusIdx = fullPath.indexOf(focusedRootId);
      if (focusIdx < 0) return;
      path = fullPath.slice(focusIdx);
    } else if (!rootIds.includes(fullPath[0]!)) {
      if (visibleOrphanIds.includes(fullPath[0]!)) {
        keyPrefix = 'orphan::';
        setOrphansExpanded(true);
      } else {
        return;
      }
    }

    const nextExpanded = new Set<string>();
    const nextContainers: Record<string, boolean> = {};
    let currKey = keyPrefix + path[0]!;
    for (let i = 0; i < path.length - 1; i++) {
      const parentId = path[i]!;
      const childId = path[i + 1]!;
      const outs = index.outgoing.get(parentId) ?? [];
      const edge =
        outs.find((l) => l.target_id === childId && l.predicate === 'contains') ??
        outs.find((l) => l.target_id === childId && l.predicate === 'belongs_to_module') ??
        outs.find((l) => l.target_id === childId && l.predicate === 'has_step');
      if (!edge) break;
      nextExpanded.add(currKey);
      nextContainers[currKey + '::grp::outbound::' + edge.predicate + '::' + edge.predicate] = false;
      currKey = currKey + '>' + edge.id + ':out:' + childId;
    }

    if (nextExpanded.size > 0) {
      setExpandedNodes((prev) => {
        const next = new Set(prev);
        for (const k of nextExpanded) next.add(k);
        return next;
      });
    }
    if (Object.keys(nextContainers).length > 0) {
      setContainerToggleOverrides((prev) => ({ ...prev, ...nextContainers }));
    }
    pendingRevealKeyRef.current = currKey;
  }, [selectedNodeId, flatEntries, index, focusedRootId, rootIds, visibleOrphanIds, scrollEntryIntoView]);

  useEffect(() => {
    const targetKey = pendingRevealKeyRef.current;
    if (!targetKey) return;
    if (flatEntries.some((e) => e.key === targetKey)) {
      pendingRevealKeyRef.current = null;
      setCursorKey(targetKey);
      window.requestAnimationFrame(() => scrollEntryIntoView(targetKey));
    }
  }, [flatEntries, scrollEntryIntoView]);

  const activeNodeEntry = useMemo(() => {
    if (cursorKey) {
      const direct = nodeEntryByKey.get(cursorKey);
      if (direct) return direct;
      const entry = flatEntries.find((e) => e.key === cursorKey);
      if (entry && entry.kind === 'container') {
        return nodeEntryByKey.get(entry.parentBranchKey) ?? null;
      }
    }
    const firstNode = flatEntries.find((e) => e.kind === 'node');
    return firstNode?.kind === 'node' ? firstNode : null;
  }, [cursorKey, nodeEntryByKey, flatEntries]);

  const focusedDepth = activeNodeEntry?.item.depth ?? 0;
  const windowShift = useMemo(
    () =>
      ${ref(ids.computeSlidingWindowShiftBlock)}(
        scrollTopDepth,
        focusedDepth,
        SLIDING_WINDOW_SLOTS,
      ),
    [scrollTopDepth, focusedDepth],
  );

  const handleScroll = useCallback(() => {
    const container = scrollContainerRef.current;
    if (!container) return;
    if (container.scrollTop <= 6) {
      setScrollTopDepth(0);
      return;
    }
    const containerTop = container.getBoundingClientRect().top;
    const rowEls = container.querySelectorAll<HTMLElement>('[data-og-depth]');
    let detected = 0;
    for (let i = 0; i < rowEls.length; i++) {
      const el = rowEls[i]!;
      const rect = el.getBoundingClientRect();
      if (rect.bottom > containerTop + 8) {
        const parsed = Number(el.dataset.ogDepth ?? '0');
        detected = Number.isFinite(parsed) ? parsed : 0;
        break;
      }
    }
    setScrollTopDepth((prev) => (prev === detected ? prev : detected));
  }, []);

  const selectCursor = useCallback(
    (entry: FlatOutlinerEntry) => {
      setCursorKey(entry.key);
      if (entry.kind === 'node') {
        lastSelectedPropRef.current = entry.item.nodeId;
        onSelectNode(entry.item.nodeId);
      }
    },
    [onSelectNode],
  );

  const toggleNodeExpand = useCallback((entry: OutlinerNodeDisplay) => {
    if (!entry.item.canExpand) return;
    setExpandedNodes((prev) => {
      const next = new Set(prev);
      if (next.has(entry.key)) next.delete(entry.key);
      else next.add(entry.key);
      return next;
    });
    setCursorKey(entry.key);
  }, []);

  const toggleContainer = useCallback((container: OutlinerContainerDisplay) => {
    setContainerToggleOverrides((prev) => ({
      ...prev,
      [container.key]: !container.isCollapsed,
    }));
    setCursorKey(container.key);
  }, []);

  const pathSegments = useMemo<PathRailSegment[]>(() => {
    if (!activeNodeEntry) return [];
    const segs: PathRailSegment[] = activeNodeEntry.ancestorItems.map((anc) => ({
      nodeId: anc.nodeId,
      label: anc.label,
      branchKey: anc.branchKey,
      depth: anc.depth,
      siblings: anc.siblings.map((s) => ({
        ...s,
        isCurrent: s.branchKey === anc.branchKey,
      })),
    }));
    segs.push({
      nodeId: activeNodeEntry.item.nodeId,
      label: activeNodeEntry.item.node.title,
      branchKey: activeNodeEntry.key,
      depth: activeNodeEntry.item.depth,
      siblings: activeNodeEntry.siblings.map((s) => ({
        ...s,
        isCurrent: s.branchKey === activeNodeEntry.key,
      })),
    });
    return segs;
  }, [activeNodeEntry]);

  const { visibleSegments, collapsedCount } = useMemo(() => {
    if (pathSegments.length <= 4) {
      return { visibleSegments: pathSegments, collapsedCount: 0 };
    }
    return {
      visibleSegments: [
        pathSegments[0]!,
        ...pathSegments.slice(pathSegments.length - 3),
      ],
      collapsedCount: pathSegments.length - 4,
    };
  }, [pathSegments]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || editingKey || creatingRoot || quickAddParent) return;
      if (popoverOpen || openDropdownDepth !== null) return;
      if (document.querySelector('[aria-modal="true"]')) return;

      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable ||
          target.closest('button, a, summary, [role="button"], [role="menuitem"], [role="option"], .ui-inspector, .vs-header'))
      ) {
        return;
      }

      const isRerootCombo = e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !e.altKey;
      if (!isRerootCombo && (e.altKey || e.metaKey || e.ctrlKey)) return;

      if (flatEntries.length === 0) return;

      const currentIdx = cursorKey
        ? flatEntries.findIndex((entry) => entry.key === cursorKey)
        : -1;
      const activeIdx = currentIdx >= 0 ? currentIdx : 0;
      const activeEntry = flatEntries[activeIdx];
      if (!activeEntry) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        const nextIdx =
          currentIdx < 0 ? 0 : Math.min(flatEntries.length - 1, currentIdx + 1);
        const next = flatEntries[nextIdx]!;
        selectCursor(next);
        scrollEntryIntoView(next.key);
        return;
      }

      if (e.key === 'ArrowUp') {
        e.preventDefault();
        const prevIdx = currentIdx <= 0 ? 0 : currentIdx - 1;
        const prev = flatEntries[prevIdx]!;
        selectCursor(prev);
        scrollEntryIntoView(prev.key);
        return;
      }

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (activeEntry.kind === 'container') {
          if (activeEntry.isCollapsed) {
            toggleContainer(activeEntry);
          } else if (activeIdx + 1 < flatEntries.length) {
            const next = flatEntries[activeIdx + 1]!;
            selectCursor(next);
            scrollEntryIntoView(next.key);
          }
          return;
        }
        if (activeEntry.item.canExpand && !activeEntry.isExpanded) {
          toggleNodeExpand(activeEntry);
        } else if (activeEntry.isExpanded && activeIdx + 1 < flatEntries.length) {
          const next = flatEntries[activeIdx + 1]!;
          selectCursor(next);
          scrollEntryIntoView(next.key);
        }
        return;
      }

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (activeEntry.kind === 'container') {
          if (!activeEntry.isCollapsed) {
            toggleContainer(activeEntry);
          } else {
            const parent = nodeEntryByKey.get(activeEntry.parentBranchKey);
            if (parent) {
              selectCursor(parent);
              scrollEntryIntoView(parent.key);
            }
          }
          return;
        }
        if (activeEntry.isExpanded) {
          toggleNodeExpand(activeEntry);
        } else if (activeEntry.ancestorItems.length > 0) {
          const parentKey =
            activeEntry.ancestorItems[activeEntry.ancestorItems.length - 1]!.branchKey;
          const parent = nodeEntryByKey.get(parentKey);
          if (parent) {
            selectCursor(parent);
            scrollEntryIntoView(parent.key);
          }
        }
        return;
      }

      // Let Escape bubble to the shell when no local popover/dropdown/inline editor is open.
      if (e.key === 'Escape') {
        return;
      }

      if (activeEntry.kind === 'container') {
        if (e.key === 'Enter' || e.code === 'Space' || e.key === ' ') {
          e.preventDefault();
          toggleContainer(activeEntry);
        }
        return;
      }

      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        onReroot(activeEntry.item.nodeId);
        return;
      }

      if (e.key === 'Enter') {
        e.preventDefault();
        if (activeEntry.item.canExpand) {
          selectCursor(activeEntry);
          toggleNodeExpand(activeEntry);
        } else {
          onInspectNode(activeEntry.item.nodeId);
        }
        return;
      }

      if (e.key === 'i' || e.key === 'I' || e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        onInspectNode(activeEntry.item.nodeId);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    editingKey,
    creatingRoot,
    quickAddParent,
    popoverOpen,
    openDropdownDepth,
    flatEntries,
    cursorKey,
    nodeEntryByKey,
    selectCursor,
    scrollEntryIntoView,
    toggleContainer,
    toggleNodeExpand,
    onReroot,
    onInspectNode,
  ]);

  const computePadLeft = (relDepth: number) =>
    12 + (windowShift > 0 ? 6 : 0) + relDepth * INDENT_PX;

  const renderGuides = (relDepth: number) => {
    if (relDepth <= 0 && windowShift <= 0) return null;
    return (
      <div className="og-guides" aria-hidden="true">
        {windowShift > 0 && (
          <span className="og-guide-shifted" style={{ width: '8px' }} />
        )}
        {Array.from({ length: relDepth }).map((_, level) => (
          <span
            key={level}
            className="og-guide-line"
            style={{
              width: (level === 0 ? (windowShift > 0 ? 20 : 22) : INDENT_PX) + 'px',
            }}
          />
        ))}
      </div>
    );
  };

  const renderNodeRow = (entry: OutlinerNodeDisplay) => {
    const { item } = entry;
    const isCursor = cursorKey === entry.key;
    const isEditing = editingKey === entry.key;
    const relDepth = Math.max(0, item.depth - windowShift);
    const padLeft = computePadLeft(relDepth);
    const isShiftedOutShallow = windowShift > 0 && item.depth < windowShift;

    return (
      <Fragment key={entry.key}>
        <div
          data-og-entry-key={entry.key}
          data-og-depth={item.depth}
          data-og-cursor={isCursor ? 'true' : 'false'}
          className={'og-row ' + (isCursor ? 'og-row--cursor' : '')}
          style={{ paddingLeft: padLeft + 'px' }}
          onClick={() => selectCursor(entry)}
          onDoubleClick={() => {
            if (isEditing) return;
            onInspectNode(item.nodeId);
          }}
        >
          {renderGuides(relDepth)}

          <div className="og-row-left">
            {isShiftedOutShallow && (
              <span
                className="og-level-pill"
                title={'Ancestor level L' + item.depth + ' (window shifted to L' + windowShift + '+)'}
              >
                L{item.depth}
              </span>
            )}

            <div className="og-chevron-slot">
              {item.canExpand ? (
                <button
                  type="button"
                  className="og-chevron-btn"
                  aria-expanded={entry.isExpanded}
                  aria-label={(entry.isExpanded ? 'Collapse ' : 'Expand ') + item.node.title}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleNodeExpand(entry);
                  }}
                  onDoubleClick={(e) => e.stopPropagation()}
                >
                  <${ref(ids.iconComponentBlock)}
                    name={entry.isExpanded ? 'chevronDown' : 'chevronRight'}
                    size={14}
                  />
                </button>
              ) : (
                <span className="og-leaf-dot" aria-hidden="true" />
              )}
            </div>

            {ordering.mode === 'flat' && item.incoming && (
              <span
                className="og-dir-badge"
                title={getDirectionTooltip(item.incoming.direction) + ' — ' + item.incoming.relationLabel}
              >
                <span title={getDirectionTooltip(item.incoming.direction)}>
                  {getDirectionGlyph(item.incoming.direction)}
                </span>{' '}
                {item.incoming.relationLabel}
              </span>
            )}

            <div className={'og-title-wrap ' + (isEditing ? 'og-title-wrap--editing' : '')}>
              <TitleEditor
                title={item.node.title}
                isEditing={isEditing}
                isRoot={item.depth === 0}
                canRename={item.node.kind !== 'link'}
                matchesSearch={item.matchesSearch}
                onStartEdit={() => {
                  if (item.node.kind === 'link') return;
                  selectCursor(entry);
                  setEditingKey(entry.key);
                }}
                onCancel={() => setEditingKey(null)}
                onCommit={(nextTitle) => {
                  void onDispatch({
                    type: 'RenameSymbol',
                    nodeId: item.nodeId,
                    newName: nextTitle,
                  });
                }}
              />
            </div>
          </div>

          <div className="og-row-right">
            <RightRailPills
              nodeId={item.nodeId}
              nodeTitle={item.node.title}
              pills={item.pills}
              onInspectPill={(nId, key) => {
                onInspectNode(nId, key);
              }}
            />

            <div className="og-row-tail">
              <span
                className="og-edge-count"
                title={item.filteredChildCount + ' in lens · ' + item.totalEdgeCount + ' total edges'}
              >
                {item.filteredChildCount}
                {item.totalEdgeCount !== item.filteredChildCount && (
                  <span className="og-edge-count-dim">/{item.totalEdgeCount}</span>
                )}
              </span>

              {!isEditing && (
                <div
                  className="og-hover-strip"
                  onClick={(e) => e.stopPropagation()}
                  onDoubleClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    className="og-hover-btn"
                    title="Set as viewport root (⌘/Ctrl+Enter)"
                    aria-label={'Re-root on ' + item.node.title}
                    onClick={() => onReroot(item.nodeId)}
                  >
                    <${ref(ids.iconComponentBlock)} name="crosshair" size={13} />
                  </button>
                  <button
                    type="button"
                    className="og-hover-btn"
                    title="Add child node via contains"
                    aria-label={'Add child under ' + item.node.title}
                    onClick={() => {
                      selectCursor(entry);
                      setCreatingRoot(false);
                      setQuickAddParent({
                        branchKey: entry.key,
                        nodeId: item.nodeId,
                        title: item.node.title,
                        depth: item.depth + 1,
                      });
                    }}
                  >
                    <${ref(ids.iconComponentBlock)} name="plus" size={13} />
                  </button>
                  <button
                    type="button"
                    className="og-hover-btn"
                    title="Open in Inspector (Space / I)"
                    aria-label={'Inspect ' + item.node.title}
                    onClick={() => {
                      onInspectNode(item.nodeId);
                    }}
                  >
                    <${ref(ids.iconComponentBlock)} name="arrowUpRight" size={13} />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {quickAddParent && quickAddParent.branchKey === entry.key && (
          <InlineCreateRow
            placeholder={'New child under “' + item.node.title + '”…'}
            contextLabel="→ contains"
            paddingLeft={computePadLeft(Math.max(0, quickAddParent.depth - windowShift))}
            pending={pending}
            onCancel={() => setQuickAddParent(null)}
            onSubmit={(title) => {
              const parentId = quickAddParent.nodeId;
              const parentKey = quickAddParent.branchKey;
              void onDispatch({
                type: 'CreateNode',
                title,
                kind: 'thing',
                parentId,
                parentPredicate: 'contains',
              }).then((ok) => {
                if (!ok) return;
                setExpandedNodes((prev) => {
                  const next = new Set(prev);
                  next.add(parentKey);
                  return next;
                });
                setContainerToggleOverrides((prev) => ({
                  ...prev,
                  [parentKey + '::grp::outbound::contains::contains']: false,
                }));
                setQuickAddParent(null);
              });
            }}
          />
        )}
      </Fragment>
    );
  };

  const renderContainerRow = (container: OutlinerContainerDisplay) => {
    const isCursor = cursorKey === container.key;
    const relDepth = Math.max(0, container.depth - windowShift);
    const padLeft = computePadLeft(relDepth);

    return (
      <div
        key={container.key}
        data-og-entry-key={container.key}
        data-og-depth={container.depth}
        className={'og-container-row ' + (isCursor ? 'og-container-row--cursor' : '')}
        style={{ paddingLeft: padLeft + 'px' }}
        onClick={() => toggleContainer(container)}
      >
        {renderGuides(relDepth)}
        <div className="og-container-label">
          <${ref(ids.iconComponentBlock)}
            name={container.isCollapsed ? 'chevronRight' : 'chevronDown'}
            size={12}
          />
          <span
            className="og-container-glyph"
            title={getDirectionTooltip(container.group.direction)}
          >
            {getDirectionGlyph(container.group.direction)}
          </span>
          <span className="og-container-name">{container.group.relationLabel}</span>
          <span className="og-container-count">({container.group.items.length})</span>
        </div>
        {container.isCollapsed && (
          <span className="og-container-state">collapsed</span>
        )}
      </div>
    );
  };

  const focusedRootNode = focusedRootId ? index.nodes.get(focusedRootId) ?? null : null;

  return (
    <div
      ref={rootRef}
      className="og-root og-density-comfortable"
      data-outliner-guides
      style={{ ['--og-window-shift' as string]: String(windowShift) }}
    >
      <div ref={railRef} className="og-rail">
        <div className="og-rail-left">
          <nav className="og-rail-nav" aria-label="Active node path rail">
            <div className="og-crumb">
              <button
                type="button"
                className={'og-crumb-btn ' + (focusedRootId === null && visibleSegments.length === 0 ? 'og-crumb-btn--active' : '')}
                title="Show all top-level Root Indexes"
                onClick={() => {
                  setOpenDropdownDepth(null);
                  onReroot(null);
                }}
              >
                <${ref(ids.iconComponentBlock)} name="layers" size={11} />
                <span className="og-crumb-label">Roots</span>
              </button>
            </div>

            {visibleSegments.map((seg, idx) => {
              const isLast = idx === visibleSegments.length - 1;
              const showEllipsis = collapsedCount > 0 && idx === 1;
              const hasSiblings = seg.siblings.length > 1;
              const isMenuOpen = openDropdownDepth === seg.depth;

              return (
                <Fragment key={seg.branchKey + '-' + seg.depth}>
                  <${ref(ids.iconComponentBlock)}
                    name="chevronRight"
                    size={12}
                    className="og-rail-sep"
                  />
                  {showEllipsis && (
                    <>
                      <span
                        className="og-rail-ellipsis"
                        title={
                          collapsedCount +
                          ' intermediate ancestor level' +
                          (collapsedCount === 1 ? '' : 's')
                        }
                      >
                        …+{collapsedCount}
                      </span>
                      <${ref(ids.iconComponentBlock)}
                        name="chevronRight"
                        size={12}
                        className="og-rail-sep"
                      />
                    </>
                  )}

                  <div className="og-crumb">
                    <button
                      type="button"
                      className={'og-crumb-btn ' + (isLast ? 'og-crumb-btn--active' : '')}
                      title={'L' + seg.depth + ': ' + seg.label}
                      onClick={() => {
                        setCursorKey(seg.branchKey);
                        lastSelectedPropRef.current = seg.nodeId;
                        onSelectNode(seg.nodeId);
                        scrollEntryIntoView(seg.branchKey);
                      }}
                    >
                      <span className="og-crumb-depth">L{seg.depth}</span>
                      <span className="og-crumb-label">{seg.label}</span>
                    </button>

                    {hasSiblings && (
                      <button
                        type="button"
                        className="og-crumb-caret"
                        aria-expanded={isMenuOpen}
                        aria-label={'Switch sibling at depth ' + seg.depth}
                        title={'Switch among ' + seg.siblings.length + ' siblings at L' + seg.depth}
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenDropdownDepth(isMenuOpen ? null : seg.depth);
                        }}
                      >
                        <${ref(ids.iconComponentBlock)} name="chevronDown" size={12} />
                      </button>
                    )}

                    {isMenuOpen && hasSiblings && (
                      <div
                        role="menu"
                        aria-label={'Siblings at depth ' + seg.depth}
                        className="og-crumb-menu"
                      >
                        <div className="og-crumb-menu-header">
                          Siblings at L{seg.depth} ({seg.siblings.length})
                        </div>
                        {seg.siblings.map((sib) => (
                          <button
                            key={sib.branchKey}
                            type="button"
                            role="menuitem"
                            className={'og-crumb-menu-item ' + (sib.isCurrent ? 'og-crumb-menu-item--current' : '')}
                            title={sib.label}
                            onClick={() => {
                              setOpenDropdownDepth(null);
                              setCursorKey(sib.branchKey);
                              lastSelectedPropRef.current = sib.nodeId;
                              onSelectNode(sib.nodeId);
                              setExpandedNodes((prev) => {
                                const next = new Set(prev);
                                next.add(sib.branchKey);
                                return next;
                              });
                              window.requestAnimationFrame(() =>
                                scrollEntryIntoView(sib.branchKey),
                              );
                            }}
                          >
                            {sib.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </Fragment>
              );
            })}
          </nav>
        </div>

        <div className="og-rail-right">
          <span
            className={'og-window-badge ' + (windowShift > 0 ? 'og-window-badge--shifted' : '')}
            title={
              windowShift > 0
                ? 'Indentation window shifted left by ' + windowShift + ' level' + (windowShift === 1 ? '' : 's')
                : 'Showing indentation levels L0–L' + (SLIDING_WINDOW_SLOTS - 1)
            }
          >
            <span>
              L{windowShift}–L{windowShift + SLIDING_WINDOW_SLOTS - 1}
            </span>
            {windowShift > 0 && (
              <span className="og-window-badge-shift">shifted -{windowShift}</span>
            )}
          </span>

          <ViewFilterPopover
            index={index}
            subgraphLenses={subgraphLenses}
            enabledPredicates={enabledPredicates}
            onChangeEnabledPredicates={onChangeEnabledPredicates}
            ordering={ordering}
            onChangeOrdering={onChangeOrdering}
            containersDefaultExpanded={containersDefaultExpanded}
            onToggleContainersDefaultExpanded={(next) => {
              setContainersDefaultExpanded(next);
              setContainerToggleOverrides({});
            }}
            onInspectNode={onInspectNode}
            onOpenChange={setPopoverOpen}
          />

          <button
            type="button"
            className="og-new-btn"
            disabled={pending}
            title={
              focusedRootId
                ? 'Create a new child under the focused root'
                : 'Create a new root index node'
            }
            onClick={() => {
              setQuickAddParent(null);
              setCreatingRoot((v) => !v);
            }}
          >
            <${ref(ids.iconComponentBlock)} name="plus" size={13} />
            <span>New</span>
          </button>
        </div>
      </div>

      <div
        ref={scrollContainerRef}
        className="og-scroll"
        onScroll={handleScroll}
      >
        {creatingRoot && (
          <InlineCreateRow
            placeholder={
              focusedRootNode
                ? 'New child under “' + focusedRootNode.title + '”…'
                : 'New root node title…'
            }
            contextLabel={focusedRootNode ? '→ contains' : 'Root Index'}
            paddingLeft={12}
            pending={pending}
            onCancel={() => setCreatingRoot(false)}
            onSubmit={(title) => {
              void onDispatch(
                focusedRootId
                  ? {
                      type: 'CreateNode',
                      title,
                      kind: 'thing',
                      parentId: focusedRootId,
                      parentPredicate: 'contains',
                    }
                  : {
                      type: 'CreateNode',
                      title,
                      kind: 'thing',
                      payload: { isIndex: true },
                    },
              ).then((ok) => {
                if (!ok) return;
                setCreatingRoot(false);
                if (focusedRootId) {
                  setExpandedNodes((prev) => {
                    const next = new Set(prev);
                    next.add(focusedRootId);
                    return next;
                  });
                  setContainerToggleOverrides((prev) => ({
                    ...prev,
                    [focusedRootId + '::grp::outbound::contains::contains']: false,
                  }));
                }
              });
            }}
          />
        )}

        <div className="og-list">
          {mainEntries.map((entry) =>
            entry.kind === 'container'
              ? renderContainerRow(entry)
              : renderNodeRow(entry),
          )}

          {mainEntries.length === 0 && visibleOrphanIds.length === 0 && (
            <div className="og-empty">No nodes to display.</div>
          )}
        </div>

        {focusedRootId === null && visibleOrphanIds.length > 0 && (
          <div>
            <button
              type="button"
              className="og-orphans-header"
              aria-expanded={orphansExpanded}
              onClick={() => setOrphansExpanded((v) => !v)}
            >
              <span className="og-orphans-left">
                <${ref(ids.iconComponentBlock)}
                  name={orphansExpanded ? 'chevronDown' : 'chevronRight'}
                  size={13}
                />
                <span>Orphans</span>
                <span className="og-orphans-count">({visibleOrphanIds.length})</span>
              </span>
              <span className="og-orphans-hint">
                {orphansExpanded ? 'click to collapse' : 'unparented nodes'}
              </span>
            </button>

            {orphansExpanded && (
              <div className="og-list">
                {orphanEntries.map((entry) =>
                  entry.kind === 'container'
                    ? renderContainerRow(entry)
                    : renderNodeRow(entry),
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}`,
    ),
  ],
};
