import { block, ref, SELF_HOST_IDS as ids, type SeedModule } from './model.ts';

export const navigation: SeedModule = {
  id: ids.graphNavigatorModule, realizes: ids.navigationFeature,
  payload: { filePath: 'src/components/GraphNavigator.tsx', language: 'tsx', header: "import { useState } from 'react';" },
  blocks: [
    block(ids.computeNavProjectionBlock, 'computeNavProjection', 'function', `export function computeNavProjection(nodes: ${ref(ids.nodeType)}[]) {
  return {
    roots: nodes.filter(n => n.kind !== 'link' && n.kind !== 'event' && n.payload.isIndex === true)
      .sort((a,b) => a.id.localeCompare(b.id)),
    orphans: nodes.filter(n => n.kind !== 'link' && n.kind !== 'event' && !n.payload.isIndex &&
      (n.contains_parent_count ?? 0) === 0),
    modules: nodes.filter(n => n.kind === 'code_module').sort((a,b) => a.title.localeCompare(b.title)),
  };
}`),
    block(ids.graphNavigatorBlock, 'GraphNavigator', 'component', `export function GraphNavigator({ state, selected, select, send, nodes, pending }: ${ref(ids.studioPropsType)}) {
  const [query, setQuery] = useState('');
  const [path, setPath] = useState<string[]>([]);
  const [title, setTitle] = useState('');
  const { roots, orphans, modules } = ${ref(ids.computeNavProjectionBlock)}(state.nodes);
  const current = path.at(-1);
  const term = query.trim().toLowerCase();
  const orphanLabel = 'Orphans (' + orphans.length + ')';
  const results = term ? state.nodes.filter(n => {
    if (n.kind === 'link') return n.id.toLowerCase() === term || n.title.toLowerCase() === term;
    return [n.title, n.id, n.payload.text, n.payload.template, n.payload.rawContent, n.payload.header]
      .some(field => typeof field === 'string' && field.toLowerCase().includes(term));
  }) : [];
  function row(n: ${ref(ids.nodeType)}) {
    const children = ${ref(ids.childrenBlock)}(state, n.id);
    function open() {
      if (!select(n.id)) return;
      if (children.length) {
        if (term) setPath([n.id]);
        else if (current !== n.id) setPath([...path, n.id]);
        setQuery('');
      }
    }
    return <button className="nav-item" key={n.id} aria-current={selected?.id === n.id}
      onClick={open} title={n.title + ' · ' + n.id}>
      <span>{n.kind === 'code_block' ? 'ƒ' : n.kind === 'code_module' ? '⟨⟩' : '◇'}</span>
      <span>{n.title}</span>{!!children.length && <small>›</small>}
    </button>;
  }
  const children = current === 'orphans' ? orphans : current ?
    ${ref(ids.childrenBlock)}(state, current).map(l => nodes.get(l.target_id)!) : roots;
  return <nav className="stack" aria-label="Graph navigator">
    <h2>Graph navigator</h2>
    <input type="search" aria-label="Search nodes" placeholder="Search title, UUID or code" value={query}
      onChange={e => setQuery(e.target.value)} />
    <details>
      <summary>+ New Node</summary>
      <form className="row" onSubmit={async e => {
        e.preventDefault();
        if (await send({ type: 'CreateNode', title })) {
          setTitle('');
          setQuery('');
          setPath(['orphans']);
        }
      }}>
        <input placeholder="Node title" aria-label="Node title" value={title} onChange={e => setTitle(e.target.value)} required />
        <button disabled={!!pending}>Create</button>
      </form>
    </details>
    {term ? <section><h3>Search results · {results.length}</h3>{results.map(row)}</section> : <>
      <section>
        <h3>{current === 'orphans' ? orphanLabel : 'Roots / Indexes'}</h3>
        {current && <button className="back" onClick={() => setPath(path.slice(0, -1))}>
          ‹ {current === 'orphans' ? 'Back to Roots' : nodes.get(current)?.title ?? 'Back'}
        </button>}
        {children.map(row)}
        {!current && <button className="nav-item" aria-label={orphanLabel} onClick={() => setPath(['orphans'])}>
          <span>◌</span>{orphanLabel}<small>›</small>
        </button>}
        {!children.length && current && <p>No children</p>}
      </section>
      <section>
        <h3>Code Modules <small>{modules.length}</small></h3>
        {modules.map(n => <button key={n.id} className="nav-item" title={n.title}
          aria-current={selected?.id === n.id || state.links.some(l => l.source_id === n.id &&
            l.target_id === selected?.id && ['contains', 'belongs_to_module'].includes(l.predicate))}
          onClick={() => select(n.id)}>
          <code>{n.payload.language}</code><span>{n.payload.filePath?.split('/').pop()}</span>
        </button>)}
      </section>
    </>}
  </nav>;
}`),
  ],
};

export const inspector: SeedModule = {
  id: ids.nodeInspectorModule,
  payload: { filePath: 'src/components/NodeInspector.tsx', language: 'tsx',
    header: "import { useState, type ReactNode } from 'react';" },
  blocks: [
    block(ids.predicatesBlock, 'predicates', 'const', `export const predicates = ['relates_to', 'contains', 'belongs_to_module',
  'realizes', 'depends_on', 'verified_by', 'references', 'subtype_of', 'instance_of', 'asserts'];`),
    block(ids.linkPanelBlock, 'LinkPanel', 'component', `export function LinkPanel({ state, nodes, select, send, pending, link, incoming }:
  ${ref(ids.studioPropsType)} & { link: ${ref(ids.linkType)}; incoming: boolean }) {
  const [editing, setEditing] = useState(false);
  const [slot, setSlot] = useState('');
  const [value, setValue] = useState('');
  const [predicate, setPredicate] = useState(link.predicate);
  const other = incoming ? link.source_id : link.target_id;
  const meta = state.links.filter(l => l.target_id === link.id);
  return <article className="link stack">
    <div className="row wrap">
      <span className="tag">{link.predicate}</span>{incoming ? '←' : '→'}
      <button className="jump" onClick={() => select(other)}>{nodes.get(other)?.title}</button>
    </div>
    <button className="uuid" onClick={() => select(link.id)}>{link.id}</button>
    {Object.entries(link.slots).map(([name, data]) =>
      <button className="jump" key={name} onClick={() => { setSlot(name); setValue(JSON.stringify(data)); setEditing(true); }}>
        {name} = {JSON.stringify(data)}
      </button>)}
    {meta.map(l => <div key={l.id}>
      <small>Meta-link </small>
      <button className="jump" onClick={() => select(l.source_id)}>{nodes.get(l.source_id)?.title}</button>
      <button className="tag" title={l.id} onClick={() => select(l.id)}>{l.predicate}</button>
    </div>)}
    <details open={editing} onToggle={e => setEditing(e.currentTarget.open)}>
      <summary>Edit link</summary>
      <div className="row wrap">
        <select aria-label="New predicate" value={predicate} onChange={e => setPredicate(e.target.value)}>
          {Array.from(new Set([link.predicate, ...${ref(ids.predicatesBlock)}])).map(p => <option key={p}>{p}</option>)}
        </select>
        <button disabled={!!pending || predicate === link.predicate}
          onClick={() => send({ type: 'NarrowLink', linkId: link.id, predicate })}>Narrow Link</button>
        <button disabled={!!pending} className="danger" onClick={() => send({ type: 'DeleteLink', linkId: link.id })}>Delete Link</button>
      </div>
      <form className="row wrap" onSubmit={async e => {
        e.preventDefault();
        let data: unknown = value;
        try { data = JSON.parse(value); } catch { /* Plain text is a valid slot value. */ }
        if (await send({ type: 'UpdateLinkSlots', linkId: link.id, slots: { [slot]: data } })) {
          setSlot('');
          setValue('');
        }
      }}>
        <input required placeholder="Role" aria-label="Slot name" value={slot} onChange={e => setSlot(e.target.value)} />
        <input required placeholder="Text, UUID or JSON" aria-label="Slot value" value={value} onChange={e => setValue(e.target.value)} />
        <button disabled={!!pending}>Add/Edit Slot</button>
      </form>
    </details>
  </article>;
}`),
    block(ids.nodeInspectorBlock, 'NodeInspector', 'component', `export function NodeInspector(props: ${ref(ids.studioPropsType)} & { selected: ${ref(ids.nodeType)}; children: ReactNode }) {
  const { state, selected: node, select, send, nodes, pending, children } = props;
  const { id, kind, payload, title } = node;
  const outgoing = state.links.filter(l => l.source_id === id);
  const incoming = state.links.filter(l => l.target_id === id);
  const types = outgoing.filter(l => ['instance_of', 'subtype_of'].includes(l.predicate));
  const owner = incoming.find(l => ['contains', 'belongs_to_module'].includes(l.predicate) &&
    nodes.get(l.source_id)?.kind === 'code_module');
  const [predicate, setPredicate] = useState('relates_to');
  const [targetId, setTarget] = useState('');
  const groups = [
    ['Things', ['thing']], ['Code Modules', ['code_module']], ['Code Blocks', ['code_block']],
    ['Links & Events', ['link', 'event']],
  ] satisfies [string, string[]][];
  const edge = kind === 'link' && state.links.find(l => l.id === id);
  function list(links: ${ref(ids.linkType)}[], incoming: boolean) {
    return links.map(link => <${ref(ids.linkPanelBlock)} key={link.id + link.predicate} {...props} link={link} incoming={incoming} />);
  }
  return <>
    <section className="stack">
      <div className="row wrap">
        <h3>Node inspector</h3>
        <span className="tag">{kind}</span>
        {types.map(l => <button key={l.id} className="tag" onClick={() => select(l.target_id)}>
          {l.predicate} · {nodes.get(l.target_id)?.title}
        </button>)}
        {kind !== 'link' && kind !== 'event' && <label className="end"><input disabled={!!pending} type="checkbox" checked={!!payload.isIndex}
          onChange={e => send({ type: 'UpdatePayload', nodeId: id, payload: { isIndex: e.target.checked } })} />Index</label>}
      </div>
      {owner && <button className="jump" onClick={() => select(owner.source_id)}>‹ {nodes.get(owner.source_id)?.title}</button>}
      {kind === 'link' ? <>
        <h2>{title}</h2>
        <small>Use Narrow Link in the link editor to change the predicate.</small>
        {edge && <${ref(ids.linkPanelBlock)} {...props} link={edge} incoming={false} />}
      </> : <form key={state.opSeq} className="row" onSubmit={e => {
        e.preventDefault();
        send({ type: 'RenameSymbol', nodeId: id, newName: String(new FormData(e.currentTarget).get('name')) });
      }}>
        <input className="title" required name="name" aria-label={kind === 'code_block' ? 'Symbol name' : 'Title'}
          defaultValue={payload.symbolName ?? title} />
        <button disabled={!!pending}>RenameSymbol</button>
      </form>}
      <code className="uuid">UUID {id}</code>
      {kind === 'code_block' && <small>Lossless rename updates every UUID reference on export. Save template edits first.</small>}
    </section>
    {children}
    <details open={kind === 'thing'}>
      <summary>Node text</summary>
      <form key={state.opSeq} onSubmit={e => {
        e.preventDefault();
        send({ type: 'UpdatePayload', nodeId: id, payload: { text: new FormData(e.currentTarget).get('text') } });
      }}>
        <textarea name="text" aria-label="Node text" rows={4} defaultValue={payload.text} />
        <button disabled={!!pending}>Save Text</button>
      </form>
    </details>
    <section className="stack">
      <h2>Reified Extensible Links</h2>
      <form className="row wrap" onSubmit={async e => {
        e.preventDefault();
        if (await send({ type: 'CreateLink', sourceId: id, targetId, predicate })) setTarget('');
      }}>
        <select aria-label="Predicate" value={predicate} onChange={e => setPredicate(e.target.value)}>
          {${ref(ids.predicatesBlock)}.map(p => <option key={p}>{p}</option>)}
        </select>
        <select required aria-label="Link target" value={targetId} onChange={e => setTarget(e.target.value)}>
          <option value="">Choose target…</option>
          {groups.map(([label, kinds]) => <optgroup key={label} label={label}>
            {state.nodes.filter(n => n.id !== id && kinds.includes(n.kind)).map(n =>
              <option key={n.id} value={n.id}>{n.title} · {n.id}</option>)}
          </optgroup>)}
        </select>
        <button disabled={!!pending}>Create Link</button>
      </form>
      <h3>Outgoing · {outgoing.length}</h3>
      {list(outgoing, false)}
      <h3>Incoming · {incoming.length}</h3>
      {list(incoming, true)}
    </section>
    <button disabled={!!pending} className="danger" onClick={() => {
      if (confirm('Delete ' + title + ' and its links?')) send({ type: 'DeleteNode', nodeId: id });
    }}>Delete Node</button>
  </>;
}`),
  ],
};
