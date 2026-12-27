import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { openV2Store } from '../kernel/store.ts';
import { createV2Server } from '../server/http.ts';
import { seedSelfHostingProject, SELF_HOST_PROJECT_ID } from './seed-v2.ts';

export async function bootstrapV2Workspace(options: {
  dataDir: string;
  exportDir?: string;
  distDir?: string;
  repoRoot?: string;
  seed?: boolean;
  signal?: AbortSignal;
}) {
  const { dataDir, signal, exportDir, distDir = join(dataDir, 'dist'), repoRoot } = options;
  const store = openV2Store(dataDir);
  let server: ReturnType<typeof createV2Server> | undefined;
  let closing: Promise<void> | undefined;
  function close() {
    signal?.removeEventListener('abort', close);
    return closing ??= Promise.resolve(server?.close()).finally(() => store.close());
  }
  try {
    signal?.throwIfAborted();
    if (options.seed !== false) seedSelfHostingProject(store);
    server = createV2Server({ dataDir, store, exportDir, distDir, repoRoot, staticDir: distDir });
    signal?.addEventListener('abort', close, { once: true });
    if (!existsSync(join(distDir, 'index.html'))) {
      const result = await server.runner.buildAndReload(SELF_HOST_PROJECT_ID);
      if (!result.ok) {
        throw new Error(result.diagnostics.map(d => [d.filePath, d.line, d.code, d.message].join(' ')).join('\n'));
      }
    }
    return { ...server, projectId: SELF_HOST_PROJECT_ID, close };
  } catch (error) {
    await close();
    throw new Error('Kolko v2 bootstrap failed: ' + (error instanceof Error ? error.message : error), { cause: error });
  }
}
