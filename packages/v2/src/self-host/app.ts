import { block, ref, SELF_HOST_IDS as ids, SELF_HOST_PROJECT_ID, type SeedModule } from './model.ts';

export const app: SeedModule = {
  id: ids.appModule,
  payload: { filePath: 'src/App.tsx', language: 'tsx', header: "import { useEffect, useState } from 'react';" },
  blocks: [
    block(ids.appBlock, 'App', 'component', `export function App() {
  const projectId = '${SELF_HOST_PROJECT_ID}';
  const [state, setState] = useState<${ref(ids.stateType)}>();
  const [selection, setSelection] = useState(location.hash.slice(1) || '${ids.formatHeaderTitleBlock}');
  const [preview, setPreview] = useState<${ref(ids.previewType)}>();
  const [pending, setPending] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [draft, setDraft] = useState<string>();
  const [resetSeq, setResetSeq] = useState(0);
  const dirty = draft !== undefined;
  function canDiscard() {
    return !dirty || window.confirm('Discard unsaved code edits?');
  }
  function navigate(id: string, push = true) {
    if (push && location.hash !== '#' + id) history.pushState(null, '', '#' + id);
    setDraft(undefined);
    setSelection(id);
    document.querySelector('main')?.scrollTo(0, 0);
  }
  function select(id: string, push = true) {
    if (id === selection) return true;
    if (!canDiscard()) return false;
    navigate(id, push);
    return true;
  }
  async function refresh() {
    const next = await ${ref(ids.fetchStateBlock)}();
    setState(next);
    return next.opSeq;
  }
  useEffect(() => { void perform('open', refresh); }, []);
  useEffect(() => {
    function onHashChange() {
      const id = location.hash.slice(1) || '${ids.formatHeaderTitleBlock}';
      if (!select(id, false)) history.replaceState(null, '', '#' + selection);
    }
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [selection, dirty]);

  async function perform(label: string, work: () => Promise<unknown>) {
    if (pending) return false;
    setPending(label);
    setError('');
    setNotice('');
    try {
      await work();
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      return false;
    } finally {
      setPending('');
    }
  }
  async function send(action: ${ref(ids.actionType)}) {
    const reset = action.type === 'RestoreCheckpoint' || action.type === 'UndoOp';
    const discard = reset || action.type === 'RenameSymbol' || action.type === 'CreateNode' || action.type === 'DeleteNode';
    if (pending || (discard && !canDiscard())) return false;
    return perform(action.type, async () => {
      const { result } = await ${ref(ids.dispatchActionBlock)}(action);
      const seq = await refresh();
      if (reset) setResetSeq(seq);
      if (discard || (action.type === 'UpdatePayload' && 'template' in action.payload)) setDraft(undefined);
      if (action.type === 'CreateNode' && result.id) navigate(result.id);
      if (action.type === 'ExtractCodeBlock' && result.newBlockId) navigate(result.newBlockId);
      if (action.type === 'RestoreCheckpoint') setNotice('Checkpoint restored. Rebuild to run the restored source.');
      else setNotice(action.type + ' saved');
    });
  }
  function run(task: 'preview' | 'export' | 'verify' | 'rebuild') {
    if (task === 'rebuild' && !canDiscard()) return;
    perform(task, async () => {
      if (task === 'preview') {
        setPreview(await ${ref(ids.fetchPreviewBlock)}(projectId));
        return;
      }
      const result = await ${ref(ids.runRunnerBlock)}(task, projectId);
      await refresh();
      if (result.ok === false) throw new Error('Check failed at op_seq ' + result.opSeq + '. See Local Runner diagnostics.');
      if (task === 'rebuild') location.reload();
      else setNotice(result.warnings?.join(' · ') || (task === 'verify' ? 'Verified' : 'Exported') + ' at op_seq ' + result.opSeq);
    });
  }

  if (!state) return <main>{error ? <>
    <p role="alert">{error}</p>
    <button disabled={!!pending} onClick={() => perform('open', refresh)}>Retry</button>
  </> : 'Opening workspace…'}</main>;
  const nodes = new Map(state.nodes.map(node => [node.id, node]));
  const selected = nodes.get(selection) ?? nodes.get(projectId);
  const props = { state, nodes, selected, select, send, pending };
  return <>
    <header>
      <svg viewBox="0 0 32 32" width="32" aria-hidden="true">
        <path d="M7 5v22M7 17 24 6M7 17l17 9" stroke="currentColor" strokeWidth="3" />
        {[ [7,5], [7,17], [7,27], [24,6], [24,26] ].map(([x,y]) =>
          <circle key={x + '-' + y} cx={x} cy={y} r="4" fill="currentColor" />)}
      </svg>
      <h1>{${ref(ids.formatHeaderTitleBlock)}()}</h1>
      <span role="status">{pending ? pending + '…' : notice}</span>
      <code>{${ref(ids.formatOpBadgeBlock)}(state.opSeq)}</code>
    </header>
    {error && <div role="alert">{error}<button onClick={() => setError('')}>Dismiss</button></div>}
    <fieldset className="studio" aria-busy={!!pending}>
      <${ref(ids.graphNavigatorBlock)} {...props} />
      <main>
        {selected ? <div key={selected.id + resetSeq} className="stack">
          <${ref(ids.nodeInspectorBlock)} {...props} selected={selected}>
            <${ref(ids.codeBlockEditorBlock)} key={selected.payload.template} {...props} selected={selected}
              draft={draft} setDraft={setDraft} />
          </${ref(ids.nodeInspectorBlock)}>
        </div> : <p>Select a node to inspect it.</p>}
      </main>
      <aside className="stack">
        <${ref(ids.runnerControlBarBlock)} {...props} projectId={projectId} run={run} />
        <${ref(ids.semanticHistoryBarBlock)} {...props} />
      </aside>
    </fieldset>
    {preview && <${ref(ids.previewBlock)} preview={preview} close={() => setPreview(undefined)} />}
  </>;
}`),
  ],
};

export const main: SeedModule = {
  id: ids.mainModule, payload: { filePath: 'src/main.tsx', language: 'tsx',
    header: "import { createRoot } from 'react-dom/client';\nimport './styles.css';" },
  blocks: [
    block(ids.mountAppBlock, 'mountApp', 'function', `export function mountApp() {
  const root = document.getElementById('root');
  if (root) createRoot(root).render(<${ref(ids.appBlock)} />);
}

mountApp();`),
  ],
};
