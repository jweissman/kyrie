#!/usr/bin/env bun
// The deployed page's smoke (pages.yml, after each deploy;
// doc/architecture/rca/2026-11-30-ambiguous-command.md (archived: docs-compact-2026-12-28)): opens /health
// (health.html) in Chromium, which plays a short seeded walk live in the browser and says what is true of the build
// (its commit and stamp, the start, a decision's time, the engine's census), and fails on red: anything the engine
// caught, pruned or told apart, an error, or no verdict within its time. Nothing leaves the browser: the verdict is
// read from the page (data-health) and printed here.
//   bun scripts/health-smoke.ts <url of health.html | path to a built site's health.html> [--timeout ms]
import { chromium } from 'playwright-core';
import { resolve } from 'node:path';

export class HealthSmoke {
  static async main(args: string[]): Promise<number> {
    const at = args.find(a => !a.startsWith('--')), i = args.indexOf('--timeout');
    if (!at) { console.error('usage: bun scripts/health-smoke.ts <health.html url or path>'); return 2; }
    const url = /^https?:|^file:/.test(at) ? at : `file://${resolve(at)}`, timeout = i >= 0 ? Number(args[i + 1]) : 240000;
    const path = process.env.KYRIE_CHROMIUM, browser = await chromium.launch(path ? { executablePath: path } : {});
    try {
      const page = await browser.newPage(), errors: string[] = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.goto(url);
      await page.waitForSelector('body[data-health]', { timeout });
      const verdict = await page.getAttribute('body', 'data-health');
      console.log(await page.textContent('#health h1'));
      for (const row of await page.$$eval('#health tr', trs => trs.map(tr => [...tr.querySelectorAll('td')]
        .map(td => td.textContent ?? '').join(': ')))) { console.log(row); }
      if (errors.length) { console.error(`page errors: ${errors.join('; ')}`); }
      console.log(`health: ${verdict}`);
      return verdict === 'ok' && !errors.length ? 0 : 1;
    } finally { await browser.close(); }
  }
}

if (import.meta.main) { process.exit(await HealthSmoke.main(process.argv.slice(2))); }
