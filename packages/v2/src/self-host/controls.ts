import { block, ref, SELF_HOST_IDS as ids, type SeedModule } from './model.ts';

export const history: SeedModule = {
  id: ids.semanticHistoryBarModule, realizes: ids.historyFeature,
  payload: { filePath: 'src/components/SemanticHistoryBar.tsx', language: 'tsx', header: "import { useState } from 'react';" },
  blocks: [
    block(ids.semanticHistoryBarBlock, 'SemanticHistoryBar', 'component', `export function SemanticHistoryBar({ state, send, select, nodes }: ${ref(ids.studioPropsType)}) {
  const [name, setName] = useState('');
  const undone = new Set<number>();
  let ceiling = Infinity;
  const entries = state.opLog.map(op => {
    const active = op.op_seq <= ceiling;
    if (active && op.op_type === 'UndoOp' && op.payload.op_seq) undone.add(op.payload.op_seq);
    if (active && op.op_type === 'RestoreCheckpoint') {
      ceiling = state.checkpoints.find(cp => cp.name === op.payload.name)?.op_seq ?? ceiling;
    }
    const reversible = active && !undone.has(op.op_seq) &&
      !['CreateCheckpoint', 'RestoreCheckpoint', 'UndoOp'].includes(op.op_type);
    const target = op.target_id && nodes.get(op.target_id);
    const label = op.payload.name ?? op.payload.newName ?? op.payload.title ?? (target && target.title);
    return <article className="entry row" key={op.op_seq}>
      <code>{op.op_seq}</code>
      <div>
        <strong>{op.op_type}</strong>
        {target ? <button className="jump" onClick={() => select(target.id)}>{label}</button> : <small>{label}</small>}
      </div>
      {reversible && <button className="end" onClick={() => send({ type: 'UndoOp', op_seq: op.op_seq })}>Undo</button>}
    </article>;
  });
  return <>
    <section className="stack">
      <h2>Named Checkpoints</h2>
      <form className="row" onSubmit={async e => {
        e.preventDefault();
        if (await send({ type: 'CreateCheckpoint', name })) setName('');
      }}>
        <input required value={name} onChange={e => setName(e.target.value)}
          aria-label="Checkpoint name" placeholder="Name" />
        <button>Save Checkpoint</button>
      </form>
      {state.checkpoints.map(cp => <div key={cp.id} className="row checkpoint">
        <div title={cp.description}><strong>{cp.name}</strong><small>op_seq {cp.op_seq}</small></div>
        <button className="end" onClick={() => send({ type: 'RestoreCheckpoint', name: cp.name })}>Restore</button>
      </div>)}
    </section>
    <section>
      <h2 className="row">Semantic Op-Log <small className="end">op_seq {state.opSeq}</small></h2>
      {entries}
    </section>
  </>;
}`),
  ],
};

export const runner: SeedModule = {
  id: ids.runnerControlBarModule, realizes: ids.runnerFeature,
  payload: { filePath: 'src/components/RunnerControlBar.tsx', language: 'tsx',
    header: "import { useEffect, useRef, useState } from 'react';" },
  blocks: [
    block(ids.runnerControlBarBlock, 'RunnerControlBar', 'component', `export function RunnerControlBar({ state, select, projectId, run }: ${ref(ids.studioPropsType)} & {
  projectId: string; run: (task: 'preview' | 'export' | 'verify' | 'rebuild') => void;
}) {
  const { runner, diagnostics } = state;
  const verification = state.nodes.filter(n => n.kind === 'event' && n.payload.eventType === 'verification' &&
    n.payload.targetId === projectId).sort((a,b) => (b.payload.opSeq ?? 0) - (a.payload.opSeq ?? 0))[0];
  const valid = verification?.payload.status === 'valid';
  return <section className="stack">
    <div className="row">
      <h2>Local Runner</h2>
      <span className="end">{runner.online ? '● Online' : 'Offline'}</span>
    </div>
    <div className="row wrap">
      {runner.capabilities.map(c => <code key={c} className="tag">{c}</code>)}
    </div>
    {verification && <button className={valid ? 'valid' : 'invalid'} onClick={() => select(verification.id)}>
      tsc · {valid ? 'Valid' : 'Invalid'} · op_seq {verification.payload.opSeq}
    </button>}
    {diagnostics.map((d,i) => <button key={i} className="invalid" onClick={() => d.nodeId && select(d.nodeId)}>
      {d.code} · {d.symbolName ?? d.filePath} {d.message}
    </button>)}
    <div className="actions">
      <button onClick={() => run('preview')}>Preview Export</button>
      <button onClick={() => run('export')}>Export to Disk</button>
      <button onClick={() => run('verify')}>Verify (tsc)</button>
      <button className="primary" onClick={() => run('rebuild')}>Build &amp; Reload Self (v2)</button>
    </div>
  </section>;
}`),
    block(ids.previewBlock, 'ExportPreview', 'component', `export function ExportPreview({ preview, close }: { preview: ${ref(ids.previewType)}; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [path, setPath] = useState('src/App.tsx');
  useEffect(() => { dialog.current?.showModal(); }, []);
  const files: Record<string, string> = { ...preview.files, '.kolko-sourcemap.json': JSON.stringify(preview.sourceMap, null, 2) };
  return <dialog ref={dialog} onClose={close} aria-label="Export preview">
    <div className="row">
      <h2>Preview Export · op_seq {preview.opSeq}</h2>
      <button className="end" onClick={close}>Close</button>
    </div>
    {preview.warnings.map(w => <p key={w} className="invalid">{w}</p>)}
    <div className="preview">
      <section>{Object.keys(files).map(file =>
        <button key={file} className="nav-item" aria-current={path === file} onClick={() => setPath(file)}>{file}</button>)}
      </section>
      <pre className="source" key={path}>{files[path]}</pre>
    </div>
  </dialog>;
}`),
  ],
};
