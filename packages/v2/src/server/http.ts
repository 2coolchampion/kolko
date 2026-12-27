import { createReadStream, existsSync, realpathSync, statSync } from 'node:fs';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import { compileProject } from '../compiler/exporter.ts';
import { dispatchAction } from '../kernel/actions.ts';
import { seedCoreOntology } from '../kernel/ontology.ts';
import { check, missing, openV2Store, V2StoreError, type V2Store } from '../kernel/store.ts';
import { validateAction } from '../kernel/validation.ts';
import { createLocalRunner } from '../runner/local-runner.ts';
import { nodeKinds, type NodeKind, type Payload } from '../types.ts';

export interface V2ServerOptions {
  dataDir: string;
  staticDir?: string;
  exportDir?: string;
  distDir?: string;
  repoRoot?: string;
  runner?: ReturnType<typeof createLocalRunner>;
  store?: V2Store;
}

async function body(req: IncomingMessage): Promise<Payload> {
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > 4 * 1024 * 1024) {
      req.resume();
      throw new V2StoreError(413, 'too_large', 'Request too large');
    }
    chunks.push(chunk);
  }
  try {
    const value = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks)));
    if (value && typeof value === 'object' && !Array.isArray(value)) return value;
  } catch {}
  throw new V2StoreError(400, 'invalid_json', 'Expected a JSON object');
}

const mime: Record<string, string> = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.gif': 'image/gif', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain', '.map': 'application/json',
};

function serve(dir: string | null, path: string, method: string | undefined, res: ServerResponse) {
  if (!dir || !existsSync(dir) || (method !== 'GET' && method !== 'HEAD')) missing();
  const root = realpathSync(dir);
  let file = resolve(root, '.' + path);
  if (!extname(path) && !statSync(file, { throwIfNoEntry: false })?.isFile()) file = join(root, 'index.html');
  if (!existsSync(file)) missing();
  file = realpathSync(file);
  if (!file.startsWith(root + sep)) missing();
  const stat = statSync(file);
  if (!stat.isFile()) missing();
  res.writeHead(200, { 'Content-Type': mime[extname(file)] ?? 'application/octet-stream',
    'Content-Length': stat.size, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-cache' });
  if (method === 'HEAD') return res.end();
  const stream = createReadStream(file);
  res.on('close', () => stream.destroy());
  stream.on('error', () => res.destroy()).pipe(res);
}

function decode(path: string) {
  try { return decodeURIComponent(path); }
  catch { throw new V2StoreError(400, 'invalid_path', 'Bad encoding'); }
}

export function createV2Server(options: V2ServerOptions) {
  const store = options.store ?? openV2Store(options.dataDir);
  let activeStaticDir = options.staticDir ?? null;
  if (options.runner) seedCoreOntology(store);
  const runner = options.runner ?? createLocalRunner(store, {
    exportDir: options.exportDir ?? join(options.dataDir, 'export'),
    distDir: options.distDir ?? join(options.dataDir, 'dist'),
    repoRoot: options.repoRoot,
    onBundleReady(dir) { activeStaticDir = dir; },
  });
  const server = createServer(async (req, res) => {
    function json(value: unknown, status = 200) {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(value));
    }
    try {
      const { method, url = '/' } = req;
      const raw = url.split('?', 1)[0]!;
      const path = decode(raw);
      check(path.startsWith('/') && !path.split('/').includes('..') && !/[\0\\]/.test(path), 'path');
      if (!/^\/api\/v2(?:\/|$)/.test(path)) return serve(activeStaticDir, path, method, res);
      // The local build endpoint executes trusted project code. Reject cross-origin browser requests.
      const { host = '', origin } = req.headers;
      const { remoteAddress } = req.socket;
      if (!/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host) ||
        (remoteAddress !== undefined && !['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(remoteAddress)) ||
        (origin !== undefined && origin.toLowerCase() !== 'http://' + host.toLowerCase()) ||
        req.headers['sec-fetch-site'] === 'cross-site') {
        throw new V2StoreError(403, 'forbidden', 'Local requests only');
      }
      if (method === 'POST') check(/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] ?? ''), 'content-type');
      const route = path.slice('/api/v2/'.length);
      const query = new URLSearchParams(url.slice(raw.length + 1));
      const number = (key: string) => query.has(key) ? Number(query.get(key)) : undefined;
      if (method === 'GET') {
        switch (route) {
          case 'health': return json({ ok: true, opSeq: store.getCurrentOpSeq(), activeStaticDir });
          case 'state': return json({ ...store.getStateSnapshot(), runner: runner.getStatus(), activeStaticDir });
          case 'nodes': {
            const kind = query.get('kind') as NodeKind | null;
            check(kind === null || nodeKinds.includes(kind), 'kind');
            return json({ nodes: store.listNodes({ kind: kind ?? undefined, q: query.get('q') ?? '', limit: number('limit') }) });
          }
          case 'oplog': {
            const ops = store.listOpLog({ limit: number('limit'), beforeOpSeq: number('before') });
            return json({ opLog: ops.map(({ inverse, ...entry }) => entry) });
          }
          case 'checkpoints': return json({ checkpoints: store.listCheckpoints() });
        }
        const detail = /^nodes\/([^/]+)$/.exec(route);
        if (detail) return json(store.getNodeDetail(detail[1]!) ?? missing());
        const preview = /^projects\/([^/]+)\/preview$/.exec(route);
        if (preview) return json(compileProject(store, preview[1]!));
      }
      if (method === 'POST' && route === 'actions') {
        const action = await body(req);
        validateAction(action);
        return json(dispatchAction(store, action));
      }
      if (method === 'POST' && /^runner\/(export|verify|rebuild)$/.test(route)) {
        const input = await body(req);
        const { projectId } = input;
        check(Object.keys(input).length === 1 && typeof projectId === 'string' && projectId.trim(), 'projectId');
        if (route === 'runner/export') return json(await runner.exportProject(projectId));
        if (route === 'runner/verify') return json(await runner.verifyProject(projectId));
        const result = await runner.buildAndReload(projectId);
        if (result.ok) activeStaticDir = result.distDir;
        return json(result);
      }
      missing();
    } catch (error) {
      if (error instanceof V2StoreError) return json({ error: error.message, code: error.code }, error.status);
      return json({ error: 'Internal server error' }, 500);
    }
  });

  let closing: Promise<void> | undefined;
  function close() {
    return closing ??= Promise.all([
      runner.close(),
      new Promise<void>(done => server.close(() => done())),
    ]).then(() => { if (!options.store) store.close(); });
  }
  return { server, store, runner, close };
}
