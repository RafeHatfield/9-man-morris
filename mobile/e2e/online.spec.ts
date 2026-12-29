/** Two phones, one real web game server (see `playwright.config.ts`). */

import { expect, test, type Browser, type Page } from '@playwright/test';
import type { Action } from '../../src/lib/engine';
import { MILL_OUT_GAME, OPENING } from '../../e2e/scripted-game';
import { button, expectReachable, playAll, point, shot } from './taps';

const WEB = 'http://127.0.0.1:3100';
const turn = (page: Page) => page.getByTestId('turn');
/** News from the other phone arrives by polling, at worst every five seconds. */
const NEWS = { timeout: 8_000 };

async function openLobby(page: Page) {
  await page.goto('/');
  await button(page, 'Play online').click();
}

async function start(page: Page): Promise<string> {
  await openLobby(page);
  await button(page, 'Start and invite').click();
  return page.getByTestId('code').innerText();
}

async function secondPhone(browser: Browser): Promise<Page> {
  const { viewport, hasTouch, baseURL } = test.info().project.use;
  const context = await browser.newContext({ viewport, hasTouch, baseURL });
  return context.newPage();
}

async function join(page: Page, code: string) {
  await openLobby(page);
  await page.getByLabel('Game code').fill(code);
  await button(page, 'Join').click();
}

async function seated(browser: Browser, cream: Page): Promise<Page> {
  const code = await start(cream);
  const green = await secondPhone(browser);
  await join(green, code);
  await expect(turn(cream)).toHaveText('You to place', NEWS);
  return green;
}

/** Plays a list of actions, each on the phone whose turn it is. */
async function playTogether(cream: Page, green: Page, actions: readonly Action[]) {
  let player = cream;
  for (const [i, action] of actions.entries()) {
    await expect(turn(player)).toContainText('You', NEWS);
    await playAll(player, [action]);
    // A mill keeps the turn for the capture that follows it.
    if (actions[i + 1]?.type === 'remove') {
      await expect(turn(player)).toHaveText('You take a piece');
    } else player = player === cream ? green : cream;
  }
}

test('two phones play a whole game, then a rematch with the sides swapped', async ({
  page: cream,
  browser,
}) => {
  test.setTimeout(150_000);
  await openLobby(cream);
  await expectReachable(cream);
  await shot(cream, 'lobby');
  await button(cream, 'Start and invite').click();
  const code = await cream.getByTestId('code').innerText();
  await cream.waitForTimeout(400);
  await shot(cream, 'invite');

  const green = await secondPhone(browser);
  await join(green, code);
  await expect(turn(green)).toHaveText('Cream to place');
  await expect(green.getByTestId('tray-B')).toContainText('you');

  await playTogether(cream, green, OPENING);
  await expectReachable(cream);
  await shot(cream, 'online');
  await playAll(cream, [MILL_OUT_GAME[OPENING.length]]);
  // Hand the rest to the helper from Green's turn, which comes next.
  await playTogether(green, cream, MILL_OUT_GAME.slice(OPENING.length + 1));

  await expect(cream.getByRole('dialog', { name: 'You win.' })).toBeVisible();
  await expect(green.getByRole('dialog', { name: 'Cream wins.' })).toBeVisible(NEWS);
  await button(green, 'Rematch').click();
  await expect(button(green, 'Waiting for a rematch…')).toBeDisabled();
  await button(cream, 'Accept the rematch').click(NEWS);
  await expect(turn(green)).toHaveText('You to place', NEWS);
  await expect(cream.getByTestId('tray-B')).toContainText('you');
});

test('a friend without the app plays in the web game', async ({ page, browser }) => {
  const code = await start(page);
  const web = await secondPhone(browser);
  await web.goto(`${WEB}/g/${code.replace(' ', '')}`);
  await expect(turn(page)).toHaveText('You to place', NEWS);
  await point(page, 0).click();
  await web.getByRole('button', { name: 'Point 3, empty' }).click(NEWS);
  await expect(page.locator('.board .piece')).toHaveCount(2, NEWS);
});

test('closing the app does not lose an online game', async ({ page, browser }) => {
  const green = await seated(browser, page);
  await point(page, 0).click();
  await expect(turn(page)).toHaveText('Green to place');
  await page.reload();
  await point(green, 1).click(NEWS);
  await expect(turn(green)).toHaveText('Cream to place');

  await button(page, 'Play online').click();
  await expect(page.getByRole('button', { name: /Your turn/ })).toBeVisible();
  await shot(page, 'lobby-games');
  // The list can outgrow a small screen; what is below it scrolls into reach.
  await page.getByLabel('Game code').fill('x');
  await button(page, 'Join').click();
  await expect(page.getByRole('alert')).toContainText('eight letters');
  await page.locator('.lobby').evaluate((lobby) => lobby.scrollTo(0, lobby.scrollHeight));
  await expectReachable(page.locator('form'));
  await page.getByRole('button', { name: /Your turn/ }).click();
  await expect(page.locator('.board .piece')).toHaveCount(2);
});

test('a draw is offered and accepted, and a resignation ends the next game', async ({
  page,
  browser,
}) => {
  const green = await seated(browser, page);
  await button(green, 'End game').click();
  await button(green, 'Offer a draw').click();
  await button(page, 'Accept a draw').click(NEWS);
  await expect(page.getByRole('dialog', { name: 'A draw.' })).toBeVisible();
  await button(page, 'Rematch').click();
  await button(green, 'Accept the rematch').click(NEWS);

  await expect(turn(page)).toHaveText('Cream to place', NEWS);
  await button(page, 'End game').click();
  await button(page, 'Resign').click();
  await expect(green.getByRole('dialog', { name: 'You win.' })).toBeVisible(NEWS);
});

test('a player who runs out of time loses when the other claims it', async ({
  page,
  browser,
}) => {
  // The shortest real choice is a minute; the test server allows less.
  await page.route('**/api/game', (route) =>
    route.continue({ postData: JSON.stringify({ timerMs: 4_000 }) }),
  );
  const green = await seated(browser, page);
  // Both sides show a clock; only the one to move is counting, and red near the end.
  await expect(page.getByRole('timer')).toHaveCount(2);
  await expect(page.locator('.clock-urgent')).toHaveCount(1);
  await button(green, 'Claim the win').click(NEWS);
  await expect(green.getByRole('dialog', { name: 'You win.' })).toBeVisible();
  await expect(page.getByTestId('reason')).toHaveText('Cream ran out of time.', NEWS);
});

test('joining says plainly why it did not work', async ({ page, browser }) => {
  const green = await seated(browser, page);
  await green.close();
  const code = await page.evaluate(() => localStorage.getItem('morris.online') ?? '');
  const third = await secondPhone(browser);
  await join(third, JSON.parse(code)[0]);
  await expect(third.getByRole('alert')).toHaveText('That game already has two players.');
  await join(third, 'ZZZZ ZZZZ');
  await expect(third.getByRole('alert')).toHaveText('There is no game with that code.');
  await third.context().setOffline(true);
  await button(third, 'Start and invite').click();
  await expect(third.getByRole('alert')).toContainText('can’t be reached');
});

test('a slow start does not follow the player into another game', async ({
  page,
  browser,
}) => {
  await seated(browser, page);
  await point(page, 0).click();
  await expect(turn(page)).toHaveText('Green to place');
  await button(page, 'Home').click();

  await page.route('**/api/game', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1_500));
    await route.continue();
  });
  await button(page, 'Play online').click();
  const created = page.waitForResponse('**/api/game');
  await button(page, 'Start and invite').click();
  await expect(page.locator('.room')).toBeDisabled();
  await button(page, 'Home').click();
  await button(page, 'Play here').click();
  await created;
  await page.waitForTimeout(300);
  await expect(turn(page)).toHaveText('Cream to place');
  await expect(page.getByRole('dialog')).toHaveCount(0);

  // Nothing was lost: both games are waiting in the lobby.
  await button(page, 'Home').click();
  await button(page, 'Play online').click();
  await expect(page.locator('.room')).toHaveCount(2);
});

test('a sheet left open when the game ends does not cover the rematch', async ({
  page,
  browser,
}) => {
  const green = await seated(browser, page);
  await button(page, 'End game').click();
  await button(green, 'End game').click();
  await button(green, 'Resign').click();
  await expect(page.getByRole('dialog', { name: 'You win.' })).toBeVisible(NEWS);
  await expect(page.getByRole('dialog')).toHaveCount(1);
  await button(green, 'Rematch').click();
  await button(page, 'Accept the rematch').click(NEWS);
  await expect(turn(page)).toHaveText('Cream to place');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('a rematch accepted after going home is still there', async ({ page, browser }) => {
  const green = await seated(browser, page);
  await button(green, 'End game').click();
  await button(green, 'Resign').click();
  await button(page, 'Rematch').click(NEWS);
  await expect(button(page, 'Waiting for a rematch…')).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Home' }).click();
  await button(page, 'Play online').click();
  await expect(page.locator('.room')).toContainText('Rematch offered');
  await button(green, 'Accept the rematch').click(NEWS);
  // The list keeps itself up to date.
  await expect(page.locator('.room')).toContainText('Their turn', NEWS);
});
