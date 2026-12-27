import type { GraphEntity } from '@kolko/core';
import { formatForDisplay, useHotkeyRegistrations } from '@tanstack/react-hotkeys';
import { lazy, Suspense, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { createEdge, getChildren, listEntities, patchEntity } from '../api';
import { discovery } from '../entities';
import { browseRows, type BrowseItem } from './browse';
import { getTheme, setTheme, subscribeTheme, themes } from '../theme';
import { Icon } from '../Icon';
import { CardClose } from '../canvas/CardClose';
import type { CradleControls } from '../canvas/CradleCard';
import { AlongsideButton } from '../canvas/Alongside';
import { PaletteTabs } from './PaletteTabs';
import { PaletteSearchInput } from './PaletteSearchInput';
import './palette.css';

// Animate only the visible endpoint. The other one remains measurable for the return trip.
function moveSearch(dialog: HTMLDialogElement, opening: boolean) {
  const pill = dialog.querySelector<HTMLElement>('.palette-search');
  const launcher = document.querySelector<HTMLElement>('.palette-entry .palette-trigger');
  if (!pill || !launcher || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const [from, to] = opening ? [launcher, pill] : [pill, launcher];
  const start = from.getBoundingClientRect();
  to.getAnimations().forEach(animation => animation.cancel());
  const end = to.getBoundingClientRect();
  if (!start.width || !end.width) return;
  const x = start.left + start.width / 2 - end.left - end.width / 2;
  const y = start.top + start.height / 2 - end.top - end.height / 2;
  to.animate([
    { transform: `translate(${x}px, ${y}px) scale(${start.width / end.width}, ${start.height / end.height})` },
    { transform: 'none' },
  ], { duration: 230, easing: 'cubic-bezier(.2,.8,.2,1)' });
}

export type Mode = 'Search' | 'Actions' | 'Link child' | 'Open an Entity side by side' | 'Keyboard Shortcuts';

function Modal({ close, children }: { close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialog.showModal();
    moveSearch(dialog, true);
    dialog.querySelector<HTMLElement>('[data-initial]')?.focus();
    return () => {
      if (!dialog.open) return;
      moveSearch(dialog, false);
      dialog.close();
      if (document.activeElement === document.body)
        (previous?.isConnected ? previous : document.querySelector<HTMLElement>('.palette-trigger'))?.focus();
    };
  }, []);
  return <dialog className="workspace-dialog squircle-xl" aria-label="Command palette" ref={ref}
    onCancel={event => { event.preventDefault(); close(); }}
    onKeyDown={event => {
      if (event.key !== 'Tab' || event.nativeEvent.isComposing) return;
      const controls = [...event.currentTarget.querySelectorAll<HTMLElement>(
        'button,input,select,textarea,summary,a[href],[tabindex="0"]',
      )].filter(el => el.tabIndex >= 0 && !el.matches(':disabled') && el.getClientRects().length);
      const first = controls[0], last = controls.at(-1);
      if (event.shiftKey ? event.target === first : event.target === last) {
        event.preventDefault();
        (event.shiftKey ? last : first)?.focus();
      }
    }}
    onClick={event => {
      if (event.target !== event.currentTarget) return;
      const r = event.currentTarget.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) close();
    }}>
    {children}
  </dialog>;
}

const HotkeysPanel = import.meta.env.DEV
  ? lazy(async () => ({ default: (await import('@tanstack/react-hotkeys-devtools')).HotkeysDevtoolsPanel }))
  : null;

function Shortcuts() {
  const registrations = useHotkeyRegistrations();
  const keys = new Map<string, { name?: string; description?: string }>();
  for (const reg of registrations) {
    if (reg.options.meta) keys.set(formatForDisplay(reg.hotkey), reg.options.meta);
  }
  return <div className="palette-content">
    {[...keys].map(([key, meta]) => meta.name && <div className="shortcut" key={key}>
      <div>{meta.name}<small>{meta.description}</small></div><kbd>{key}</kbd>
    </div>)}
    {HotkeysPanel && <details>
      <summary>Hotkeys devtools</summary>
      <Suspense fallback={null}><HotkeysPanel /></Suspense>
    </details>}
  </div>;
}

type Props = {
  v2: CradleControls;
  mode: Mode;
  switchMode: (mode: Mode) => void;
  items: GraphEntity[];
  active?: GraphEntity;
  split: boolean;
  select: (id?: string) => void;
  choose: (id: string, how: 'peek' | 'promote' | 'alongside') => void;
  create: () => void;
  attach: () => void;
  refresh: () => void;
  close: () => void;
};

export function CommandPalette({ mode, switchMode, items, active, split, select, choose, create, attach, refresh, close, v2 }: Props) {
  const [query, change] = useState('');
  const [path, setPath] = useState<BrowseItem[]>([]);
  const [results, setResults] = useState<GraphEntity[]>();
  const [index, highlight] = useState(0);
  const [error, setError] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const theme = useSyncExternalStore(subscribeTheme, getTheme, getTheme);
  const search = mode === 'Search';
  const actions = mode === 'Actions';
  const help = mode === 'Keyboard Shortcuts';
  const second = mode === 'Open an Entity side by side';
  const term = query.trim();
  const parent = path.at(-1);
  const groups = useMemo(() => discovery(items), [items]);
  const local = search && !term ? browseRows(groups, parent) : undefined;
  const remote = !actions && !help && !local && (!!term || !!parent);
  const parentId = parent?.id;
  function reset(value = '') {
    change(value);
    highlight(0);
    setError('');
    input.current?.focus();
  }
  function go(next: Mode) {
    reset();
    setPath([]);
    switchMode(next);
  }
  function browse(trail: BrowseItem[]) {
    reset();
    setPath(trail);
  }

  useLayoutEffect(() => {
    if (!remote) return;
    let current = true;
    setResults(undefined);
    const request = term ? listEntities({ q: term }) : getChildren(parentId!).then(links => links.map(link => link.entity));
    request.then(rows => { if (current) setResults(rows); })
      .catch(error => { if (current) setError(error.message); });
    return () => { current = false; };
  }, [term, parentId, remote]);

  function finish(operation: Promise<unknown>) {
    operation.then(() => { refresh(); close(); }).catch(error => setError(error.message));
  }
  const starting = v2.status === 'starting';
  const stopping = v2.pending === 'stop';
  const running = v2.status === 'running';
  const commands = [
    { label: 'New Entity', run: () => { close(); create(); } },
    ...active ? [
      { label: 'Attach File to Current Entity', run: () => { close(); attach(); } },
      { label: 'Link Existing Entity as Child', run: () => go('Link child') },
      { label: 'Toggle Root Node', run: () => finish(patchEntity(active.id, { is_root: !active.is_root })) },
    ] : [],
    ...split ? [{ label: 'Open an Entity side by side', run: () => go('Open an Entity side by side') }] : [],
    {
      label: stopping ? 'Stopping Kolko v2...' : starting ? 'Starting Kolko v2...'
        : running ? 'Open Kolko v2' : 'Launch Kolko v2',
      disabled: starting || stopping,
      run: () => {
        if (starting || stopping) return;
        close();
        if (running && v2.url) window.open(v2.url, '_blank', 'noopener');
        else v2.launch();
      },
    },
    ...running && !stopping ? [{ label: 'Stop Kolko v2', run: () => { close(); v2.stop(); } }] : [],
    ...themes.map(choice => ({
      label: 'Theme: ' + choice[0].toUpperCase() + choice.slice(1), checked: theme === choice,
      run: () => { setTheme(choice); close(); },
    })),
    { label: 'Keyboard Shortcuts', run: () => go('Keyboard Shortcuts') },
  ].filter(command => command.label.toLowerCase().includes(term.toLowerCase()));

  const top = search && !term && !parent;
  const fetching = remote && !results;
  const rows = actions || help ? [] : local ?? (remote ? results ?? [] : items);
  const options = second || mode === 'Link child' ? rows.filter(item => item.id !== active?.id) : rows;
  const count = actions ? commands.length : options.length;
  const current = Math.min(index, Math.max(count - 1, 0));
  const selected = options[current];
  const rowId = (i: number) => 'command-option-' + i;
  useLayoutEffect(() => {
    (help ? back : input).current?.focus({ preventScroll: true });
  }, [mode]);
  useLayoutEffect(() => {
    select(search ? selected?.id : undefined);
    document.getElementById(rowId(current))?.scrollIntoView({ block: 'nearest' });
  }, [current, selected, mode, select]);

  function run(i: number, how: 'promote' | 'peek' | 'alongside' = 'promote') {
    if (actions) return commands[i]?.run();
    const item = options[i];
    if (!item) return;
    if (item.id === undefined) return browse([...path, item]);
    if (mode === 'Link child' && active) return finish(createEdge(active.id, item.id));
    close();
    choose(item.id, second ? 'alongside' : how);
  }

  return <Modal close={close}>
    {!help && <PaletteSearchInput ref={input} data-initial="" className="palette-input" role="combobox"
      aria-label={actions ? 'Filter actions' : search ? 'Search canvas' : mode}
      aria-autocomplete="list" aria-expanded={!!count} aria-controls="command-options"
      aria-activedescendant={count ? rowId(current) : undefined}
      autoComplete="off" spellCheck={false} value={query} onChange={event => reset(event.target.value)}
      placeholder={actions ? 'Find an action' : 'Search entities'}
      closeControl={<CardClose panel title="palette" close={close} />}
      onKeyDown={event => {
        if (event.nativeEvent.isComposing) return;
        const key = event.key;
        if (count && (key === 'ArrowDown' || key === 'ArrowUp')) {
          highlight((current + (key === 'ArrowDown' ? 1 : -1) + count) % count);
        } else if (key === 'Enter') run(current, search && event.shiftKey ? 'peek' : 'promote');
        else if (search && !query && key === 'ArrowRight' && selected) browse([...path, selected]);
        else if (search && !query && parent && (key === 'ArrowLeft' || key === 'Backspace')) browse(path.slice(0, -1));
        else return;
        event.preventDefault();
      }} />}
    <div className="palette-head">
      {search || actions ? <PaletteTabs label="Palette mode" options={['Search', 'Actions'] as const}
        selected={mode} onChange={go} /> : <>
        <button ref={back} aria-label="Back to Actions" onClick={() => go('Actions')}><Icon name="back" /></button>
        <strong>{mode}</strong>
      </>}
    </div>
    <div className="palette-body">
      {help ? <Shortcuts /> : <div className="palette-content">
        {parent && !term && <nav aria-label="Breadcrumbs">
          <button onClick={() => browse([])}>All</button>
          {path.map((item, i) => <span key={i}> / <button onClick={() => browse(path.slice(0, i + 1))}>{item.title}</button></span>)}
        </nav>}
        {error && <p role="alert">{error}</p>}
        <div role="listbox" id="command-options" aria-label={mode}>
          {top && <h3>Recent</h3>}
          {Array.from({ length: count }, (_, i) => {
            const item = options[i];
            const action = commands[i];
            const group = search && item.id === undefined;
            const label = actions ? action.label : group ? `Orphans (${groups.orphans.length})` : item.title;
            const checked = actions && 'checked' in action ? action.checked : undefined;
            return <div key={i}>
              {top && i === groups.recent.length && <h3>Root Nodes</h3>}
              <div role="option" id={rowId(i)} aria-selected={current === i} aria-label={label}
                aria-disabled={actions && 'disabled' in action ? action.disabled : undefined} aria-checked={checked}
                onPointerMove={event => { if (event.pointerType === 'mouse') highlight(i); }}
                onClick={() => run(i)}
                onContextMenu={e => { if (search && !group) { e.preventDefault(); run(i, 'peek'); } }}>
                <div className="option-text"><span>{label}</span></div>
                {checked && <Icon name="check" size={16} />}
                {search && !group && <>
                  <button tabIndex={-1} aria-label={'Peek ' + item.title}
                    onClick={e => { e.stopPropagation(); run(i, 'peek'); }}>Peek</button>
                  {split && item.id !== active?.id && <AlongsideButton tabIndex={-1} open={() => run(i, 'alongside')} />}
                </>}
                {search && <button tabIndex={-1} aria-label={group ? 'Browse Orphans' : 'Browse children of ' + label} onClick={e => {
                  e.stopPropagation();
                  browse(term ? [item] : [...path, item]);
                }}><Icon name="forward" size={16} /></button>}
              </div>
            </div>;
          })}
        </div>
        {top && count === groups.recent.length && <h3>Root Nodes</h3>}
        {!count && !fetching && !error && <div className="palette-empty" role="status">
          {parent && !term ? 'No children' : 'No matches'}
        </div>}
      </div>}
    </div>
  </Modal>;
}
