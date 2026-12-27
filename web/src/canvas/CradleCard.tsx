import { useEffect, useState } from 'react';
import { getV2Status, launchV2, stopV2, type V2CradleStatus } from '../api';

export type CradleControls = Pick<V2CradleStatus, 'status' | 'url' | 'error'> & {
  pending?: 'launch' | 'stop';
  clearError: () => void;
  launch: () => void;
  stop: () => void;
};

export function useCradle(): CradleControls {
  const [v2, setV2] = useState<V2CradleStatus>();
  const [pending, setPending] = useState<'launch' | 'stop'>();
  const [error, setError] = useState<string | null>(null);
  const status = v2?.status;
  useEffect(() => {
    if (pending) return;
    let current = true;
    function read() {
      getV2Status().then(result => {
        // Focusing the window should not bring back a dismissed diagnostic.
        if (!current || (v2?.status === result.status && v2.url === result.url && v2.error === result.error)) return;
        setV2(result);
        setError(result.error);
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
  }, [v2, pending]);

  async function run(action: 'launch' | 'stop') {
    setPending(action);
    setError(null);
    try {
      const result = await (action === 'launch' ? launchV2() : stopV2());
      setV2(result);
      setError(result.error);
    } catch (error) { setError(error instanceof Error ? error.message : String(error)); }
    finally { setPending(undefined); }
  }

  return {
    status: pending === 'launch' ? 'starting' : status ?? 'stopped',
    url: v2?.url ?? null, error, clearError: () => setError(null),
    pending, launch: () => run('launch'), stop: () => run('stop'),
  };
}

export function CradleCard({ status, url, error, pending, launch, stop, clearError }: CradleControls) {
  const labels = { stopped: 'Stopped', starting: 'Starting...', running: 'Running', error: 'Error' };
  return <section className="cradle" aria-label="Kolko v2 Cradle">
    <div>
      <h2>Kolko v2</h2>
      <small role="status">{pending === 'stop' ? 'Stopping...' : labels[status]}</small>
    </div>
    {status === 'running' && url ? <div className="actions">
      <a href={url} target="_blank" rel="noopener">Open Kolko v2</a>
      <button onClick={stop} disabled={!!pending}>Stop v2</button>
    </div> : <button className="primary" onClick={launch} disabled={!!pending || status === 'starting'}>Launch Kolko v2</button>}
    {error && <div role="alert">{error}<button onClick={clearError}>Dismiss</button></div>}
  </section>;
}
