import type { Page } from 'playwright-core';

// A life begun from creation as it stands: Set out now at the page's foot, unfolded first on the page that is its
// question and its cards alone (CreationStep.fold, OR-13304), as a player finds it there. Every step after that one
// has it in the open.
export class SetOut {
  static async now(page: Page) {
    const start = page.locator('[data-action="start"]');
    const folded = page.locator('[data-action="step-fold"][aria-expanded="false"]');
    await start.or(folded).first().waitFor({ timeout: 120000 });
    if (await folded.count()) { await folded.click(); }
    await start.click();
  }
}
