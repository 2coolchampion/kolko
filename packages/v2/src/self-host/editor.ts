import { ONTOLOGY_IDS } from '../kernel/ontology.ts';
import { block, ref, SELF_HOST_IDS as ids, type SeedModule } from './model.ts';

export const editor: SeedModule = {
  id: ids.codeBlockEditorModule, realizes: ids.editorFeature,
  payload: { filePath: 'src/components/CodeBlockEditor.tsx', language: 'tsx',
    header: "import { useRef, useState } from 'react';" },
  blocks: [
    block(ids.parseReferencePillsBlock, 'parseReferencePills', 'function', String.raw`export function parseReferencePills(template: string) {
  return Array.from(template.matchAll(/\{\{ref:([0-9a-f-]+)\}\}/gi), match => match[1]);
}`),
    block(ids.moduleEditorBlock, 'ModuleEditor', 'component', `export function ModuleEditor({ state, selected, nodes, select, send, pending }:
  ${ref(ids.studioPropsType)} & { selected: ${ref(ids.nodeType)} }) {
  const { id, payload } = selected;
  const raw = payload.rawContent !== undefined;
  const blocks = ${ref(ids.childrenBlock)}(state, id).filter(l => nodes.get(l.target_id)?.kind === 'code_block');
  const [name, setName] = useState('');
  async function move(index: number, direction: number) {
    const target = index + direction;
    const edge = blocks[index];
    const neighbor = blocks[target];
    const beyond = blocks[target + direction];
    const place = (l: ${ref(ids.linkType)}, orderIndex: number) => send({ type: 'MoveNode', nodeId: l.target_id,
      fromParentId: id, toParentId: id, predicate: l.predicate, orderIndex });
    if (!beyond || Math.abs(beyond.order_index - neighbor.order_index) > 1) {
      await place(edge, neighbor.order_index + direction);
      return;
    }
    // Make room when extracted or repeatedly moved blocks have adjacent integer positions.
    const reordered = blocks.slice();
    reordered.splice(index, 1);
    reordered.splice(target, 0, edge);
    for (const [i, l] of reordered.entries()) {
      const order = (i + 1) * 1024;
      if (l.order_index !== order && !await place(l, order)) break;
    }
  }
  return <section className="stack">
    <h2>{payload.filePath} <code className="tag">{payload.language}</code></h2>
    <form key={state.opSeq} onSubmit={e => {
      e.preventDefault();
      const content = new FormData(e.currentTarget).get('content');
      send({ type: 'UpdatePayload', nodeId: id, payload: raw ? { rawContent: content } : { header: content } });
    }}>
      <h3>{raw ? 'File content' : 'Header'}</h3>
      <textarea className="source" name="content" aria-label="Module source" spellCheck={false}
        rows={raw ? 14 : 3} defaultValue={payload.rawContent ?? payload.header ?? ''} />
      <button disabled={!!pending}>{raw ? 'Save File' : 'Save Header'}</button>
    </form>
    {!raw && <>
      <h3>Code blocks · {blocks.length}</h3>
      {blocks.map((edge, i) => {
        const node = nodes.get(edge.target_id)!;
        return <article className="card" key={edge.id}>
          <div className="row">
            <button className="jump" onClick={() => select(node.id)}>{node.title}</button>
            <small>{node.payload.blockKind}</small>
            <button className="end" aria-label={'Move Up ' + node.title} disabled={!!pending || !i} onClick={() => move(i, -1)}>↑</button>
            <button aria-label={'Move Down ' + node.title} disabled={!!pending || i === blocks.length - 1} onClick={() => move(i, 1)}>↓</button>
          </div>
          <code>{node.payload.template?.split('\\n')[0]}</code>
        </article>;
      })}
      <form className="row" onSubmit={e => {
        e.preventDefault();
        send({ type: 'CreateNode', kind: 'code_block', title: name, parentId: id,
          instanceOfId: '${ONTOLOGY_IDS.CodeBlock}', parentPredicate: 'belongs_to_module',
          orderIndex: (blocks.at(-1)?.order_index ?? 0) + 1024,
          payload: { symbolName: name, blockKind: 'const', exported: true, template: 'export const ' + name + ' = null;' } });
      }}>
        <input required placeholder="New symbol" aria-label="New symbol" value={name} onChange={e => setName(e.target.value)} />
        <button disabled={!!pending}>Add Code Block</button>
      </form>
    </>}
  </section>;
}`),
    block(ids.codeBlockEditorBlock, 'CodeBlockEditor', 'component', String.raw`export function CodeBlockEditor(props: ${ref(ids.studioPropsType)} & {
  selected: ${ref(ids.nodeType)}; draft?: string; setDraft: (value?: string) => void;
}) {
  const { state, selected, nodes, select, send, pending, draft, setDraft } = props;
  const { id, kind, payload } = selected;
  const original = payload.template ?? '';
  const saved = original.replace(/\r\n?/g, '\n');
  const text = draft ?? saved;
  const setText = (next: string) => setDraft(next === saved ? undefined : next);
  const focused = useRef(false);
  const [target, setTarget] = useState('');
  const [symbol, setSymbol] = useState('');
  const [range, setRange] = useState([0, 0]);
  const input = useRef<HTMLTextAreaElement>(null);
  if (kind === 'code_module') return <${ref(ids.moduleEditorBlock)} {...props} />;
  if (kind !== 'code_block') return null;
  const refs = [...new Set(${ref(ids.parseReferencePillsBlock)}(text))];
  const diagnostics = state.diagnostics.filter(d => d.nodeId === id);
  const [startOffset, endOffset] = range;
  const snippet = saved.slice(startOffset, endOffset);
  // The textarea counts a CRLF as one character. The kernel slices the original template.
  function originalOffset(offset: number) {
    let index = 0;
    for (let i = 0; i < offset; i++) index += original.startsWith('\r\n', index) ? 2 : 1;
    return index;
  }
  function insert() {
    const area = input.current!;
    const pill = '{{' + 'ref:' + target + '}}';
    const start = focused.current ? area.selectionStart : text.length;
    const end = focused.current ? area.selectionEnd : text.length;
    const offset = start + pill.length;
    setText(text.slice(0, start) + pill + text.slice(end));
    requestAnimationFrame(() => { area.focus(); area.setSelectionRange(offset, offset); });
  }
  return <section className="stack">
    <div className="row">
      <h2>Code block</h2>
      <span className="tag">{payload.blockKind}</span>
      <span className="tag">{payload.exported ? 'exported' : 'local'}</span>
    </div>
    {diagnostics.map((d,i) => <div key={i} className="invalid">
      <strong>{d.code} · {d.filePath} ({d.line},{d.column})</strong> {d.message}
    </div>)}
    <div className="row wrap">
      <h3>Live reference pills</h3>
      {refs.length === 0 && <small>No references</small>}
      {refs.map(ref => {
        const node = nodes.get(ref);
        return <button className="pill" key={ref} title={ref} disabled={!node} onClick={() => select(ref)}>
          ↗ {node?.payload.symbolName ?? node?.title ?? 'Missing'} <small>{ref.slice(-6)}</small>
        </button>;
      })}
    </div>
    <div className="editor">
      <div className="row"><code>Template</code><small className="end">{text === saved ? 'Saved' : 'Unsaved'}</small></div>
      <textarea className="source" ref={input} aria-label="Code template" spellCheck={false} value={text}
        rows={Math.min(22, Math.max(6, text.split('\n').length + 1))}
        readOnly={!!pending} onFocus={() => { focused.current = true; }}
        onSelect={e => setRange([e.currentTarget.selectionStart, e.currentTarget.selectionEnd])}
        onChange={e => setText(e.target.value)} />
    </div>
    <div className="row wrap">
      <select aria-label="Reference target" value={target} onChange={e => setTarget(e.target.value)}>
        <option value="">Choose symbol…</option>
        {state.nodes.filter(n => n.kind === 'code_block').map(n =>
          <option value={n.id} key={n.id}>{n.payload.symbolName} · {n.id.slice(-6)}</option>)}
      </select>
      <button disabled={!!pending || !target} onClick={insert}>Insert Reference Pill</button>
      <button className="primary" disabled={!!pending || text === saved}
        onClick={() => send({ type: 'UpdatePayload', nodeId: id, payload: { template: text } })}>Save Template</button>
    </div>
    <details>
      <summary>Extract Block</summary>
      <p>Select an expression in the saved template to extract it as an exported constant.</p>
      <pre>{text === saved ? snippet || 'No selection' : 'Save your template before extracting.'}</pre>
      <form className="row" onSubmit={e => {
        e.preventDefault();
        const newSymbolName = symbol.trim();
        send({ type: 'ExtractCodeBlock', sourceBlockId: id, newSymbolName,
          startOffset: originalOffset(startOffset), endOffset: originalOffset(endOffset),
          newBlockKind: 'const', exported: true, extractedTemplate: 'export const ' + newSymbolName + ' = ' + snippet + ';' });
      }}>
        <input required placeholder="Extracted symbol" aria-label="Extracted symbol" value={symbol}
          onChange={e => setSymbol(e.target.value)} />
        <button disabled={!!pending || text !== saved || !snippet.trim() || !symbol.trim()}>Extract Block</button>
      </form>
    </details>
  </section>;
}`),
  ],
};
