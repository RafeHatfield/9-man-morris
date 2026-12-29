import { expect, type Locator, type Page } from '@playwright/test';
import type { Action } from '../../src/lib/engine';

export const point = (page: Page, i: number) => page.locator(`[data-point="${i}"]`);

export const button = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true });

export async function playAll(page: Page, actions: readonly Action[]) {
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

export function shot(page: Page, name: string) {
  const { width } = page.viewportSize() ?? { width: 0 };
  return page.screenshot({ path: `screenshots/${width}-${name}.png` });
}

/** Everything a thumb has to hit is on screen, and at least 44 pt each way. */
export async function expectReachable(within: Page | Locator) {
  const page = 'page' in within ? within.page() : within;
  const screen = page.viewportSize() ?? { width: 0, height: 0 };
  for (const target of await within.getByRole('button').all()) {
    const box = await target.boundingBox();
    if (box === null) throw new Error('a button has no box');
    const name = (await target.getAttribute('aria-label')) ?? (await target.innerText());
    expect(box.width, `${name} width`).toBeGreaterThanOrEqual(44);
    expect(box.height, `${name} height`).toBeGreaterThanOrEqual(44);
    expect(box.x, `${name} left`).toBeGreaterThanOrEqual(0);
    expect(box.y, `${name} top`).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width, `${name} right`).toBeLessThanOrEqual(screen.width);
    expect(box.y + box.height, `${name} bottom`).toBeLessThanOrEqual(screen.height);
  }
}
