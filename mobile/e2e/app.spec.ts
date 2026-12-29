import { expect, test } from '@playwright/test';
import { MILL_OUT_GAME, OPENING, PROTECTED_REMOVAL } from '../../e2e/scripted-game';
import { button, expectReachable, playAll, point, shot } from './taps';

test('a whole game, from the home screen to a win and another game', async ({ page }) => {
  await page.goto('/');
  await expectReachable(page);
  await shot(page, 'home');
  await button(page, 'Play here').click();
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

test('a game survives closing the app, and a new one does not lose it early', async ({
  page,
}) => {
  await page.goto('/');
  await button(page, 'Play here').click();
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
  await button(page, 'Play here').click();
  await point(page, 0).click();
  await button(page, 'Undo').click();
  await button(page, 'Home').click();
  await expect(button(page, 'Play here')).toBeVisible();
});

test('undoing a capture does not flash the mill again', async ({ page }) => {
  await page.goto('/');
  await button(page, 'Play here').click();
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
  await button(page, 'Play here').click();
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
  await button(page, 'Play here').click();
  await playAll(page, PROTECTED_REMOVAL);
  await expect(page.locator('[data-removable]')).toHaveCount(1);
  await point(page, 0).click();
  await expect(page.getByTestId('turn')).toHaveText('Cream takes a piece');
});

test('resigning and agreeing a draw both ask first', async ({ page }) => {
  await page.goto('/');
  await button(page, 'Play here').click();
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
  await expect(button(page, 'Play here')).toBeVisible();
});

test('settings are kept, and dark is a real theme', async ({ page }) => {
  await page.goto('/');
  await button(page, 'Settings').click();
  const overhang = await page
    .locator('.panel')
    .evaluate((panel) => panel.scrollWidth - panel.clientWidth);
  expect(overhang).toBe(0);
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
  await button(page, 'Play here').click();
  await playAll(page, OPENING);
  await page.waitForTimeout(900);
  await shot(page, 'dark-mill');
});

test('playing on one phone never uses the internet', async ({ page, baseURL }) => {
  const outside: string[] = [];
  page.on('request', (r) => {
    const { origin, pathname } = new URL(r.url());
    if (origin !== baseURL || pathname.startsWith('/api')) outside.push(r.url());
  });
  await page.goto('/');
  await button(page, 'Play here').click();
  await playAll(page, OPENING);
  expect(outside).toEqual([]);
});
