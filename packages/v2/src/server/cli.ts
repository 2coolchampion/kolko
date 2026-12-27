import { bootstrapV2Workspace } from '../self-host/bootstrap.ts';

const port = Number(process.env.KOLKO_V2_PORT || 3002);
const shutdown = new AbortController();
process.once('SIGINT', () => shutdown.abort());
process.once('SIGTERM', () => shutdown.abort());

try {
  const app = await bootstrapV2Workspace({
    dataDir: process.env.KOLKO_V2_DATA_DIR || './.kolko-v2-sandbox',
    signal: shutdown.signal,
  });

  if (!shutdown.signal.aborted) {
    app.server.listen(port, '127.0.0.1', () => {
      const address = app.server.address();
      if (address && typeof address !== 'string') console.log('Kolko v2 listening on http://127.0.0.1:' + address.port);
    });
  }
} catch (error) {
  if (!shutdown.signal.aborted) throw error;
}
