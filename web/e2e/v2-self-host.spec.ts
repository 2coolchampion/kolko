import { expect, type Page } from '@playwright/test';
import { test } from './harness';

const ORIGINAL_HEADER = 'kolko';
const EDITED_HEADER = 'kolko — self-hosted';
const CHECKPOINT_NAME = 'e2e-baseline';

async function openCommandPalette(studio: Page) {
  await studio.getByRole('button', { name: 'Search nodes, lenses, routines' }).click();
  await expect(studio.locator('.cp-modal')).toBeVisible();
}

async function searchAndInspect(studio: Page, query: string) {
  await openCommandPalette(studio);
  const input = studio.getByLabel('Command palette search');
  await input.fill(query);
  const row = studio
    .locator('.cp-item')
    .filter({ has: studio.locator('.cp-item-title', { hasText: new RegExp(`^${query}$`) }) })
    .first();
  await expect(row).toBeVisible();
  await row.getByRole('button', { name: /Inspect/ }).click();
  await expect(studio.locator('.cp-backdrop')).toHaveCount(0);
}

async function runRebuildAndReload(studio: Page, expectedTitle: string) {
  const runner = studio.getByRole('dialog', { name: 'Execution Runner' });
  await expect(runner).toBeVisible();
  await runner.getByRole('button', { name: 'Routines', exact: true }).click();
  await runner.locator('.er-routine-select').filter({ hasText: 'Build & Reload Self (v2)' }).click();
  await Promise.all([
    studio.waitForEvent('load', { timeout: 60_000 }),
    runner.getByRole('button', { name: 'Rebuild & Reload' }).click(),
  ]);
  await expect(studio.getByRole('heading', { level: 1 })).toHaveText(expectedTitle);
}

test('v1 Cradle cutover to live v2.0 self-hosting studio and ontology shell invariants', async ({
  app,
  page,
  context,
}) => {
  test.setTimeout(180_000);
  // An inherited override would redirect the Cradle outside the fixture's temporary workspace.
  expect(process.env.KOLKO_V2_DATA_DIR || '').toBe('');

  await page.goto(app.url);
  const cradle = page.getByRole('region', { name: 'Kolko v2 Cradle' });
  const cradleStatus = cradle.getByRole('status');
  await cradle.getByRole('button', { name: 'Launch Kolko v2' }).click();
  await expect(cradleStatus).toHaveText('Running', { timeout: 45_000 });
  const openLink = cradle.getByRole('link', { name: 'Open Kolko v2' });
  const studioUrl = (await openLink.getAttribute('href')) ?? '';
  expect(studioUrl).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/);

  const studio = await context.newPage();
  const studioErrors: string[] = [];
  studio.on('pageerror', (error) => studioErrors.push(error.message));
  await studio.goto(studioUrl);

  const heading = studio.getByRole('heading', { level: 1 });
  const stage = studio.locator('.vs-stage');
  const outliner = studio.locator('[data-outliner-guides]');
  const inspector = studio.locator('.ui-inspector');
  const toast = studio.getByRole('status');

  await test.step('Universal empty-shell initial load', async () => {
    await expect(heading).toHaveText(ORIGINAL_HEADER);
    await expect(stage).toHaveClass(/\bvs-stage--split\b/);
    await expect(outliner).toBeVisible();
    await expect(inspector).toBeVisible();
    await expect(outliner.locator('.og-title--root', { hasText: 'Core Ontology' })).toBeVisible();
    await expect(outliner.locator('.og-title--root', { hasText: 'Kolko v2.0' })).toBeVisible();
    // Virtual Orphans (0) projection stays hidden when there are no unparented nodes.
    await expect(outliner.locator('.og-orphans-header')).toHaveCount(0);
  });

  await test.step('2a. Portaled Command Palette stacks above sticky Path Rail', async () => {
    await openCommandPalette(studio);
    const stacking = await studio.evaluate(() => {
      const backdrop = document.querySelector('.cp-backdrop') as HTMLElement | null;
      const modal = document.querySelector('.cp-modal') as HTMLElement | null;
      const rail = document.querySelector('.og-rail') as HTMLElement | null;
      if (!backdrop || !modal || !rail) {
        return { ok: false, reason: 'missing element' };
      }
      const isBodyChild = backdrop.parentElement === document.body;
      const backdropZ = Number.parseInt(getComputedStyle(backdrop).zIndex || '0', 10);
      const railZ = Number.parseInt(getComputedStyle(rail).zIndex || '0', 10);

      const modalRect = modal.getBoundingClientRect();
      const railRect = rail.getBoundingClientRect();
      const centerHit = document.elementFromPoint(
        modalRect.left + modalRect.width / 2,
        modalRect.top + Math.min(20, modalRect.height / 2),
      );
      const railCenterHit = document.elementFromPoint(
        railRect.left + railRect.width / 2,
        railRect.top + railRect.height / 2,
      );

      const overlapLeft = Math.max(modalRect.left, railRect.left);
      const overlapRight = Math.min(modalRect.right, railRect.right);
      const overlapTop = Math.max(modalRect.top, railRect.top);
      const overlapBottom = Math.min(modalRect.bottom, railRect.bottom);
      const hasOverlap = overlapRight > overlapLeft && overlapBottom > overlapTop;
      const overlapHit = hasOverlap
        ? document.elementFromPoint((overlapLeft + overlapRight) / 2, (overlapTop + overlapBottom) / 2)
        : null;

      return {
        ok: true,
        isBodyChild,
        backdropZ,
        railZ,
        centerInModal: !!(centerHit && modal.contains(centerHit)),
        railHitInsideRail: !!(railCenterHit && rail.contains(railCenterHit)),
        hasOverlap,
        overlapHitInRail: !!(overlapHit && rail.contains(overlapHit)),
        overlapHitInModal: !!(overlapHit && modal.contains(overlapHit)),
      };
    });

    expect(stacking.ok).toBe(true);
    expect(stacking.isBodyChild).toBe(true);
    expect(stacking.backdropZ).toBeGreaterThan(stacking.railZ ?? 0);
    expect(stacking.centerInModal).toBe(true);
    expect(stacking.railHitInsideRail).toBe(false);
    if (stacking.hasOverlap) {
      expect(stacking.overlapHitInRail).toBe(false);
      expect(stacking.overlapHitInModal).toBe(true);
    }

    await studio.keyboard.press('Escape');
    await expect(studio.locator('.cp-backdrop')).toHaveCount(0);
  });

  await test.step('2b. 20+ sibling dropdown items render without squishing', async () => {
    const coreRow = outliner.locator('.og-row').filter({ hasText: 'Core Ontology' }).first();
    await coreRow.hover();
    await coreRow.getByRole('button', { name: 'Re-root on Core Ontology' }).click();

    const containsRow = outliner
      .locator('.og-container-row')
      .filter({ hasText: 'contains' })
      .first();
    await expect(containsRow).toBeVisible();
    await containsRow.click();

    const firstChild = outliner.locator('.og-row[data-og-depth="1"]').first();
    await expect(firstChild).toBeVisible();
    await firstChild.click();

    const siblingSwitcher = outliner.getByRole('button', { name: 'Switch sibling at depth 1' });
    await expect(siblingSwitcher).toBeVisible();
    await siblingSwitcher.click();

    const menu = outliner.locator('.og-crumb-menu');
    await expect(menu).toBeVisible();
    const items = menu.locator('.og-crumb-menu-item');
    const count = await items.count();
    expect(count).toBeGreaterThanOrEqual(20);

    const minHeight = await items.evaluateAll((els) =>
      Math.min(...els.map((el) => el.getBoundingClientRect().height)),
    );
    expect(minHeight).toBeGreaterThanOrEqual(24);

    await studio.keyboard.press('Escape');
    await expect(menu).toHaveCount(0);
    await outliner.getByRole('button', { name: 'Roots' }).click();
  });

  await test.step('2c. Right-rail pill click opens Inspector, scrolls and flashes target', async () => {
    // Move focus off any editable element so Esc dismisses the Inspector cleanly.
    await heading.click();
    await studio.keyboard.press('Escape');
    await expect(stage).toHaveClass(/\bvs-stage--solo\b/);
    await expect(inspector).toHaveCount(0);

    const coreRow = outliner.locator('.og-row').filter({ hasText: 'Core Ontology' }).first();
    await coreRow.hover();
    const corePillsBox = await coreRow.locator('.og-pills').boundingBox();
    const coreStripBox = await coreRow.locator('.og-hover-strip').boundingBox();
    expect(corePillsBox).not.toBeNull();
    expect(coreStripBox).not.toBeNull();
    expect(corePillsBox!.x + corePillsBox!.width).toBeLessThanOrEqual(coreStripBox!.x);

    const rootPill = coreRow.locator('.og-pill', { hasText: 'Root' }).first();
    await expect(rootPill).toBeVisible();
    await rootPill.click();

    await expect(stage).toHaveClass(/\bvs-stage--split\b/);
    await expect(inspector).toBeVisible();
    await expect(inspector.getByLabel('Node title')).toHaveValue('Core Ontology');
    await expect(
      inspector.locator('[data-highlight-key="prop:isIndex"].ko-highlight-flash'),
    ).toBeVisible();

    const kolkoRow = outliner.locator('.og-row').filter({ hasText: 'Kolko v2.0' }).first();
    await kolkoRow.hover();
    const kolkoPillsBox = await kolkoRow.locator('.og-pills').boundingBox();
    const kolkoStripBox = await kolkoRow.locator('.og-hover-strip').boundingBox();
    expect(kolkoPillsBox).not.toBeNull();
    expect(kolkoStripBox).not.toBeNull();
    expect(kolkoPillsBox!.x + kolkoPillsBox!.width).toBeLessThanOrEqual(kolkoStripBox!.x);

    const systemPill = kolkoRow.locator('.og-pill', { hasText: 'System' }).first();
    await expect(systemPill).toBeVisible();
    await systemPill.click();

    await expect(inspector.getByLabel('Node title')).toHaveValue('Kolko v2.0');
    await expect(
      inspector.locator('[data-highlight-key^="rel:"].ko-highlight-flash'),
    ).toBeVisible();
  });

  await test.step('2d. Predicate pill -> reified link -> RelationType -> Goal -> Back unwinds', async () => {
    const kolkoRow = outliner.locator('.og-row').filter({ hasText: 'Kolko v2.0' }).first();
    await kolkoRow.click();
    await expect(inspector.getByLabel('Node title')).toHaveValue('Kolko v2.0');

    // Pure information inspector has no "Actions" block — only the quiet bottom handoff bar.
    await expect(inspector.getByRole('heading', { name: 'Actions' })).toHaveCount(0);
    await expect(inspector.locator('.ui-handoff-strip')).toBeVisible();

    await inspector
      .locator('[data-highlight-key="rel:realizes"] .ui-pred-chip', { hasText: 'realizes' })
      .first()
      .click();

    const reifiedCard = inspector.locator('.ui-reified-card');
    await expect(reifiedCard).toBeVisible();
    await expect(reifiedCard).toContainText('Source → Target');
    await expect(reifiedCard).toContainText('NarrowLink');
    const backBtn = inspector.locator('.ui-back-btn');
    await expect(backBtn).toBeVisible();

    await reifiedCard.getByRole('button', { name: /Inspect .*realizes.* definition/ }).click();
    await expect(inspector.getByLabel('Node title')).toHaveValue('realizes');
    await expect(inspector.locator('[data-highlight-key="type"]')).toContainText('RelationType');

    await inspector
      .locator('[data-highlight-key="rel:realizes"] .ui-rel-target')
      .first()
      .click();
    await expect(inspector.locator('[data-highlight-key="type"]')).toContainText('Goal');

    await backBtn.click();
    await expect(inspector.getByLabel('Node title')).toHaveValue('realizes');
    await expect(inspector.locator('[data-highlight-key="type"]')).toContainText('RelationType');

    await backBtn.click();
    await expect(reifiedCard).toBeVisible();

    await backBtn.click();
    await expect(inspector.getByLabel('Node title')).toHaveValue('Kolko v2.0');
    await expect(inspector.locator('.ui-nav-strip')).toHaveCount(0);
  });

  await test.step('1a. Loose node projects into virtual Orphans (1) and promotes to Root Index', async () => {
    await openCommandPalette(studio);
    await studio.locator('.cp-item').filter({ hasText: '+ Create New Node' }).click();
    await studio.locator('#cp-create-title').fill('Loose draft');
    await studio.getByRole('button', { name: 'Create Node' }).click();

    const orphansHeader = outliner.locator('.og-orphans-header');
    await expect(orphansHeader).toBeVisible();
    await expect(orphansHeader).toContainText('Orphans');
    await expect(orphansHeader).toContainText('(1)');

    const rootIndexCheckbox = inspector.getByRole('checkbox', { name: 'Root Index' });
    await expect(rootIndexCheckbox).not.toBeChecked();
    await rootIndexCheckbox.click();
    await expect(rootIndexCheckbox).toBeChecked();
    await expect(orphansHeader).toHaveCount(0);
    await expect(outliner.locator('.og-title--root', { hasText: 'Loose draft' })).toBeVisible();
  });

  await test.step('1b. Create named checkpoint in separate Execution Runner', async () => {
    await outliner.locator('.og-row').filter({ hasText: 'Kolko v2.0' }).first().click();
    await inspector.getByRole('button', { name: 'Open in Execution Runner' }).click();

    const runner = studio.getByRole('dialog', { name: 'Execution Runner' });
    await expect(runner).toBeVisible();
    await runner.getByRole('button', { name: 'Checkpoints & History' }).click();
    await runner.getByPlaceholder('Checkpoint name').fill(CHECKPOINT_NAME);
    await runner.getByRole('button', { name: 'Save Checkpoint' }).click();

    const cpRow = runner.locator('.er-list-row').filter({ hasText: CHECKPOINT_NAME });
    await expect(cpRow.getByRole('button', { name: 'Restore' })).toBeVisible();

    await studio.keyboard.press('Escape');
    await expect(runner).toHaveCount(0);
  });

  await test.step('1c. Edit WORKSPACE_BANNER template and lossless RenameSymbol on formatHeaderTitle', async () => {
    await searchAndInspect(studio, 'WORKSPACE_BANNER');
    await expect(inspector.getByLabel('Node title')).toHaveValue('WORKSPACE_BANNER');
    const templateGroup = inspector.locator('[data-highlight-key="prop:template"]');
    const templateInput = templateGroup.locator('textarea');
    await expect(templateInput).toHaveValue(`export const WORKSPACE_BANNER = '${ORIGINAL_HEADER}';`);
    await templateInput.fill(`export const WORKSPACE_BANNER = '${EDITED_HEADER}';`);
    await templateGroup.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(toast).toContainText('UpdatePayload saved');

    await searchAndInspect(studio, 'formatHeaderTitle');
    const symbolInput = inspector.getByLabel('Symbol name');
    await expect(symbolInput).toHaveValue('formatHeaderTitle');
    await symbolInput.fill('formatStudioHeader');
    await inspector
      .locator('[data-highlight-key="prop:symbolName"]')
      .getByRole('button', { name: 'Rename', exact: true })
      .click();
    await expect(toast).toContainText('RenameSymbol saved');
  });

  await test.step('1d. Export Preview verifies clean rename and zero Kolko metadata comments', async () => {
    await studio.locator('.vs-op-badge').click();
    const runner = studio.getByRole('dialog', { name: 'Execution Runner' });
    await expect(runner).toBeVisible();
    await runner.getByRole('button', { name: 'Export Preview' }).click();

    const appFile = runner.getByRole('option', { name: 'src/App.tsx', exact: true });
    await expect(appFile).toBeVisible();
    await appFile.click();

    const code = runner.locator('.er-preview-code');
    await expect(code).toContainText("import { formatOpBadge, formatStudioHeader } from './branding';");
    await expect(code).toContainText('{formatStudioHeader()}');
    await expect(code).not.toContainText('formatHeaderTitle');
    await expect(code).not.toContainText('{{ref:');
    await expect(code).not.toContainText('@kolko');
    await expect(code).not.toContainText('kolko:');
  });

  await test.step('1e. Build & Reload Self (v2) applies live header edit', async () => {
    await runRebuildAndReload(studio, EDITED_HEADER);
  });

  await test.step('1f. Restore e2e-baseline checkpoint and rebuild cleanly to original header', async () => {
    await studio.locator('.vs-op-badge').click();
    const runner = studio.getByRole('dialog', { name: 'Execution Runner' });
    await expect(runner).toBeVisible();

    const restoreBtn = runner
      .locator('.er-list-row')
      .filter({ hasText: CHECKPOINT_NAME })
      .getByRole('button', { name: 'Restore' });
    await expect(restoreBtn).toBeVisible();

    studio.once('dialog', (dialog) => dialog.accept());
    await restoreBtn.click();
    await expect(toast).toContainText('Checkpoint restored');

    await runRebuildAndReload(studio, ORIGINAL_HEADER);
  });

  await test.step('1g. Return to v1 Cradle and stop v2 cleanly', async () => {
    expect(studioErrors).toEqual([]);
    await page.bringToFront();
    await cradle.getByRole('button', { name: 'Stop v2' }).click();
    await expect(cradleStatus).toHaveText('Stopped');
    await expect(cradle.getByRole('alert')).toHaveCount(0);
    await expect(openLink).toHaveCount(0);
  });
});
