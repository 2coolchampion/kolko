import { useEffect, useState } from 'react';
import { getV2Status, launchV2, stopV2, type V2CradleStatus } from '../api';

export type CradleControls = Pick<V2CradleStatus, 'status' | 'url' | 'error'> & {
  busy?: boolean;
  launch: () => void;
  stop: () => void;
};

export function useCradle(): CradleControls {
  const [v2, setV2] = useState<V2CradleStatus>();
  const [pending, setPending] = useState<'launch' | 'stop'>();
  const [error, setError] = useState<string>();
  const status = v2?.status;
  useEffect(() => {
    if (pending) return;
    let current = true;
    function read() {
      getV2Status().then(result => {
        if (current) setV2(last => last?.status === result.status && last.url === result.url &&
          last.error === result.error ? last : result);
      }).catch(() => {});
    }
    if (!status) read();
    // Recover a launch in progress after reload and notice unexpected exits.
    const timer = status === 'starting' || status === 'running'
      ? setInterval(read, status === 'starting' ? 1000 : 5000) : undefined;
    window.addEventListener('focus', read);
    return () => {
      current = false;
      clearInterval(timer);
      window.removeEventListener('focus', read);
    };
  }, [status, pending]);

  async function run(action: 'launch' | 'stop') {
    setPending(action);
    setError(undefined);
    try { setV2(await (action === 'launch' ? launchV2() : stopV2())); }
    catch (error) { setError(error instanceof Error ? error.message : String(error)); }
    finally { setPending(undefined); }
  }

  return {
    status: pending === 'launch' ? 'starting' : status ?? 'stopped',
    url: v2?.url ?? null, error: pending ? null : error ?? v2?.error ?? null,
    busy: !!pending || status === 'starting', launch: () => run('launch'), stop: () => run('stop'),
  };
}

export function CradleCard({ status, url, error, busy, launch, stop }: CradleControls) {
  const labels = { stopped: 'Stopped', starting: 'Starting...', running: 'Running', error: 'Stopped' };
  return <section className="cradle" aria-label="Kolko v2 Cradle">
    <div>
      <h2>Kolko v2</h2>
      <small role="status">{labels[status]}</small>
    </div>
    {status === 'running' && url ? <div className="actions">
      <a href={url} target="_blank" rel="noopener">Open Kolko v2</a>
      <button onClick={stop} disabled={busy}>Stop v2</button>
    </div> : <button className="primary" onClick={launch} disabled={busy || status === 'starting'}>Launch Kolko v2</button>}
    {error && <div role="alert">{error}</div>}
  </section>;
}
