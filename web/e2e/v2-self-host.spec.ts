import { expect, type Page } from '@playwright/test';
import { test } from './harness';

const original = 'Kolko v2.0 — Self-Hosting Graph Studio';
const edited = 'Kolko v2.0 — Live Self-Hosted Cutover';
const checkpoint = 'e2e-baseline';

async function rebuild(studio: Page, expectedTitle: string) {
  await Promise.all([
    studio.waitForEvent('load', { timeout: 45_000 }),
    studio.getByRole('button', { name: 'Build & Reload Self (v2)' }).click(),
  ]);
  await expect(studio.getByRole('heading', { level: 1 })).toHaveText(expectedTitle);
}

test('launch v2 from the v1 Cradle, rebuild the studio from its own graph and restore it', async ({ app, page, context }) => {
  test.setTimeout(180_000);
  // An inherited override would redirect the Cradle outside the fixture's temporary workspace.
  expect(process.env.KOLKO_V2_DATA_DIR || '').toBe('');
  await page.goto(app.url);
  const cradle = page.getByRole('region', { name: 'Kolko v2 Cradle' });
  const status = cradle.getByRole('status');
  await cradle.getByRole('button', { name: 'Launch Kolko v2' }).click();
  await expect(status).toHaveText('Running', { timeout: 45_000 });
  const open = cradle.getByRole('link', { name: 'Open Kolko v2' });
  const url = await open.getAttribute('href') ?? '';
  expect(url).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/);

  const studio = await context.newPage();
  await studio.goto(url);
  const heading = studio.getByRole('heading', { level: 1 });
  const notice = studio.getByRole('status');
  await expect(heading).toHaveText(original);
  const nav = studio.getByRole('navigation', { name: 'Graph navigator' });
  await expect(nav.getByRole('button', { name: 'Kolko v2.0' })).toBeVisible();
  await expect(nav.getByRole('button', { name: 'Core Ontology' })).toBeVisible();

  const draft = nav.getByRole('button', { name: 'Loose draft' });
  const orphans = nav.getByRole('button', { name: 'Orphans (1)' });
  const empty = nav.getByRole('button', { name: 'Orphans (0)' });
  const back = nav.getByRole('button', { name: /Back to Roots/ });
  await expect(empty).toBeVisible();
  await nav.getByText('+ New Node', { exact: true }).click();
  await nav.getByLabel('Node title').fill('Loose draft');
  await nav.getByRole('button', { name: 'Create', exact: true }).click();
  // Creation opens Orphans. Return to the roots and browse back into the group.
  await expect(draft).toBeVisible();
  await back.click();
  await expect(orphans).toBeVisible();
  await expect(draft).toHaveCount(0);
  await orphans.click();
  await draft.click();
  const index = studio.getByRole('checkbox', { name: 'Index' });
  await index.click();
  await expect(index).toBeChecked();
  await expect(draft).toHaveCount(0);
  await back.click();
  await expect(draft).toBeVisible();
  await expect(empty).toBeVisible();

  await studio.getByLabel('Checkpoint name').fill(checkpoint);
  await studio.getByRole('button', { name: 'Save Checkpoint' }).click();
  const restore = studio.locator('.checkpoint').filter({ hasText: checkpoint }).getByRole('button', { name: 'Restore' });
  await expect(restore).toBeVisible();

  const search = nav.getByLabel('Search nodes');
  await search.fill('WORKSPACE_BANNER');
  await nav.getByRole('button', { name: 'WORKSPACE_BANNER' }).click();
  const template = studio.getByLabel('Code template');
  await expect(template).toHaveValue(`export const WORKSPACE_BANNER = '${original}';`);
  await template.fill(`export const WORKSPACE_BANNER = '${edited}';`);
  await studio.getByRole('button', { name: 'Save Template' }).click();
  await expect(notice).toHaveText('UpdatePayload saved');

  await search.fill('formatHeaderTitle');
  await nav.getByRole('button', { name: 'formatHeaderTitle' }).click();
  const symbol = studio.getByLabel('Symbol name');
  await expect(symbol).toHaveValue('formatHeaderTitle');
  await symbol.fill('formatStudioHeader');
  await studio.getByRole('button', { name: 'RenameSymbol', exact: true }).click();
  await expect(notice).toHaveText('RenameSymbol saved');

  await studio.getByRole('button', { name: 'Preview Export' }).click();
  const preview = studio.getByRole('dialog', { name: 'Export preview' });
  await expect(preview).toBeVisible();
  await preview.getByRole('button', { name: 'src/App.tsx', exact: true }).click();
  const source = preview.locator('pre');
  await expect(source).toContainText("import { formatOpBadge, formatStudioHeader } from './branding';");
  await expect(source).toContainText('<h1>{formatStudioHeader()}</h1>');
  await expect(source).not.toContainText('formatHeaderTitle');
  await preview.getByRole('button', { name: 'Close' }).click();
  await expect(preview).toBeHidden();

  await expect(heading).toHaveText(original);
  await rebuild(studio, edited);
  studio.once('dialog', dialog => dialog.accept());
  await restore.click();
  await expect(notice).toHaveText('Checkpoint restored. Rebuild to run the restored source.');
  await expect(symbol).toHaveValue('formatHeaderTitle');
  await expect(heading).toHaveText(edited);
  await rebuild(studio, original);

  await page.bringToFront();
  await cradle.getByRole('button', { name: 'Stop v2' }).click();
  await expect(status).toHaveText('Stopped');
  await expect(cradle.getByRole('alert')).toHaveCount(0);
  await expect(open).toHaveCount(0);
});
