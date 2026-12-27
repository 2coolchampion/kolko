import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { CradleCard, useCradle, type CradleControls } from '../src/canvas/CradleCard';
import { afterEach, expect, test, vi } from 'vitest';
import { getV2Status, launchV2, stopV2, type V2CradleStatus } from '../src/api';

const stopped: V2CradleStatus = {
  status: 'stopped', url: null, pid: null, port: null, dataDir: '/tmp/v2-workspace', error: null,
};
const running: V2CradleStatus = { ...stopped, status: 'running', url: 'http://127.0.0.1:3002', pid: 99, port: 3002 };

afterEach(() => vi.unstubAllGlobals());

test('reads cradle status and posts launch and stop without sending workspace paths', async () => {
  const fetch = vi.fn()
    .mockResolvedValueOnce(Response.json(stopped))
    .mockResolvedValueOnce(Response.json(running))
    .mockResolvedValueOnce(Response.json(stopped));
  vi.stubGlobal('fetch', fetch);
  expect(await getV2Status()).toEqual(stopped);
  expect(await launchV2()).toEqual(running);
  expect(await stopV2()).toEqual(stopped);
  expect(fetch.mock.calls.map(([url, init]) => [url, init?.method ?? 'GET', init?.body])).toEqual([
    ['/api/bootstrap/v2/status', 'GET', undefined],
    ['/api/bootstrap/v2/launch', 'POST', undefined],
    ['/api/bootstrap/v2/stop', 'POST', undefined],
  ]);
});

function card(state: V2CradleStatus, pending?: 'launch' | 'stop') {
  return renderToStaticMarkup(createElement(CradleCard, { ...state, pending, launch() {}, stop() {}, clearError() {} }));
}

test('the resting Canvas offers launch and prevents duplicate clicks during startup', () => {
  const html = card(stopped);
  expect(html).toContain('aria-label="Kolko v2 Cradle"');
  expect(html).toContain('Stopped');
  expect(html).toMatch(/<button[^>]*>Launch Kolko v2<\/button>/);
  expect(html).not.toContain('disabled');
  const starting = card({ ...stopped, status: 'starting' });
  expect(starting).toContain('Starting...');
  expect(starting).toMatch(/<button[^>]*disabled[^>]*>Launch Kolko v2/);
});

test('a running process offers a new-tab link and Stop instead of another launch', () => {
  const html = card(running);
  expect(html).toContain('Running');
  expect(html).toContain('href="http://127.0.0.1:3002"');
  expect(html).toContain('target="_blank"');
  expect(html).toContain('rel="noopener"');
  expect(html).toContain('Open Kolko v2</a>');
  expect(html).toContain('Stop v2</button>');
  expect(html).not.toContain('Launch Kolko v2');
});

test('stopping shows progress and disables Stop', () => {
  const html = card(running, 'stop');
  expect(html).toContain('Stopping...');
  expect(html).toMatch(/<button[^>]*disabled[^>]*>Stop v2/);
});

test('startup diagnostics show Error and offer Dismiss and retry', () => {
  const html = card({ ...stopped, status: 'error', error: 'Build <failed>' });
  expect(html).toContain('role="status">Error</small>');
  expect(html).toContain('role="alert">Build &lt;failed&gt;');
  expect(html).toContain('Dismiss</button>');
  expect(html).toContain('Launch Kolko v2');
  expect(html).not.toContain('disabled');
});

test('clearError dismisses the diagnostic across focus refreshes until another launch fails', async () => {
  const failed = { ...stopped, status: 'error', error: 'Build failed' };
  vi.stubGlobal('fetch', async () => Response.json(failed));
  vi.stubGlobal('window', Object.assign(new EventTarget(), { HTMLIFrameElement: class {} }));
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  // The hook renders no DOM. React only needs an event target to mount it.
  const container = Object.assign(new EventTarget(), { nodeType: 1, tagName: 'DIV', ownerDocument: new EventTarget() });
  const root = createRoot(container as HTMLElement);
  let controls!: CradleControls;
  function Probe() {
    controls = useCradle();
    return null;
  }
  try {
    await act(() => root.render(createElement(Probe)));
    expect(controls.error).toBe('Build failed');
    await act(() => controls.clearError());
    await act(() => { window.dispatchEvent(new Event('focus')); });
    expect(controls.error).toBeNull();
    await act(() => controls.launch());
    expect(controls.error).toBe('Build failed');
  } finally {
    await act(() => root.unmount());
  }
});

test('the resting Canvas places the cradle below Root Nodes and Actions tracks its status', async () => {
  vi.stubGlobal('matchMedia', () => new EventTarget());
  vi.stubGlobal('window', new EventTarget());
  vi.stubGlobal('localStorage', { getItem: () => null });
  vi.stubGlobal('document', { documentElement: { dataset: {} }, querySelector: () => ({}) });
  const { default: App } = await import('../src/App');
  const { CommandPalette } = await import('../src/commands/CommandPalette');
  const canvas = renderToStaticMarkup(createElement(App));
  expect(canvas).toMatch(/aria-label="Root Nodes".*aria-label="Kolko v2 Cradle"/s);

  const actions = (state: V2CradleStatus) => renderToStaticMarkup(createElement(CommandPalette, {
    mode: 'Actions', split: false, items: [],
    switchMode() {}, select() {}, choose() {}, create() {}, attach() {}, refresh() {}, close() {},
    v2: { ...state, launch() {}, stop() {}, clearError() {} },
  }));
  expect(actions(stopped)).toContain('aria-label="Launch Kolko v2"');
  expect(actions(stopped)).not.toContain('Stop Kolko v2');
  const starting = actions({ ...stopped, status: 'starting' });
  expect(starting).toContain('aria-label="Starting Kolko v2..." aria-disabled="true"');
  expect(starting).not.toContain('Launch Kolko v2');
  expect(actions(running)).toContain('aria-label="Open Kolko v2"');
  expect(actions(running)).not.toContain('Launch Kolko v2');
  expect(actions(running)).toContain('aria-label="Stop Kolko v2"');
});
