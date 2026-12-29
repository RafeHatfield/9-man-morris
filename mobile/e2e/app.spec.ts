import { expect, test, type Page } from '@playwright/test';
import type { Action } from '../../src/lib/engine';
import { MILL_OUT_GAME, OPENING, PROTECTED_REMOVAL } from '../../e2e/scripted-game';

const point = (page: Page, i: number) => page.locator(`[data-point="${i}"]`);
const button = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true });

async function playAll(page: Page, actions: readonly Action[]) {
  for (const a of actions) {
    if (a.type === 'move') {
      await point(page, a.from).click();
      await expect(point(page, a.from)).toHaveAttribute('aria-pressed', 'true');
      await point(page, a.to).click();
    } else if (a.type === 'place' || a.type === 'remove') {
      await point(page, a.point).click();
    }
  }
}

function shot(page: Page, name: string) {
  const { width } = page.viewportSize() ?? { width: 0 };
  return page.screenshot({ path: `screenshots/${width}-${name}.png` });
}

/** Everything a thumb has to hit is on screen, and at least 44 pt each way. */
async function expectReachable(page: Page) {
  const screen = page.viewportSize() ?? { width: 0, height: 0 };
  for (const target of await page.getByRole('button').all()) {
    const box = await target.boundingBox();
    if (box === null) throw new Error('a button has no box');
    const name = await target.getAttribute('aria-label');
    expect(box.width, `${name} width`).toBeGreaterThanOrEqual(44);
    expect(box.height, `${name} height`).toBeGreaterThanOrEqual(44);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(screen.width);
    expect(box.y + box.height).toBeLessThanOrEqual(screen.height);
  }
}

test('a whole game, from the home screen to a win and another game', async ({ page }) => {
  await page.goto('/');
  await expectReachable(page);
  await shot(page, 'home');
  await button(page, 'Play').click();
  await expect(page.getByTestId('turn')).toHaveText('Cream to place');
  await expectReachable(page);

  await playAll(page, OPENING);
  await expect(page.getByTestId('turn')).toHaveText('Cream takes a piece');
  await page.waitForTimeout(900);
  await shot(page, 'mill');

  const slides = MILL_OUT_GAME.findIndex((a) => a.type === 'move');
  await playAll(page, MILL_OUT_GAME.slice(OPENING.length, slides + 3));
  await expect(page.getByTestId('turn')).toHaveText('Cream to move');
  await point(page, 23).click();
  await page.waitForTimeout(400);
  await shot(page, 'moving');
  await point(page, 23).click();

  await playAll(page, MILL_OUT_GAME.slice(slides + 3));
  const result = page.getByRole('dialog', { name: 'Cream wins.' });
  await expect(result.getByTestId('reason')).toHaveText('Green is down to two pieces.');
  await page.waitForTimeout(1500);
  await shot(page, 'win');

  await button(page, 'Play again').click();
  await expect(page.getByTestId('turn')).toHaveText('Cream to place');
  await expect(page.locator('.board .piece')).toHaveCount(0);
});

test('a game survives closing the app, and a new one does not lose it early', async ({ page }) => {
  await page.goto('/');
  await button(page, 'Play').click();
  await playAll(page, OPENING);
  await page.reload();
  await shot(page, 'home-continue');
  await expectReachable(page);

  // Opened by mistake: nothing played, so the old game is still there.
  await button(page, 'New game').click();
  await button(page, 'Home').click();
  await button(page, 'Continue').click();
  await expect(page.getByTestId('turn')).toHaveText('Cream takes a piece');

  await button(page, 'Undo').click();
  await expect(page.getByTestId('turn')).toHaveText('Cream to place');
  await expect(page.getByTestId('tray-W')).toContainText('5 to place');
});

test('a game undone to an empty board is not offered again', async ({ page }) => {
  await page.goto('/');
  await button(page, 'Play').click();
  await point(page, 0).click();
  await button(page, 'Undo').click();
  await button(page, 'Home').click();
  await expect(button(page, 'Play')).toBeVisible();
});

test('undoing a capture does not flash the mill again', async ({ page }) => {
  await page.goto('/');
  await button(page, 'Play').click();
  await playAll(page, OPENING);
  await expect(page.locator('.mill-glow')).toHaveCount(3);
  await point(page, 20).click();
  await button(page, 'Undo').click();
  await expect(page.getByTestId('turn')).toHaveText('Cream takes a piece');
  await expect(page.locator('.mill-glow')).toHaveCount(0);
});

test('a double tap does not reach the screen that opens under it', async ({ page }) => {
  /** Two real taps on the same spot, as an impatient thumb makes them. */
  async function doubleTap(name: string, below = 0) {
    const box = await button(page, name).boundingBox();
    if (box === null) throw new Error(`${name} has no box`);
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2 + below];
    await page.touchscreen.tap(x, y);
    await page.waitForTimeout(150);
    await page.touchscreen.tap(x, y);
  }

  await page.goto('/');
  await button(page, 'Play').click();
  await playAll(page, OPENING);
  await button(page, 'Home').click();
  await doubleTap('New game');
  await page.waitForTimeout(500);
  await expect(page.locator('.board .piece')).toHaveCount(0);
  await button(page, 'Home').click();
  await button(page, 'Continue').click();
  await expect(page.locator('.board .piece')).toHaveCount(OPENING.length);

  await button(page, 'End game').click();
  await page.waitForTimeout(400);
  await doubleTap('Cream resigns', 20);
  await expect(page.getByRole('dialog', { name: 'Green wins.' })).toBeVisible();
  await expect(button(page, 'Play again')).toBeVisible();
});

test('only pieces outside a mill can be taken', async ({ page }) => {
  await page.goto('/');
  await button(page, 'Play').click();
  await playAll(page, PROTECTED_REMOVAL);
  await expect(page.locator('[data-removable]')).toHaveCount(1);
  await point(page, 0).click();
  await expect(page.getByTestId('turn')).toHaveText('Cream takes a piece');
});

test('resigning and agreeing a draw both ask first', async ({ page }) => {
  await page.goto('/');
  await button(page, 'Play').click();
  await button(page, 'End game').click();
  await button(page, 'Done').click();
  await expect(page.getByTestId('turn')).toHaveText('Cream to place');

  await button(page, 'End game').click();
  await button(page, 'Cream resigns').click();
  await expect(page.getByRole('dialog', { name: 'Green wins.' })).toBeVisible();
  await button(page, 'Play again').click();

  await button(page, 'End game').click();
  await button(page, 'Agree a draw').click();
  await expect(page.getByRole('dialog', { name: 'A draw.' })).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Home' }).click();
  await expect(button(page, 'Play')).toBeVisible();
});

test('settings are kept, and dark is a real theme', async ({ page }) => {
  await page.goto('/');
  await button(page, 'Settings').click();
  const panel = await page.locator('.panel').boundingBox();
  const dark = await page.getByRole('radio', { name: 'Dark' }).boundingBox();
  if (panel === null || dark === null) throw new Error('settings are not shown');
  expect(dark.x + dark.width).toBeLessThanOrEqual(panel.x + panel.width);
  await page.getByRole('radio', { name: 'Dark' }).check();
  await page.getByRole('switch', { name: 'Sounds' }).uncheck();
  await page.waitForTimeout(400);
  await shot(page, 'dark-settings');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await button(page, 'Settings').click();
  await expect(page.getByRole('switch', { name: 'Sounds' })).not.toBeChecked();
  await expect(page.getByRole('switch', { name: 'Haptics' })).toBeChecked();
  await button(page, 'Done').click();
  await shot(page, 'dark-home');
  await button(page, 'Rules').click();
  await page.waitForTimeout(400);
  await shot(page, 'dark-rules');
  await button(page, 'Done').click();
  await button(page, 'Play').click();
  await playAll(page, OPENING);
  await page.waitForTimeout(900);
  await shot(page, 'dark-mill');
});

test('nothing leaves the phone', async ({ page, baseURL }) => {
  const outside: string[] = [];
  page.on('request', (r) => {
    if (!r.url().startsWith(baseURL ?? '')) outside.push(r.url());
  });
  await page.goto('/');
  await button(page, 'Play').click();
  await playAll(page, OPENING);
  expect(outside).toEqual([]);
});
