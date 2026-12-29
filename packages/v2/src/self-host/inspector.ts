import { block, ref, SELF_HOST_IDS as ids, type SeedModule } from './model.ts';

export const inspectorModule: SeedModule = {
  id: ids.inspectorModule,
  realizes: ids.inspectorFeature,
  payload: {
    filePath: 'src/components/UniversalInspector.tsx',
    language: 'tsx',
    header: "import { useEffect, useMemo, useRef, useState } from 'react';",
  },
  blocks: [
    block(
      ids.inspectorPropsType,
      'UniversalInspectorProps',
      'interface',
      `export interface UniversalInspectorProps {
  index: ${ref(ids.graphIndexType)};
  state: ${ref(ids.stateType)};
  nodeId: string;
  historyTrail: string[];
  highlightKey?: string;
  highlightNonce: number;
  onNavigate: (nodeId: string, highlightKey?: string) => void;
  onBack: () => void;
  onJumpTrail: (index: number) => void;
  onClose: () => void;
  onReroot: (nodeId: string) => void;
  onOpenRunner: (req: ${ref(ids.runnerRequestType)}) => void;
  onDispatch: (action: ${ref(ids.studioActionType)}) => Promise<boolean>;
  onDirtyChange?: (dirty: boolean) => void;
  pending?: boolean;
}`,
    ),
    block(
      ids.inspectorBlock,
      'UniversalInspector',
      'component',
      `const MULTILINE_KEYS = new Set(['text', 'template', 'rawContent', 'header']);
const MONOSPACE_KEYS = new Set(['template', 'rawContent', 'header']);
const REQUIRED_CODE_BLOCK_KEYS = new Set(['symbolName', 'template', 'exported', 'blockKind']);
const REQUIRED_CODE_MODULE_KEYS = new Set(['filePath', 'language']);
const REQUIRED_EVENT_KEYS = new Set(['eventType', 'opSeq', 'status', 'summary']);

function parseLooseValue(raw: string): unknown {
  const trimmed = raw.trim();
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;
  if (trimmed === 'null') return null;
  if (/^-?\\d+(\\.\\d+)?$/.test(trimmed)) {
    const n = Number(trimmed);
    if (Number.isFinite(n)) return n;
  }
  if (
    (trimmed.startsWith('[') && trimmed.endsWith(']')) ||
    (trimmed.startsWith('{') && trimmed.endsWith('}')) ||
    (trimmed.startsWith('"') && trimmed.endsWith('"'))
  ) {
    try {
      return JSON.parse(trimmed);
    } catch {
      return raw;
    }
  }
  return raw;
}

function formatTimestamp(ts: number): string {
  if (!Number.isFinite(ts) || ts <= 0) return '—';
  try {
    return new Date(ts).toISOString().replace('T', ' ').slice(0, 19);
  } catch {
    return String(ts);
  }
}

function isStringArray(v: unknown): v is string[] {
  return Array.isArray(v) && v.every((item) => typeof item === 'string');
}

function isRequiredKey(kind: ${ref(ids.nodeType)}['kind'], key: string): boolean {
  if (kind === 'code_block') return REQUIRED_CODE_BLOCK_KEYS.has(key);
  if (kind === 'code_module') return REQUIRED_CODE_MODULE_KEYS.has(key);
  if (kind === 'event') return REQUIRED_EVENT_KEYS.has(key);
  return false;
}

function escapeAttrValue(val: string): string {
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') {
    return CSS.escape(val);
  }
  return val.replace(/["\\\\]/g, '\\\\$&');
}

function isEditableElement(el: Element | null): boolean {
  if (!el) return false;
  const tag = el.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  return (el as HTMLElement).isContentEditable;
}

function InspectorNavStrip(props: {
  index: ${ref(ids.graphIndexType)};
  historyTrail: string[];
  onBack: () => void;
  onJumpTrail: (index: number) => void;
}) {
  const { index, historyTrail, onBack, onJumpTrail } = props;
  if (historyTrail.length <= 1) return null;

  type TrailEntry = { kind: 'item'; index: number; id: string } | { kind: 'ellipsis' };
  const entries: TrailEntry[] =
    historyTrail.length <= 3
      ? historyTrail.map((id, idx) => ({ kind: 'item', index: idx, id }))
      : [
          { kind: 'item', index: 0, id: historyTrail[0]! },
          { kind: 'ellipsis' },
          {
            kind: 'item',
            index: historyTrail.length - 2,
            id: historyTrail[historyTrail.length - 2]!,
          },
          {
            kind: 'item',
            index: historyTrail.length - 1,
            id: historyTrail[historyTrail.length - 1]!,
          },
        ];

  return (
    <nav className="ui-nav-strip" aria-label="Inspector navigation history">
      <button
        type="button"
        className="ui-back-btn"
        onClick={onBack}
        title="Go back to previous node (Alt+←)"
      >
        <${ref(ids.iconComponentBlock)} name="arrowLeft" size={12} />
        <span>Back</span>
      </button>
      <div className="ui-breadcrumbs">
        {entries.map((entry, pos) => {
          if (entry.kind === 'ellipsis') {
            return (
              <span key="ellipsis" className="ui-crumb-group">
                <${ref(ids.iconComponentBlock)} name="chevronRight" size={10} className="ui-crumb-sep" />
                <span
                  className="ui-crumb-ellipsis"
                  title={(historyTrail.length - 3) + ' earlier hop(s)'}
                >
                  …
                </span>
              </span>
            );
          }

          const label = index.nodes.get(entry.id)?.title ?? entry.id.slice(-6);
          const isCurrent = entry.index === historyTrail.length - 1;
          return (
            <span key={entry.index + '-' + entry.id} className="ui-crumb-group">
              {pos > 0 && (
                <${ref(ids.iconComponentBlock)} name="chevronRight" size={10} className="ui-crumb-sep" />
              )}
              {isCurrent ? (
                <span className="ui-crumb ui-crumb--current" aria-current="page" title={label}>
                  {label}
                </span>
              ) : (
                <button
                  type="button"
                  className="ui-crumb"
                  title={'Jump back to "' + label + '"'}
                  onClick={() => onJumpTrail(entry.index)}
                >
                  {label}
                </button>
              )}
            </span>
          );
        })}
      </div>
    </nav>
  );
}

function NodeSearchPicker(props: {
  index: ${ref(ids.graphIndexType)};
  selectedId: string;
  onSelect: (nodeId: string) => void;
  placeholder?: string;
  excludeIds?: ReadonlySet<string>;
}) {
  const { index, selectedId, onSelect, placeholder = 'Search any node…', excludeIds } = props;
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);

  const selectedNode = selectedId ? index.nodes.get(selectedId) : undefined;

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list: ${ref(ids.nodeType)}[] = [];
    for (const candidate of index.nodes.values()) {
      if (excludeIds && excludeIds.has(candidate.id)) continue;
      if (
        !q ||
        candidate.title.toLowerCase().includes(q) ||
        candidate.id.toLowerCase().includes(q) ||
        candidate.kind.toLowerCase().includes(q)
      ) {
        list.push(candidate);
      }
    }
    list.sort((a, b) => a.title.localeCompare(b.title));
    return list.slice(0, 20);
  }, [index, query, excludeIds]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query, open]);

  useEffect(() => {
    if (!open) return;
    const onDocDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocDown);
    return () => document.removeEventListener('mousedown', onDocDown);
  }, [open]);

  if (selectedNode) {
    return (
      <div className="ui-picker" ref={wrapRef}>
        <div className="ui-selected-target">
          <span title={selectedNode.title}>{selectedNode.title}</span>
          <button
            type="button"
            className="ui-mini-icon-btn"
            aria-label="Clear selected node"
            onClick={() => {
              onSelect('');
              setQuery('');
              setOpen(true);
            }}
          >
            <${ref(ids.iconComponentBlock)} name="x" size={12} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="ui-picker" ref={wrapRef}>
      <${ref(ids.iconComponentBlock)} name="search" size={12} className="ui-picker-icon" />
      <input
        type="text"
        className="ko-input ui-picker-input"
        placeholder={placeholder}
        value={query}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setOpen(true);
            setActiveIdx((i) => Math.min(i + 1, Math.max(matches.length - 1, 0)));
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActiveIdx((i) => Math.max(i - 1, 0));
          } else if (e.key === 'Enter' && open && matches[activeIdx]) {
            e.preventDefault();
            onSelect(matches[activeIdx]!.id);
            setQuery('');
            setOpen(false);
          } else if (e.key === 'Escape' && open) {
            e.stopPropagation();
            setOpen(false);
          }
        }}
      />
      {open && (
        <div className="ui-picker-dropdown" role="listbox">
          {matches.length === 0 ? (
            <div className="ui-picker-empty">No matching nodes</div>
          ) : (
            matches.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                role="option"
                aria-selected={idx === activeIdx}
                className={'ui-picker-option' + (idx === activeIdx ? ' ui-picker-option--active' : '')}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onSelect(item.id);
                  setQuery('');
                  setOpen(false);
                }}
              >
                <span className="ui-picker-option-title">{item.title}</span>
                <span className="ui-picker-option-meta">
                  {item.kind + ' · ' + item.id.slice(-4)}
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function StringPropertyEditor(props: {
  propKey: string;
  value: string;
  multiline: boolean;
  mono: boolean;
  disabled: boolean;
  isCodeTemplate: boolean;
  index: ${ref(ids.graphIndexType)};
  onDirty: (key: string, dirty: boolean) => void;
  onSave: (next: string) => Promise<boolean>;
  onNavigate: (nodeId: string) => void;
}) {
  const {
    propKey,
    value,
    multiline,
    mono,
    disabled,
    isCodeTemplate,
    index,
    onDirty,
    onSave,
    onNavigate,
  } = props;
  const [draft, setDraft] = useState(value);
  const [insertQuery, setInsertQuery] = useState('');
  const [insertId, setInsertId] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setDraft(value);
    onDirty('prop:' + propKey, false);
  }, [value, propKey, onDirty]);

  const dirty = draft !== value;

  useEffect(() => {
    onDirty('prop:' + propKey, dirty);
    return () => onDirty('prop:' + propKey, false);
  }, [dirty, propKey, onDirty]);

  const refPills = useMemo(
    () => (isCodeTemplate ? ${ref(ids.parseReferencePillsBlock)}(draft) : []),
    [isCodeTemplate, draft],
  );

  const codeBlockOptions = useMemo(() => {
    if (!isCodeTemplate) return [];
    const q = insertQuery.trim().toLowerCase();
    const list: ${ref(ids.nodeType)}[] = [];
    for (const candidate of index.nodes.values()) {
      if (candidate.kind !== 'code_block') continue;
      const sym = typeof candidate.payload.symbolName === 'string' ? candidate.payload.symbolName : candidate.title;
      if (
        !q ||
        sym.toLowerCase().includes(q) ||
        candidate.title.toLowerCase().includes(q) ||
        candidate.id.toLowerCase().includes(q)
      ) {
        list.push(candidate);
      }
    }
    list.sort((a, b) => a.title.localeCompare(b.title));
    return list.slice(0, 60);
  }, [isCodeTemplate, index, insertQuery]);

  const insertRefPill = () => {
    if (!insertId) return;
    const token = '{{ref:' + insertId + '}}';
    const el = textareaRef.current;
    if (el) {
      const start = el.selectionStart ?? draft.length;
      const end = el.selectionEnd ?? start;
      const next = draft.slice(0, start) + token + draft.slice(end);
      setDraft(next);
      window.setTimeout(() => {
        el.focus();
        el.setSelectionRange(start + token.length, start + token.length);
      }, 0);
    } else {
      setDraft(draft + token);
    }
    setInsertId('');
  };

  const commit = async () => {
    if (!dirty || disabled) return;
    const ok = await onSave(draft);
    if (ok) onDirty('prop:' + propKey, false);
  };

  return (
    <>
      {multiline ? (
        <textarea
          ref={textareaRef}
          className={'ko-textarea ui-prop-textarea' + (mono ? ' ui-prop-textarea--mono' : '')}
          rows={Math.min(12, Math.max(3, draft.split('\\n').length + 1))}
          value={draft}
          disabled={disabled}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && dirty) {
              e.preventDefault();
              void commit();
            } else if (e.key === 'Escape' && dirty) {
              e.stopPropagation();
              setDraft(value);
            }
          }}
        />
      ) : (
        <input
          type="text"
          className="ko-input ui-prop-input"
          value={draft}
          disabled={disabled}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && dirty) {
              e.preventDefault();
              void commit();
            } else if (e.key === 'Escape' && dirty) {
              e.stopPropagation();
              setDraft(value);
            }
          }}
        />
      )}

      {dirty && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
          <button
            type="button"
            className="ui-mini-text-btn"
            disabled={disabled}
            onClick={() => setDraft(value)}
          >
            Revert
          </button>
          <button
            type="button"
            className="ui-mini-text-btn ui-mini-text-btn--accent"
            disabled={disabled}
            onClick={() => void commit()}
          >
            Save
          </button>
        </div>
      )}

      {isCodeTemplate && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 2 }}>
          {refPills.length > 0 && (
            <div className="ui-ref-pills" aria-label="Referenced code blocks">
              {refPills.map((pill) => {
                const target = index.nodes.get(pill.id);
                const label = target
                  ? typeof target.payload.symbolName === 'string'
                    ? target.payload.symbolName
                    : target.title
                  : 'missing:' + pill.id.slice(-6);
                return (
                  <button
                    key={pill.id}
                    type="button"
                    className="ui-pred-chip"
                    title={
                      target
                        ? 'Inspect referenced block "' + label + '" (' + pill.count + ' ref)'
                        : 'Missing reference ' + pill.id
                    }
                    onClick={() => {
                      if (target) onNavigate(target.id);
                    }}
                  >
                    <span>{label}</span>
                    {pill.count > 1 && (
                      <span style={{ opacity: 0.65, fontSize: 10 }}>×{pill.count}</span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          <div className="ui-add-box-row">
            <input
              type="text"
              className="ko-input"
              style={{ height: 26, fontSize: 11.5, maxWidth: 110 }}
              placeholder="Filter ref…"
              aria-label="Filter reference blocks"
              value={insertQuery}
              onChange={(e) => setInsertQuery(e.target.value)}
            />
            <select
              className="ko-select mono"
              style={{ height: 26, fontSize: 11.5, flex: 1 }}
              aria-label="Insert Reference Pill"
              value={insertId}
              disabled={disabled}
              onChange={(e) => setInsertId(e.target.value)}
            >
              <option value="">Insert Reference Pill…</option>
              {codeBlockOptions.map((cb) => {
                const sym = typeof cb.payload.symbolName === 'string' ? cb.payload.symbolName : cb.title;
                return (
                  <option key={cb.id} value={cb.id}>
                    {sym + ' (' + cb.id.slice(-4) + ')'}
                  </option>
                );
              })}
            </select>
            <button
              type="button"
              className="ko-btn"
              style={{ height: 26, padding: '0 8px', fontSize: 11.5 }}
              disabled={disabled || !insertId}
              onClick={insertRefPill}
            >
              <${ref(ids.iconComponentBlock)} name="plus" size={11} />
              Insert
            </button>
          </div>
        </div>
      )}
    </>
  );
}

function SymbolNameEditor(props: {
  value: string;
  disabled: boolean;
  onDirty: (key: string, dirty: boolean) => void;
  onRename: (nextName: string) => Promise<boolean>;
}) {
  const { value, disabled, onDirty, onRename } = props;
  const [draft, setDraft] = useState(value);

  useEffect(() => {
    setDraft(value);
    onDirty('prop:symbolName', false);
  }, [value, onDirty]);

  const dirty = draft.trim() !== value;

  useEffect(() => {
    onDirty('prop:symbolName', dirty);
    return () => onDirty('prop:symbolName', false);
  }, [dirty, onDirty]);

  const commit = async () => {
    const trimmed = draft.trim();
    if (!trimmed || trimmed === value || disabled) return;
    const ok = await onRename(trimmed);
    if (ok) onDirty('prop:symbolName', false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <div className="ui-add-box-row">
        <input
          type="text"
          className="ko-input ui-prop-input mono"
          aria-label="Symbol name"
          value={draft}
          disabled={disabled}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && dirty) {
              e.preventDefault();
              void commit();
            } else if (e.key === 'Escape' && dirty) {
              e.stopPropagation();
              setDraft(value);
            }
          }}
        />
        <button
          type="button"
          className="ko-btn"
          style={{ height: 28, padding: '0 9px', fontSize: 12 }}
          disabled={disabled || !dirty || !draft.trim()}
          onClick={() => void commit()}
        >
          Rename
        </button>
      </div>
      <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
        Lossless rename updates declaration and preserves all UUID references.
      </span>
    </div>
  );
}

function NumberPropertyEditor(props: {
  propKey: string;
  value: number;
  disabled: boolean;
  onDirty: (key: string, dirty: boolean) => void;
  onSave: (next: number) => Promise<boolean>;
}) {
  const { propKey, value, disabled, onDirty, onSave } = props;
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    setDraft(String(value));
    onDirty('prop:' + propKey, false);
  }, [value, propKey, onDirty]);

  const parsed = Number(draft.trim());
  const valid = draft.trim() !== '' && Number.isFinite(parsed);
  const dirty = draft !== String(value);

  useEffect(() => {
    onDirty('prop:' + propKey, dirty);
    return () => onDirty('prop:' + propKey, false);
  }, [dirty, propKey, onDirty]);

  const commit = async () => {
    if (!valid || !dirty || disabled) return;
    const ok = await onSave(parsed);
    if (ok) onDirty('prop:' + propKey, false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <input
        type="number"
        className="ko-input ui-prop-input mono"
        value={draft}
        disabled={disabled}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && valid && dirty) {
            e.preventDefault();
            void commit();
          } else if (e.key === 'Escape' && dirty) {
            e.stopPropagation();
            setDraft(String(value));
          }
        }}
      />
      {dirty && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
          <button type="button" className="ui-mini-text-btn" onClick={() => setDraft(String(value))}>
            Revert
          </button>
          <button
            type="button"
            className="ui-mini-text-btn ui-mini-text-btn--accent"
            disabled={disabled || !valid}
            onClick={() => void commit()}
          >
            Save
          </button>
        </div>
      )}
    </div>
  );
}

function JsonPropertyEditor(props: {
  propKey: string;
  value: unknown;
  disabled: boolean;
  onDirty: (key: string, dirty: boolean) => void;
  onSave: (next: unknown) => Promise<boolean>;
}) {
  const { propKey, value, disabled, onDirty, onSave } = props;
  const serialized = useMemo(() => JSON.stringify(value, null, 2), [value]);
  const [draft, setDraft] = useState(serialized);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDraft(serialized);
    setError(null);
    onDirty('prop:' + propKey, false);
  }, [serialized, propKey, onDirty]);

  const dirty = draft !== serialized;

  useEffect(() => {
    onDirty('prop:' + propKey, dirty);
    return () => onDirty('prop:' + propKey, false);
  }, [dirty, propKey, onDirty]);

  const commit = async () => {
    if (disabled) return;
    try {
      const parsed: unknown = JSON.parse(draft);
      setError(null);
      const ok = await onSave(parsed);
      if (ok) onDirty('prop:' + propKey, false);
    } catch {
      setError('Invalid JSON — fix syntax before saving.');
    }
  };

  return (
    <>
      <textarea
        className="ko-textarea ui-prop-textarea ui-prop-textarea--mono"
        rows={Math.min(8, Math.max(2, draft.split('\\n').length))}
        value={draft}
        disabled={disabled}
        onChange={(e) => {
          setDraft(e.target.value);
          if (error) setError(null);
        }}
      />
      {error && <p className="ui-prop-error">{error}</p>}
      {dirty && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
          <button
            type="button"
            className="ui-mini-text-btn"
            onClick={() => {
              setDraft(serialized);
              setError(null);
            }}
          >
            Revert
          </button>
          <button
            type="button"
            className="ui-mini-text-btn ui-mini-text-btn--accent"
            disabled={disabled}
            onClick={() => void commit()}
          >
            Save JSON
          </button>
        </div>
      )}
    </>
  );
}

function StringArrayEditor(props: {
  propKey: string;
  values: string[];
  disabled: boolean;
  onDirty: (key: string, dirty: boolean) => void;
  onSave: (next: string[]) => Promise<boolean>;
}) {
  const { propKey, values, disabled, onDirty, onSave } = props;
  const [newTag, setNewTag] = useState('');
  const [rawMode, setRawMode] = useState(false);

  const addTag = () => {
    const t = newTag.trim();
    if (!t || disabled) return;
    void onSave([...values, t]);
    setNewTag('');
  };

  if (rawMode) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <JsonPropertyEditor
          propKey={propKey}
          value={values}
          disabled={disabled}
          onDirty={onDirty}
          onSave={(next) => onSave(Array.isArray(next) ? next.map(String) : values)}
        />
        <button
          type="button"
          className="ui-inline-link-btn"
          style={{ alignSelf: 'flex-start' }}
          onClick={() => setRawMode(false)}
        >
          Switch to chips
        </button>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <div className="ui-tags-wrap">
        {values.map((tag, i) => (
          <span key={tag + '-' + i} className="ui-tag-chip">
            {tag}
            <button
              type="button"
              className="ui-tag-remove"
              aria-label={'Remove ' + tag}
              disabled={disabled}
              onClick={() => void onSave(values.filter((_, idx) => idx !== i))}
            >
              <${ref(ids.iconComponentBlock)} name="x" size={10} />
            </button>
          </span>
        ))}
        <input
          type="text"
          className="ui-tag-input"
          placeholder="+ add item"
          disabled={disabled}
          value={newTag}
          onChange={(e) => setNewTag(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ',') {
              e.preventDefault();
              addTag();
            } else if (e.key === 'Backspace' && !newTag && values.length > 0 && !disabled) {
              void onSave(values.slice(0, -1));
            }
          }}
        />
      </div>
      <button
        type="button"
        className="ui-inline-link-btn"
        style={{ alignSelf: 'flex-start' }}
        onClick={() => setRawMode(true)}
      >
        Edit as JSON
      </button>
    </div>
  );
}

function SlotRowEditor(props: {
  slotKey: string;
  value: unknown;
  disabled: boolean;
  onDirty: (key: string, dirty: boolean) => void;
  onSave: (next: unknown) => Promise<boolean>;
}) {
  const { slotKey, value, disabled, onDirty, onSave } = props;
  const serialized = typeof value === 'string' ? value : JSON.stringify(value);
  const [draft, setDraft] = useState(serialized);

  useEffect(() => {
    setDraft(serialized);
    onDirty('slot:' + slotKey, false);
  }, [serialized, slotKey, onDirty]);

  const dirty = draft !== serialized;

  useEffect(() => {
    onDirty('slot:' + slotKey, dirty);
    return () => onDirty('slot:' + slotKey, false);
  }, [dirty, slotKey, onDirty]);

  const commit = async () => {
    if (!dirty || disabled) return;
    const ok = await onSave(parseLooseValue(draft));
    if (ok) onDirty('slot:' + slotKey, false);
  };

  return (
    <div className="ui-slot-row">
      <span className="ui-slot-key" title={slotKey}>
        {slotKey}
      </span>
      <input
        type="text"
        className="ko-input ui-prop-input mono"
        style={{ height: 26, fontSize: 11.5 }}
        value={draft}
        disabled={disabled}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && dirty) {
            e.preventDefault();
            void commit();
          } else if (e.key === 'Escape' && dirty) {
            e.stopPropagation();
            setDraft(serialized);
          }
        }}
      />
      <button
        type="button"
        className="ui-mini-text-btn ui-mini-text-btn--accent"
        disabled={disabled || !dirty}
        onClick={() => void commit()}
      >
        Save
      </button>
    </div>
  );
}

function ReifiedLinkSection(props: {
  index: ${ref(ids.graphIndexType)};
  link: ${ref(ids.linkType)};
  disabled: boolean;
  onDirty: (key: string, dirty: boolean) => void;
  onNavigateNode: (nodeId: string) => void;
  onDispatch: (action: ${ref(ids.studioActionType)}) => Promise<boolean>;
  onDeleted: () => void;
}) {
  const { index, link, disabled, onDirty, onNavigateNode, onDispatch, onDeleted } = props;
  const predicateDef = index.relationTypes.get(link.predicate);

  const [newSlotKey, setNewSlotKey] = useState('');
  const [newSlotVal, setNewSlotVal] = useState('');
  const [customPred, setCustomPred] = useState('');
  const [showCustomPred, setShowCustomPred] = useState(false);

  useEffect(() => {
    setNewSlotKey('');
    setNewSlotVal('');
    setCustomPred('');
    setShowCustomPred(false);
  }, [link.id]);

  const predicateOptions = useMemo(() => {
    const names = new Set<string>();
    for (const key of index.relationTypes.keys()) names.add(key);
    names.add(link.predicate);
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [index.relationTypes, link.predicate]);

  const slotEntries = Object.entries(link.slots ?? {});

  const handleAddSlot = (e: { preventDefault: () => void }) => {
    e.preventDefault();
    const k = newSlotKey.trim();
    if (!k || disabled) return;
    void onDispatch({
      type: 'UpdateLinkSlots',
      linkId: link.id,
      slots: { [k]: parseLooseValue(newSlotVal) },
    }).then((ok) => {
      if (ok) {
        setNewSlotKey('');
        setNewSlotVal('');
      }
    });
  };

  const handleCustomNarrow = (e: { preventDefault: () => void }) => {
    e.preventDefault();
    const nextPred = customPred.trim();
    if (!nextPred || disabled) return;
    void onDispatch({ type: 'NarrowLink', linkId: link.id, predicate: nextPred }).then((ok) => {
      if (ok) {
        setCustomPred('');
        setShowCustomPred(false);
      }
    });
  };

  const handleDeleteLink = () => {
    if (disabled) return;
    if (!window.confirm('Delete "' + link.predicate + '" link?')) return;
    void onDispatch({ type: 'DeleteLink', linkId: link.id }).then((ok) => {
      if (ok) onDeleted();
    });
  };

  return (
    <section className="ui-section" data-highlight-key="section:reified-link">
      <div className="ui-section-header">
        <h3 className="ui-section-title">Reified Binary Link</h3>
        <button
          type="button"
          className="ko-btn ko-btn-ghost ko-btn-danger"
          style={{ height: 24, padding: '0 8px', fontSize: 11.5 }}
          disabled={disabled}
          onClick={handleDeleteLink}
        >
          <${ref(ids.iconComponentBlock)} name="trash" size={11} />
          Delete Link
        </button>
      </div>

      <div className="ui-reified-card">
        <div className="ui-field-row">
          <span className="ui-field-label">Source → Target</span>
          <div className="ui-binary-endpoints">
            <button
              type="button"
              className="ui-node-chip"
              title="Inspect source node"
              onClick={() => onNavigateNode(link.source_id)}
            >
              <span className="ui-node-chip-label">
                {index.nodes.get(link.source_id)?.title ?? link.source_id.slice(-8)}
              </span>
            </button>
            <span className="ui-arrow-sep" title="Direction: Source → Target">
              →
            </span>
            <button
              type="button"
              className="ui-node-chip"
              title="Inspect target node"
              onClick={() => onNavigateNode(link.target_id)}
            >
              <span className="ui-node-chip-label">
                {index.nodes.get(link.target_id)?.title ?? link.target_id.slice(-8)}
              </span>
            </button>
          </div>
        </div>

        <div className="ui-field-row">
          <span className="ui-field-label">Predicate (NarrowLink)</span>
          <div className="ui-predicate-controls">
            <select
              className="ko-select mono"
              value={showCustomPred ? '__custom__' : link.predicate}
              aria-label="Link predicate"
              disabled={disabled}
              onChange={(e) => {
                const val = e.target.value;
                if (val === '__custom__') {
                  setShowCustomPred(true);
                } else {
                  setShowCustomPred(false);
                  if (val !== link.predicate) {
                    void onDispatch({ type: 'NarrowLink', linkId: link.id, predicate: val });
                  }
                }
              }}
            >
              {predicateOptions.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
              <option value="__custom__">Custom predicate…</option>
            </select>
          </div>
          {showCustomPred && (
            <form className="ui-add-box-row" onSubmit={handleCustomNarrow}>
              <input
                type="text"
                className="ko-input mono"
                placeholder="predicate_name"
                value={customPred}
                disabled={disabled}
                onChange={(e) => setCustomPred(e.target.value)}
              />
              <button
                type="submit"
                className="ko-btn ko-btn-primary"
                style={{ height: 28, padding: '0 9px', fontSize: 12 }}
                disabled={disabled || !customPred.trim()}
              >
                Apply
              </button>
            </form>
          )}
          {predicateDef && (
            <button
              type="button"
              className="ui-inline-link-btn"
              style={{ alignSelf: 'flex-start' }}
              title="Open the RelationType node (description, inverseLabel, isHierarchical, and justifying Goal)"
              onClick={() => onNavigateNode(predicateDef.nodeId)}
            >
              Inspect &ldquo;{link.predicate}&rdquo; definition
              <${ref(ids.iconComponentBlock)} name="arrowUpRight" size={12} />
            </button>
          )}
        </div>

        <div className="ui-field-row">
          <span className="ui-field-label">Slots</span>
          {slotEntries.length > 0 && (
            <div className="ui-slots-list">
              {slotEntries.map(([k, v]) => (
                <SlotRowEditor
                  key={link.id + ':' + k}
                  slotKey={k}
                  value={v}
                  disabled={disabled}
                  onDirty={onDirty}
                  onSave={(next) =>
                    onDispatch({
                      type: 'UpdateLinkSlots',
                      linkId: link.id,
                      slots: { [k]: next },
                    })
                  }
                />
              ))}
            </div>
          )}
          <form className="ui-add-box-row" onSubmit={handleAddSlot}>
            <input
              type="text"
              className="ko-input mono"
              placeholder="slot key"
              value={newSlotKey}
              disabled={disabled}
              onChange={(e) => setNewSlotKey(e.target.value)}
            />
            <input
              type="text"
              className="ko-input"
              placeholder="value"
              value={newSlotVal}
              disabled={disabled}
              onChange={(e) => setNewSlotVal(e.target.value)}
            />
            <button
              type="submit"
              className="ko-btn"
              style={{ height: 28, padding: '0 8px', fontSize: 12 }}
              disabled={disabled || !newSlotKey.trim()}
            >
              <${ref(ids.iconComponentBlock)} name="plus" size={12} />
              Slot
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}

function RelationshipRow(props: {
  link: ${ref(ids.linkType)};
  arrow: '→' | '←';
  targetNodeId: string;
  targetTitle: string;
  disabled: boolean;
  onNavigateNode: (nodeId: string) => void;
  onDeleteLink: (linkId: string) => void;
}) {
  const { link, arrow, targetNodeId, targetTitle, disabled, onNavigateNode, onDeleteLink } = props;
  const arrowTooltip =
    arrow === '→'
      ? 'Outgoing relationship (this node → target)'
      : 'Incoming relationship (source → this node)';

  return (
    <div className="ui-rel-row" data-highlight-key={'rel:' + link.id}>
      <button
        type="button"
        className="ui-pred-chip"
        title="Click to inspect this reified link (slots, predicate, metadata)"
        onClick={() => onNavigateNode(link.id)}
      >
        {link.predicate}
      </button>
      <span className="ui-rel-dir" title={arrowTooltip}>
        {arrow}
      </span>
      <button
        type="button"
        className="ui-rel-target"
        title={targetTitle}
        onClick={() => onNavigateNode(targetNodeId)}
      >
        {targetTitle}
      </button>
      <div className="ui-rel-actions">
        <button
          type="button"
          className="ui-mini-icon-btn ui-mini-icon-btn--danger"
          title="Delete link"
          aria-label={'Unlink ' + link.predicate}
          disabled={disabled}
          onClick={() => onDeleteLink(link.id)}
        >
          <${ref(ids.iconComponentBlock)} name="x" size={12} />
        </button>
      </div>
    </div>
  );
}

export function UniversalInspector(props: ${ref(ids.inspectorPropsType)}) {
  const {
    index,
    state,
    nodeId,
    historyTrail,
    highlightKey,
    highlightNonce,
    onNavigate,
    onBack,
    onJumpTrail,
    onClose,
    onReroot,
    onOpenRunner,
    onDispatch,
    onDirtyChange,
    pending = false,
  } = props;

  const node = index.nodes.get(nodeId);
  const outgoing = useMemo(() => index.outgoing.get(nodeId) ?? [], [index, nodeId]);
  const incoming = useMemo(() => index.incoming.get(nodeId) ?? [], [index, nodeId]);
  const reifiedLink = node?.kind === 'link' ? index.linkById.get(node.id) : undefined;
  const pipelines = useMemo(() => ${ref(ids.getNodePipelinesBlock)}(index, nodeId), [index, nodeId]);

  const instanceOfTargets = useMemo(() => {
    const out: { linkId: string; targetId: string; title: string }[] = [];
    for (const link of outgoing) {
      if (link.predicate !== 'instance_of') continue;
      const t = index.nodes.get(link.target_id);
      if (t) out.push({ linkId: link.id, targetId: t.id, title: t.title });
    }
    return out;
  }, [outgoing, index]);

  const nodeDiagnostics = useMemo(
    () => (node?.kind === 'code_block' ? state.diagnostics.filter((d) => d.nodeId === node.id) : []),
    [state.diagnostics, node],
  );

  const relationPredicates = useMemo(() => {
    const names = Array.from(index.relationTypes.keys());
    if (!names.includes('relates_to')) names.push('relates_to');
    names.sort((a, b) => a.localeCompare(b));
    return names;
  }, [index.relationTypes]);

  const rootRef = useRef<HTMLElement>(null);
  const dirtyKeysRef = useRef<Set<string>>(new Set());

  const reportDirty = useMemo(() => {
    return (key: string, dirty: boolean) => {
      const set = dirtyKeysRef.current;
      const had = set.has(key);
      if (dirty && !had) {
        set.add(key);
        onDirtyChange?.(true);
      } else if (!dirty && had) {
        set.delete(key);
        onDirtyChange?.(set.size > 0);
      }
    };
  }, [onDirtyChange]);

  const [titleDraft, setTitleDraft] = useState(node?.title ?? '');
  const [copiedId, setCopiedId] = useState(false);

  const [newPropKey, setNewPropKey] = useState('');
  const [newPropVal, setNewPropVal] = useState('');

  const [showCreateLink, setShowCreateLink] = useState(false);
  const [linkPred, setLinkPred] = useState('relates_to');
  const [customPred, setCustomPred] = useState('');
  const [linkTargetId, setLinkTargetId] = useState('');

  const selfExcludeIds = useMemo(() => new Set([nodeId]), [nodeId]);

  useEffect(() => {
    dirtyKeysRef.current.clear();
    onDirtyChange?.(false);
    setTitleDraft(node?.title ?? '');
    setCopiedId(false);
    setNewPropKey('');
    setNewPropVal('');
    setShowCreateLink(false);
    setLinkPred('relates_to');
    setCustomPred('');
    setLinkTargetId('');
    return () => {
      dirtyKeysRef.current.clear();
      onDirtyChange?.(false);
    };
  }, [nodeId, onDirtyChange]);

  useEffect(() => {
    if (node) setTitleDraft(node.title);
  }, [node?.title]);

  const titleDirty = !!node && node.kind !== 'link' && titleDraft.trim() !== node.title;

  useEffect(() => {
    reportDirty('title', titleDirty);
  }, [titleDirty, reportDirty]);

  useEffect(() => {
    if (historyTrail.length <= 1) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.altKey || e.key !== 'ArrowLeft' || e.metaKey || e.ctrlKey || e.shiftKey) return;
      if (document.querySelector('[aria-modal="true"]')) return;
      if (isEditableElement(document.activeElement)) return;
      e.preventDefault();
      onBack();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [historyTrail.length, onBack]);

  useEffect(() => {
    if (!highlightKey || !rootRef.current) return;
    const selector = '[data-highlight-key="' + escapeAttrValue(highlightKey) + '"]';
    const timer = window.setTimeout(() => {
      const target = rootRef.current?.querySelector<HTMLElement>(selector);
      if (!target) return;
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      target.classList.remove('ko-highlight-flash');
      void target.offsetWidth;
      target.classList.add('ko-highlight-flash');
      window.setTimeout(() => {
        target.classList.remove('ko-highlight-flash');
      }, 1450);
    }, 30);
    return () => window.clearTimeout(timer);
  }, [nodeId, highlightKey, highlightNonce]);

  const latestOpSeq = useMemo(() => {
    const entry = state.opLog.find((o) => o.target_id === nodeId);
    return entry ? entry.op_seq : null;
  }, [state.opLog, nodeId]);

  const outgoingByPredicate = useMemo(() => {
    const groups: { predicate: string; links: ${ref(ids.linkType)}[] }[] = [];
    const map = new Map<string, ${ref(ids.linkType)}[]>();
    for (const l of outgoing) {
      const arr = map.get(l.predicate);
      if (arr) arr.push(l);
      else {
        const next = [l];
        map.set(l.predicate, next);
        groups.push({ predicate: l.predicate, links: next });
      }
    }
    return groups;
  }, [outgoing]);

  const incomingByPredicate = useMemo(() => {
    const groups: { predicate: string; links: ${ref(ids.linkType)}[] }[] = [];
    const map = new Map<string, ${ref(ids.linkType)}[]>();
    for (const l of incoming) {
      const arr = map.get(l.predicate);
      if (arr) arr.push(l);
      else {
        const next = [l];
        map.set(l.predicate, next);
        groups.push({ predicate: l.predicate, links: next });
      }
    }
    return groups;
  }, [incoming]);

  if (!node) {
    return (
      <aside ref={rootRef} className="ui-inspector" aria-label="Universal Inspector">
        <header className="ui-header">
          <InspectorNavStrip
            index={index}
            historyTrail={historyTrail}
            onBack={onBack}
            onJumpTrail={onJumpTrail}
          />
          <div className="ui-header-meta">
            <span className="ui-kind-badge">missing</span>
            <button
              type="button"
              className="ko-btn ko-btn-ghost ko-btn-icon"
              onClick={onClose}
              aria-label="Close inspector"
            >
              <${ref(ids.iconComponentBlock)} name="x" size={15} />
            </button>
          </div>
        </header>
        <div className="ui-missing">
          <p style={{ margin: 0 }}>
            This node is no longer in the active graph (it may have been deleted).
          </p>
          {historyTrail.length > 1 ? (
            <button type="button" className="ko-btn" onClick={onBack}>
              <${ref(ids.iconComponentBlock)} name="arrowLeft" size={13} />
              Back to previous node
            </button>
          ) : (
            <button type="button" className="ko-btn" onClick={onClose}>
              Close Inspector
            </button>
          )}
        </div>
      </aside>
    );
  }

  const commitTitle = () => {
    const trimmed = titleDraft.trim();
    if (!trimmed || trimmed === node.title || node.kind === 'link' || pending) return;
    void onDispatch({ type: 'RenameSymbol', nodeId: node.id, newName: trimmed }).then((ok) => {
      if (ok) reportDirty('title', false);
    });
  };

  const deletePayloadKey = (key: string) => {
    if (pending || isRequiredKey(node.kind, key)) return;
    const next: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(node.payload)) {
      if (k !== key) next[k] = v;
    }
    void onDispatch({ type: 'UpdatePayload', nodeId: node.id, payload: next, replace: true });
  };

  const handleToggleRootIndex = (checked: boolean) => {
    if (pending) return;
    if (checked) {
      void onDispatch({ type: 'UpdatePayload', nodeId: node.id, payload: { isIndex: true } });
    } else {
      deletePayloadKey('isIndex');
    }
  };

  const handleDeleteNode = () => {
    if (pending) return;
    if (!window.confirm('Delete "' + node.title + '"? This can be undone from Checkpoints & History.')) return;
    void onDispatch({ type: 'DeleteNode', nodeId: node.id }).then((ok) => {
      if (!ok) return;
      dirtyKeysRef.current.clear();
      onDirtyChange?.(false);
      if (historyTrail.length > 1) onBack();
      else onClose();
    });
  };

  const handleAddProperty = (e: { preventDefault: () => void }) => {
    e.preventDefault();
    const k = newPropKey.trim();
    if (!k || pending) return;
    void onDispatch({
      type: 'UpdatePayload',
      nodeId: node.id,
      payload: { [k]: parseLooseValue(newPropVal) },
    }).then((ok) => {
      if (ok) {
        setNewPropKey('');
        setNewPropVal('');
      }
    });
  };

  const handleCreateLink = (e: { preventDefault: () => void }) => {
    e.preventDefault();
    const pred = linkPred === '__custom__' ? customPred.trim() : linkPred;
    if (!pred || !linkTargetId || pending) return;
    void onDispatch({
      type: 'CreateLink',
      sourceId: node.id,
      targetId: linkTargetId,
      predicate: pred,
    }).then((ok) => {
      if (ok) {
        setLinkTargetId('');
        setCustomPred('');
        setShowCreateLink(false);
      }
    });
  };

  const payloadEntries = Object.entries(node.payload).filter(([k]) => k !== 'isIndex');
  const totalRelationships = outgoing.length + incoming.length;

  return (
    <aside
      ref={rootRef}
      className="ui-inspector"
      aria-label={'Inspector for ' + node.title}
    >
      <header className="ui-header">
        <InspectorNavStrip
          index={index}
          historyTrail={historyTrail}
          onBack={onBack}
          onJumpTrail={onJumpTrail}
        />

        <div className="ui-header-meta">
          <div className="ui-header-badges" data-highlight-key="type">
            <span className="ui-kind-badge" data-highlight-key="meta:kind">
              {node.kind}
            </span>
            {instanceOfTargets.map((inst) => (
              <button
                key={inst.linkId}
                type="button"
                className="ui-pred-chip"
                title={'Inspect ontology concept "' + inst.title + '"'}
                onClick={() => onNavigate(inst.targetId)}
              >
                {inst.title}
              </button>
            ))}
          </div>
          <div className="ui-header-actions">
            <button
              type="button"
              className="ko-btn ko-btn-ghost ko-btn-icon"
              title="Focus as root"
              aria-label="Focus as root"
              onClick={() => onReroot(node.id)}
            >
              <${ref(ids.iconComponentBlock)} name="crosshair" size={14} />
            </button>
            <button
              type="button"
              className="ko-btn ko-btn-ghost ko-btn-icon ko-btn-danger"
              title="Delete node"
              aria-label="Delete node"
              disabled={pending}
              onClick={handleDeleteNode}
            >
              <${ref(ids.iconComponentBlock)} name="trash" size={14} />
            </button>
            <button
              type="button"
              className="ko-btn ko-btn-ghost ko-btn-icon"
              title="Close inspector"
              aria-label="Close inspector"
              onClick={onClose}
            >
              <${ref(ids.iconComponentBlock)} name="x" size={15} />
            </button>
          </div>
        </div>

        {node.kind === 'link' ? (
          <div
            className="ui-title-input"
            style={{ color: 'var(--text-secondary)', cursor: 'default' }}
            title="Narrow link predicate in Reified Binary Link below"
          >
            {node.title}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <input
              type="text"
              className="ui-title-input"
              aria-label="Node title"
              value={titleDraft}
              disabled={pending}
              onChange={(e) => setTitleDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && titleDirty) {
                  e.preventDefault();
                  commitTitle();
                } else if (e.key === 'Escape' && titleDirty) {
                  e.stopPropagation();
                  setTitleDraft(node.title);
                }
              }}
            />
            {titleDirty && (
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                <button
                  type="button"
                  className="ui-mini-text-btn"
                  disabled={pending}
                  onClick={() => setTitleDraft(node.title)}
                >
                  Revert
                </button>
                <button
                  type="button"
                  className="ui-mini-text-btn ui-mini-text-btn--accent"
                  disabled={pending || !titleDraft.trim()}
                  onClick={commitTitle}
                >
                  Save title
                </button>
              </div>
            )}
          </div>
        )}

        {node.kind !== 'link' && node.kind !== 'event' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <label className="ui-root-toggle" data-highlight-key="prop:isIndex">
              <input
                type="checkbox"
                checked={node.payload.isIndex === true}
                disabled={pending}
                onChange={(e) => handleToggleRootIndex(e.target.checked)}
              />
              Root Index
            </label>
          </div>
        )}
      </header>

      <div className="ui-body">
        {reifiedLink && (
          <ReifiedLinkSection
            index={index}
            link={reifiedLink}
            disabled={pending}
            onDirty={reportDirty}
            onNavigateNode={(targetId) => onNavigate(targetId)}
            onDispatch={onDispatch}
            onDeleted={() => {
              dirtyKeysRef.current.clear();
              onDirtyChange?.(false);
              if (historyTrail.length > 1) onBack();
              else onClose();
            }}
          />
        )}

        {nodeDiagnostics.length > 0 && (
          <section className="ui-section">
            <div className="ui-section-header">
              <h3 className="ui-section-title" style={{ color: 'var(--danger)' }}>
                <${ref(ids.iconComponentBlock)} name="alert" size={12} />
                TypeScript Diagnostics
                <span className="ui-section-count">{nodeDiagnostics.length}</span>
              </h3>
            </div>
            <div className="er-diag-list">
              {nodeDiagnostics.map((d, idx) => (
                <div key={d.code + '-' + d.line + '-' + idx} className="er-diag-item">
                  <div className="er-diag-head">
                    <span>{d.code + ' · ' + d.filePath + ':' + d.line + ':' + d.column}</span>
                  </div>
                  <div className="er-diag-msg">{d.message}</div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="ui-section">
          <div className="ui-section-header">
            <h3 className="ui-section-title">
              Properties
              <span className="ui-section-count">{payloadEntries.length}</span>
            </h3>
          </div>

          {payloadEntries.length === 0 ? (
            <p className="ui-empty-note">No custom properties yet. Add one below.</p>
          ) : (
            <div className="ui-props-list">
              {payloadEntries.map(([key, value]) => {
                const locked = isRequiredKey(node.kind, key);

                if (typeof value === 'boolean') {
                  return (
                    <div
                      key={key}
                      className="ui-prop-row ui-prop-row--inline"
                      data-highlight-key={'prop:' + key}
                    >
                      <label className="ui-prop-bool-label">
                        <input
                          type="checkbox"
                          checked={value}
                          disabled={pending}
                          onChange={(e) =>
                            void onDispatch({
                              type: 'UpdatePayload',
                              nodeId: node.id,
                              payload: { [key]: e.target.checked },
                            })
                          }
                        />
                        <span className="ui-prop-key">{key}</span>
                      </label>
                      {!locked && (
                        <button
                          type="button"
                          className="ui-mini-icon-btn ui-mini-icon-btn--danger"
                          title={'Delete property ' + key}
                          aria-label={'Delete property ' + key}
                          disabled={pending}
                          onClick={() => deletePayloadKey(key)}
                        >
                          <${ref(ids.iconComponentBlock)} name="x" size={12} />
                        </button>
                      )}
                    </div>
                  );
                }

                const isMultiline =
                  typeof value === 'string' &&
                  (MULTILINE_KEYS.has(key) || value.length > 80 || value.includes('\\n'));
                const isMono = MONOSPACE_KEYS.has(key);

                return (
                  <div key={key} className="ui-prop-row" data-highlight-key={'prop:' + key}>
                    <div className="ui-prop-head">
                      <span className="ui-prop-key">{key}</span>
                      {!locked && (
                        <div className="ui-prop-head-actions">
                          <button
                            type="button"
                            className="ui-mini-icon-btn ui-mini-icon-btn--danger"
                            title={'Delete property ' + key}
                            aria-label={'Delete property ' + key}
                            disabled={pending}
                            onClick={() => deletePayloadKey(key)}
                          >
                            <${ref(ids.iconComponentBlock)} name="x" size={12} />
                          </button>
                        </div>
                      )}
                    </div>

                    {node.kind === 'code_block' && key === 'symbolName' && typeof value === 'string' ? (
                      <SymbolNameEditor
                        key={node.id + ':' + key}
                        value={value}
                        disabled={pending}
                        onDirty={reportDirty}
                        onRename={(newName) =>
                          onDispatch({ type: 'RenameSymbol', nodeId: node.id, newName })
                        }
                      />
                    ) : typeof value === 'string' ? (
                      <StringPropertyEditor
                        key={node.id + ':' + key}
                        propKey={key}
                        value={value}
                        multiline={isMultiline}
                        mono={isMono}
                        disabled={pending}
                        isCodeTemplate={node.kind === 'code_block' && key === 'template'}
                        index={index}
                        onDirty={reportDirty}
                        onSave={(next) =>
                          onDispatch({
                            type: 'UpdatePayload',
                            nodeId: node.id,
                            payload: { [key]: next },
                          })
                        }
                        onNavigate={(targetId) => onNavigate(targetId)}
                      />
                    ) : typeof value === 'number' ? (
                      <NumberPropertyEditor
                        key={node.id + ':' + key}
                        propKey={key}
                        value={value}
                        disabled={pending}
                        onDirty={reportDirty}
                        onSave={(next) =>
                          onDispatch({
                            type: 'UpdatePayload',
                            nodeId: node.id,
                            payload: { [key]: next },
                          })
                        }
                      />
                    ) : isStringArray(value) ? (
                      <StringArrayEditor
                        key={node.id + ':' + key}
                        propKey={key}
                        values={value}
                        disabled={pending}
                        onDirty={reportDirty}
                        onSave={(next) =>
                          onDispatch({
                            type: 'UpdatePayload',
                            nodeId: node.id,
                            payload: { [key]: next },
                          })
                        }
                      />
                    ) : (
                      <JsonPropertyEditor
                        key={node.id + ':' + key}
                        propKey={key}
                        value={value}
                        disabled={pending}
                        onDirty={reportDirty}
                        onSave={(next) =>
                          onDispatch({
                            type: 'UpdatePayload',
                            nodeId: node.id,
                            payload: { [key]: next },
                          })
                        }
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <form className="ui-add-prop-form" onSubmit={handleAddProperty}>
            <input
              type="text"
              className="ko-input ui-add-prop-key"
              placeholder="key"
              aria-label="New property key"
              value={newPropKey}
              disabled={pending}
              onChange={(e) => setNewPropKey(e.target.value)}
            />
            <input
              type="text"
              className="ko-input"
              placeholder="value (auto-JSON)"
              aria-label="New property value"
              value={newPropVal}
              disabled={pending}
              onChange={(e) => setNewPropVal(e.target.value)}
            />
            <button
              type="submit"
              className="ko-btn"
              style={{ height: 28, padding: '0 9px', fontSize: 12 }}
              disabled={pending || !newPropKey.trim()}
            >
              <${ref(ids.iconComponentBlock)} name="plus" size={12} />
              Add property
            </button>
          </form>
        </section>

        <section className="ui-section">
          <div className="ui-section-header">
            <h3 className="ui-section-title">
              Relationships
              <span className="ui-section-count">{totalRelationships}</span>
            </h3>
            <button
              type="button"
              className="ui-create-link-toggle"
              onClick={() => setShowCreateLink((v) => !v)}
            >
              <${ref(ids.iconComponentBlock)} name={showCreateLink ? 'x' : 'plus'} size={11} />
              {showCreateLink ? 'Cancel' : 'Create Link'}
            </button>
          </div>

          {showCreateLink && (
            <form className="ui-add-box" onSubmit={handleCreateLink}>
              <div className="ui-add-box-row">
                <select
                  className="ko-select mono"
                  aria-label="New link predicate"
                  value={linkPred}
                  disabled={pending}
                  onChange={(e) => setLinkPred(e.target.value)}
                >
                  {relationPredicates.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                  <option value="__custom__">Custom predicate…</option>
                </select>
                {linkPred === '__custom__' && (
                  <input
                    type="text"
                    className="ko-input mono"
                    placeholder="predicate_name"
                    value={customPred}
                    disabled={pending}
                    onChange={(e) => setCustomPred(e.target.value)}
                  />
                )}
              </div>
              <div className="ui-add-box-row">
                <NodeSearchPicker
                  index={index}
                  selectedId={linkTargetId}
                  onSelect={setLinkTargetId}
                  placeholder="Search target node…"
                  excludeIds={selfExcludeIds}
                />
                <button
                  type="submit"
                  className="ko-btn ko-btn-primary"
                  style={{ height: 28, padding: '0 10px', fontSize: 12 }}
                  disabled={
                    pending ||
                    !linkTargetId ||
                    (linkPred === '__custom__' && !customPred.trim())
                  }
                >
                  Link
                </button>
              </div>
            </form>
          )}

          {totalRelationships === 0 ? (
            <p className="ui-empty-note">No relationships attached to this node yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {outgoing.length > 0 && (
                <div className="ui-rel-group">
                  <span className="ui-rel-group-label">{'Outgoing (' + outgoing.length + ')'}</span>
                  {outgoingByPredicate.map((group) => (
                    <div
                      key={'out-' + group.predicate}
                      data-highlight-key={'rel:' + group.predicate}
                      style={{ display: 'flex', flexDirection: 'column', gap: 4 }}
                    >
                      {group.links.map((link) => (
                        <RelationshipRow
                          key={link.id}
                          link={link}
                          arrow="→"
                          targetNodeId={link.target_id}
                          targetTitle={index.nodes.get(link.target_id)?.title ?? link.target_id.slice(-8)}
                          disabled={pending}
                          onNavigateNode={(id) => onNavigate(id)}
                          onDeleteLink={(linkId) => void onDispatch({ type: 'DeleteLink', linkId })}
                        />
                      ))}
                    </div>
                  ))}
                </div>
              )}

              {incoming.length > 0 && (
                <div className="ui-rel-group">
                  <span className="ui-rel-group-label">{'Incoming (' + incoming.length + ')'}</span>
                  {incomingByPredicate.map((group) => (
                    <div
                      key={'in-' + group.predicate}
                      data-highlight-key={'rel:' + group.predicate}
                      style={{ display: 'flex', flexDirection: 'column', gap: 4 }}
                    >
                      {group.links.map((link) => (
                        <RelationshipRow
                          key={link.id}
                          link={link}
                          arrow="←"
                          targetNodeId={link.source_id}
                          targetTitle={index.nodes.get(link.source_id)?.title ?? link.source_id.slice(-8)}
                          disabled={pending}
                          onNavigateNode={(id) => onNavigate(id)}
                          onDeleteLink={(linkId) => void onDispatch({ type: 'DeleteLink', linkId })}
                        />
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>

        <details className="ui-record-details">
          <summary>
            <${ref(ids.iconComponentBlock)} name="chevronRight" size={13} className="ui-record-chevron" />
            Record details
          </summary>
          <div className="ui-record-grid">
            <span className="ui-record-label">id</span>
            <span className="ui-record-val">
              <span>{node.id}</span>
              <button
                type="button"
                className="ui-mini-icon-btn"
                title={copiedId ? 'Copied!' : 'Copy UUID'}
                aria-label="Copy node UUID"
                onClick={() => {
                  navigator.clipboard?.writeText(node.id).catch(() => {});
                  setCopiedId(true);
                  window.setTimeout(() => setCopiedId(false), 1200);
                }}
              >
                <${ref(ids.iconComponentBlock)} name="fileText" size={11} />
              </button>
            </span>

            <span className="ui-record-label">kind</span>
            <span className="ui-record-val">{node.kind}</span>

            <span className="ui-record-label">created_at</span>
            <span className="ui-record-val">{formatTimestamp(node.created_at)}</span>

            <span className="ui-record-label">updated_at</span>
            <span className="ui-record-val">{formatTimestamp(node.updated_at)}</span>

            <span className="ui-record-label">op_seq</span>
            <span className="ui-record-val">
              {latestOpSeq !== null
                ? '#' + latestOpSeq + ' (head #' + state.opSeq + ')'
                : '— (head #' + state.opSeq + ')'}
            </span>
          </div>
        </details>
      </div>

      {pipelines.length > 0 && (
        <div className="ui-handoff-strip">
          <span className="ui-handoff-text">
            {pipelines.length === 1
              ? '1 graph routine linked'
              : pipelines.length + ' graph routines linked'}
          </span>
          <button
            type="button"
            className="ui-handoff-btn"
            onClick={() =>
              onOpenRunner({
                targetNodeId: node.id,
                pipelineNodeId: pipelines[0]!.pipelineNodeId,
                initialTab: 'pipelines',
              })
            }
          >
            Open in Execution Runner
            <${ref(ids.iconComponentBlock)} name="arrowUpRight" size={12} />
          </button>
        </div>
      )}
    </aside>
  );
}`,
    ),
  ],
};
