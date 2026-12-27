import { spawn } from 'node:child_process';
import { request as httpRequest, type IncomingMessage, type Server } from 'node:http';
import { mkdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, expect, test } from 'vitest';
import { createV2Server } from '../src/server/http.ts';
import { workspace } from './fixture.ts';

// When listen(2) is forbidden, connect the real HTTP client and server through two
// inherited, bidirectional pipes. The child only relays bytes between the descriptors.
async function pipeRequest(server: Server, url: string, init?: RequestInit, remoteAddress?: string) {
  const relay = spawn(process.execPath, ['-e', `
    const { createReadStream, createWriteStream } = require('node:fs');
    for (const [from, to] of [[3, 4], [4, 3]]) {
      createReadStream(null, { fd: from, autoClose: false })
        .pipe(createWriteStream(null, { fd: to, autoClose: false }));
    }
  `], { stdio: ['ignore', 'ignore', 'inherit', 'pipe', 'pipe'] });
  const input = new Request(url, init);
  const bytes = Buffer.from(await input.arrayBuffer());
  try {
    if (remoteAddress) Object.defineProperty(relay.stdio[3], 'remoteAddress', { value: remoteAddress });
    server.emit('connection', relay.stdio[3]);
    return await new Promise<Response>((done, fail) => {
      relay.on('error', fail);
      const req = httpRequest(url, {
        method: input.method, headers: { ...Object.fromEntries(input.headers), connection: 'close' },
        createConnection: () => relay.stdio[4] as IncomingMessage['socket'],
      }, res => {
        const chunks: Buffer[] = [];
        res.on('data', chunk => chunks.push(chunk));
        res.on('error', fail);
        res.on('end', () => done(new Response(Buffer.concat(chunks), { status: res.statusCode })));
      });
      req.on('error', fail);
      req.end(bytes);
    });
  } finally { relay.kill(); }
}

async function start() {
  const dataDir = workspace();
  const staticDir = join(dataDir, 'static');
  mkdirSync(staticDir);
  writeFileSync(join(staticDir, 'index.html'), 'initial');
  symlinkSync(dataDir, join(staticDir, 'outside'));
  const server = createV2Server({ dataDir, staticDir });
  afterEach(server.close);
  try {
    await new Promise<void>((ready, reject) => {
      server.server.once('error', reject).listen(0, '127.0.0.1', ready);
    });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EPERM') throw error;
  }
  const addr = server.server.address();
  const base = 'http://127.0.0.1:' + (addr && typeof addr !== 'string' ? addr.port : 3002);
  async function request(url: string, init?: RequestInit) {
    return server.server.listening ? fetch(url, init) : pipeRequest(server.server, url, init);
  }
  async function api(path: string, body?: unknown, expected = 200) {
    const response = await request(base + '/api/v2/' + path, body === undefined ? {} : {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    const data = JSON.parse(await response.text());
    expect(response.status, JSON.stringify(data)).toBe(expected);
    return data;
  }
  return { api, request, base, staticDir, dataDir, server: server.server };
}

test('loopback API exposes graph state, actions, search, history and static SPA with containment', async () => {
  const { base, api, staticDir, request } = await start();
  const state = await api('state');
  expect(await api('health')).toEqual({ ok: true, opSeq: state.opSeq, activeStaticDir: staticDir });
  expect(state.runner.online).toBe(true);
  expect(state.links.length).toBeGreaterThan(0);
  const a = await api('actions', { type: 'CreateNode', title: 'Searchable' });
  expect((await api('nodes?q=search&kind=thing')).nodes).toMatchObject([{ id: a.result.id }]);
  expect((await api('nodes/' + a.result.id)).node.title).toBe('Searchable');
  await api('actions', { type: 'CreateCheckpoint', name: 'good' });
  expect((await api('checkpoints')).checkpoints[0].op_seq).toBe(a.op_seq);
  expect((await api('oplog?limit=1&before=' + (a.op_seq + 1))).opLog).toMatchObject([{ op_seq: a.op_seq }]);
  expect(await (await request(base + '/nested/page')).text()).toBe('initial');
  expect((await request(base + '/outside/kolko-v2.db')).status).toBe(404);
  expect((await request(base + '/api/v2/nope')).status).toBe(404);
});

test('bad input, missing nodes, and cycle conflicts have distinct errors and do not advance history', async () => {
  const { api, base, request } = await start();
  const { result: { id }, op_seq } = await api('actions', { type: 'CreateNode', title: 'A' });
  for (const body of [null, [], { type: 'fake' }, { type: 'toString' }, { type: 'CreateNode', kind: 'link', title: 'x' },
    { type: 'CreateNode', title: 'x', payload: [] }, { type: 'DeleteNode', nodeId: id, extra: true },
    { type: 'CreateLink', sourceId: id, targetId: id, orderIndex: 'one' }]) {
    await api('actions', body, 400);
  }
  await api('nodes/missing', undefined, 404);
  await api('actions', { type: 'CreateLink', sourceId: id, targetId: id }, 409);
  await api('runner/verify', {}, 400);
  await api('oplog?limit=-1', undefined, 400);
  expect((await request(base + '/api/v2/actions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{' })).status).toBe(400);
  expect((await api('health')).opSeq).toBe(op_seq);
});

test('preview, export, verify and rebuild swap the active static directory only on success', async () => {
  const { api, base, dataDir, request } = await start();
  const projectId = (await api('actions', { type: 'CreateNode', title: 'UI' })).result.id;
  const module = async (filePath: string, rawContent?: string) => (await api('actions', {
    type: 'CreateNode', kind: 'code_module', title: filePath, parentId: projectId,
    payload: { filePath, language: filePath.split('.').at(-1), rawContent },
  })).result.id;
  await module('tsconfig.json', '{"compilerOptions":{"types":[],"skipLibCheck":true}}');
  await module('index.html', '<p>new UI</p>');
  const parentId = await module('app.ts');
  const nodeId = (await api('actions', { type: 'CreateNode', kind: 'code_block', title: 'hello', parentId,
    payload: { symbolName: 'hello', template: 'export const hello = 1;', blockKind: 'const', exported: true } })).result.id;
  const preview = await api('projects/' + projectId + '/preview');
  expect(preview.files['app.ts']).toContain('hello');
  expect(await api('runner/export', { projectId })).toEqual(preview);
  expect(readFileSync(join(dataDir, 'export/app.ts'), 'utf8')).toBe(preview.files['app.ts']);
  expect((await api('runner/verify', { projectId })).ok).toBe(true);
  const result = await api('runner/rebuild', { projectId });
  expect(result.ok).toBe(true);
  expect((await api('state')).activeStaticDir).toBe(result.distDir);
  await api('actions', { type: 'UpdatePayload', nodeId, payload: { template: 'const x: number = false;' } });
  expect((await api('runner/rebuild', { projectId })).diagnostics[0].nodeId).toBe(nodeId);
  expect(await (await request(base)).text()).toContain('new UI');
}, 30000);

test('API writes require local, same-origin JSON and history omits inverse snapshots', async () => {
  const { base, api, request, server } = await start();
  const url = base + '/api/v2/actions';
  const body = JSON.stringify({ type: 'CreateNode', title: 'local' });
  const post = (headers: Record<string, string>) => request(url, { method: 'POST', headers, body });
  const json = { 'content-type': 'application/json; charset=utf-8' };
  const before = (await api('health')).opSeq;
  const init = { method: 'POST', headers: json, body };
  expect((await pipeRequest(server, url, init, '192.0.2.1')).status).toBe(403);
  for (const origin of ['', 'null', 'https://other.example']) {
    expect((await post({ ...json, origin })).status).toBe(403);
  }
  expect((await post({ ...json, 'sec-fetch-site': 'cross-site' })).status).toBe(403);
  expect((await post({ 'content-type': 'text/plain' })).status).toBe(400);
  expect((await request(url, { method: 'POST', body: new TextEncoder().encode(body) })).status).toBe(400);
  const exportRequest = { method: 'POST', body: JSON.stringify({ projectId: 'missing' }) };
  expect((await request(base + '/api/v2/runner/export', exportRequest)).status).toBe(400);
  expect((await api('health')).opSeq).toBe(before);
  expect((await post({ ...json, origin: base.toUpperCase() })).status).toBe(200);
  expect((await api('oplog?limit=1')).opLog[0]).not.toHaveProperty('inverse');
});
