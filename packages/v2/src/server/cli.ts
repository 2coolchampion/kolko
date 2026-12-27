import { bootstrapV2Workspace } from '../self-host/bootstrap.ts';

const port = Number(process.env.KOLKO_V2_PORT || 3002);
const app = await bootstrapV2Workspace({
  dataDir: process.env.KOLKO_V2_DATA_DIR || './.kolko-v2-sandbox',
});

app.server.listen(port, '127.0.0.1', () => {
  const address = app.server.address();
  if (address && typeof address !== 'string') console.log('Kolko v2 listening on http://127.0.0.1:' + address.port);
});

let stopping = false;
async function shutdown() {
  if (stopping) return;
  stopping = true;
  await app.close();
}
process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
