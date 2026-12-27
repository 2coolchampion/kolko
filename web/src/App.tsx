import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { useHotkey, useHotkeys } from '@tanstack/react-hotkeys';
import type { GraphEntity, GraphEntityDetail } from '@kolko/core';
import { createEntity, getEntity, listEntities, patchEntity } from './api';
import { canOpenAlongside } from './canvas/Alongside';
import CanvasWorkspace from './canvas/CanvasWorkspace';
import { CradleCard, useCradle } from './canvas/CradleCard';
import { PeekStack, usePeeks } from './canvas/PeekStack';
import { discovery } from './entities';
import { dismissShortcuts, initialState, navigate } from './canvas/navigation';
import { CommandPalette, type Mode } from './commands/CommandPalette';
import { EntityCard } from './entity/EntityCard';
import { Icon } from './Icon';

export default function App() {
  const [state, dispatch] = useReducer(navigate, initialState);
  const { activeId, focusIds } = state;
  const [items, setItems] = useState<GraphEntity[]>([]);
  const [details, setDetails] = useState(new Map<string, GraphEntityDetail>());
  const [version, refresh] = useReducer(n => n + 1, 0);
  const [error, setError] = useState('');
  const [palette, show] = useState<Mode>();
  const [selected, select] = useState<string>();
  const file = useRef<HTMLInputElement>(null);
  const peeks = usePeeks();
  const v2 = useCradle();
  const [showLaunch, setShowLaunch] = useState(false);
  const previous = useRef(initialState);

  useEffect(() => {
    let current = true;
    async function load() {
      if (activeId && previous.current !== state) {
        previous.current = state;
        await patchEntity(activeId, { opened: true });
      }
      const ids = new Set([...focusIds, ...peeks.path]);
      const [all, visible] = await Promise.all([listEntities(), Promise.all([...ids].map(getEntity))]);
      if (!current) return;
      setItems(all);
      setDetails(new Map(visible.map(item => [item.id, item])));
      setError('');
    }
    load().catch(error => { if (current) setError(error.message); });
    return () => { current = false; };
  }, [state, version, peeks.path]);

  const open = (id: string) => dispatch({ type: 'promote', id });
  const alongside = (id: string) => dispatch({ type: 'alongside', id });
  const allows = (id: string) => canOpenAlongside(focusIds, id);
  async function create() {
    try { open((await createEntity({ title: 'Untitled' })).id); }
    catch (error) { setError(error instanceof Error ? error.message : String(error)); }
  }

  const global = { ignoreInputs: true, requireReset: true };
  useHotkey('Mod+/', () => show('Search'), {
    ...global, meta: { name: 'Search', description: 'Browse roots or search all entities' },
  });
  useHotkey('Mod+K', () => show('Actions'), {
    ...global, meta: { name: 'Actions', description: 'Run a command' },
  });
  useHotkeys(dismissShortcuts(!!palette, peeks.path.length, activeId,
    () => dispatch({ type: 'close', id: activeId! }),
    () => peeks.move('escape'), () => peeks.move({ depth: 0 })));

  function entityRow(item: GraphEntity) {
    return <div key={item.id} className="entity-row">
      <button onClick={() => open(item.id)}
        onContextMenu={e => { e.preventDefault(); peeks.open(item.id, e.currentTarget); }}>{item.title}</button>
      <button aria-label={'Peek ' + item.title} onClick={e => peeks.open(item.id, e.currentTarget)}>Peek</button>
    </div>;
  }

  const { recent, roots, orphans } = useMemo(() => discovery(items), [items]);
  const active = activeId ? details.get(activeId) : undefined;
  const launchNotice = v2.status === 'starting' ? 'Starting Kolko v2...' :
    v2.status === 'running' && v2.url && v2.pending !== 'stop' &&
      <>Kolko v2 running · <a href={v2.url} target="_blank" rel="noopener">Open Kolko v2</a></>;
  return <main className="canvas-shell" onKeyDown={event => {
    const field = event.target;
    if (!palette && event.key === 'Escape' && !event.nativeEvent.isComposing && field instanceof HTMLElement &&
        (field.matches('input, textarea, select') || field.isContentEditable)) {
      event.stopPropagation();
      field.blur();
    }
  }}>
    <div className="palette-entry">
      <button className="palette-trigger" onClick={() => show('Search')}>
        <Icon name="search" /><span>Search or run command...</span>
      </button>
    </div>
    <div className="canvas-alerts">
      {error && <div role="alert" className="canvas-error">{error}<button onClick={refresh}>Retry</button></div>}
      {activeId && v2.error && <div role="alert" className="canvas-error">
        {v2.error}<button onClick={v2.clearError}>Dismiss</button>
      </div>}
      {activeId && showLaunch && !v2.error && launchNotice && <div role="status" className="canvas-status">
        {launchNotice}<button onClick={() => setShowLaunch(false)}>Dismiss</button>
      </div>}
    </div>
    {!activeId ? <div className="canvas-stage">
      <div className="discovery">
        <button className="primary" onClick={create}><Icon name="plus" />New Entity</button>
        <section aria-label="Recently Worked On">
          <h2>Recently Worked On</h2>
          {recent.length ? recent.map(entityRow) : <small>No recent work yet.</small>}
        </section>
        <section aria-label="Root Nodes">
          <h2>Root Nodes</h2>
          {roots.length ? roots.map(entityRow) : <small>Mark an entity as a root index to show it here.</small>}
          {orphans.length > 0 && <details>
            <summary>Orphans <small>{orphans.length}</small></summary>
            {orphans.map(entityRow)}
          </details>}
        </section>
        <CradleCard {...v2} />
      </div>
    </div> : <CanvasWorkspace items={items} details={details} state={state} dispatch={dispatch}
      peek={peeks.open} selected={palette ? selected : undefined}>
      {item => <EntityCard item={item} open={open} peek={peeks.open} edit={{
        items, refresh, file: item.id === activeId ? file : undefined,
        deleted: () => {
          dispatch({ type: 'close', id: item.id });
          peeks.move({ allowed: id => id !== item.id });
        },
      }} />}
    </CanvasWorkspace>}
    <PeekStack peeks={peeks} items={peeks.path.flatMap(id => details.get(id) ?? [])}
      promote={open} alongside={allows} openAlongside={alongside}>
      {item => <EntityCard item={item} open={open} peek={peeks.open} />}
    </PeekStack>
    {palette && <CommandPalette mode={palette} switchMode={show} close={() => show(undefined)}
      items={items} active={active} split={focusIds.length === 1} select={select}
      create={create} attach={() => file.current?.click()} refresh={refresh}
      v2={{ ...v2, launch: () => { setShowLaunch(!!activeId); v2.launch(); } }}
      choose={(id, how) => {
        if (how === 'peek') peeks.open(id);
        else if (how === 'alongside') alongside(id);
        else open(id);
      }} />}
  </main>;
}
