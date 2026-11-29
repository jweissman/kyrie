/// <reference lib="dom" />
import { chromium, type Page } from 'playwright-core';
import { join, resolve } from 'node:path';
import { MonoDriver } from './mono-driver';

// Opens the built Mono client in a real browser for tests and recorders. Requires `bun run web:build` and a
// Playwright Chromium (KYRIE_CHROMIUM may name the executable).
export class MonoBrowser {
  static async launch(args: string[] = []) {
    const path = process.env.KYRIE_CHROMIUM;
    return chromium.launch({ ...path ? { executablePath: path } : {}, args });
  }
  static async page(browser: Awaited<ReturnType<typeof MonoBrowser.launch>>, size: { width: number; height: number },
    options: { site?: string; pointer?: boolean; query: string; reduced?: boolean }) {
    const page = await browser.newPage({ viewport: size, ...(options.pointer ? { hasTouch: true } : {}),
      ...(options.reduced ? { reducedMotion: 'reduce' as const } : {}) });
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(`file://${join(options.site ?? resolve(import.meta.dir, '../../out/site'), 'mono.html')}`
      + MonoBrowser.dressed(options.query));
    await page.evaluate(() => { try { localStorage.clear(); } catch { /* file:// may refuse storage */ } });
    await page.reload();
    return { page, errors, driver: new MonoDriver(page, options.pointer) };
  }
  // The address with the painted page asked for, where it asks for no rendering: the Spectrum is the default (the
  // owner, 29 November), and these specs test the painted dress.
  static dressed(query: string): string {
    if (/[?&]render=/.test(query)) { return query; }
    return query ? `${query}&render=painted` : '?render=painted';
  }
  static async metrics(page: Page) {
    return page.evaluate(() => {
      const doc = document.documentElement;
      const panes = Array.from(document.querySelectorAll('.pane')).map(p => p.getBoundingClientRect());
      const area = panes.reduce((sum, r) => sum + r.width * r.height, 0);
      return { scroll: doc.scrollHeight > innerHeight || doc.scrollWidth > innerWidth,
        paneCoverage: Math.round((area / (innerWidth * innerHeight)) * 100),
        visibleRows: document.querySelectorAll('.row').length, words: document.body.innerText.split(/\s+/).length };
    });
  }
}
