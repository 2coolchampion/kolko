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
}) {
  const { dataDir, exportDir, distDir = join(dataDir, 'dist'), repoRoot } = options;
  const store = openV2Store(dataDir);
  try {
    if (options.seed !== false) seedSelfHostingProject(store);
    const app = createV2Server({ dataDir, store, exportDir, distDir, repoRoot, staticDir: distDir });
    if (!existsSync(join(distDir, 'index.html'))) {
      const result = await app.runner.buildAndReload(SELF_HOST_PROJECT_ID);
      if (!result.ok) {
        throw new Error(result.diagnostics.map(d => [d.filePath, d.line, d.code, d.message].join(' ')).join('\n'));
      }
    }
    return {
      ...app, projectId: SELF_HOST_PROJECT_ID,
      async close() {
        await app.close();
        store.close();
      },
    };
  } catch (error) {
    store.close();
    throw new Error('Kolko v2 bootstrap failed: ' + (error instanceof Error ? error.message : error), { cause: error });
  }
}
