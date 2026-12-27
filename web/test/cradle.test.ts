import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CradleCard } from '../src/canvas/CradleCard';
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

function card(state: V2CradleStatus) {
  return renderToStaticMarkup(createElement(CradleCard, { ...state, launch() {}, stop() {} }));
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

test('startup diagnostics render as text and allow retry', () => {
  const html = card({ ...stopped, status: 'error', error: 'Build <failed>' });
  expect(html).toContain('role="alert">Build &lt;failed&gt;');
  expect(html).toContain('Launch Kolko v2');
  expect(html).not.toContain('disabled');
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
    v2: { ...state, launch() {}, stop() {} },
  }));
  expect(actions(stopped)).toContain('aria-label="Launch Kolko v2"');
  expect(actions(stopped)).not.toContain('Stop Kolko v2');
  expect(actions(running)).toContain('aria-label="Stop Kolko v2"');
});
