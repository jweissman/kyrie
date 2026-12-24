import type { Browser } from 'playwright-core';
import { SteadyReckoning } from '../../scripts/quality/steady-reckoning';

// How fast the machine under a browser is, read in the browser itself: the fixed reckoning the start is read over
// (SteadyReckoning, which no change to the game makes quicker or slower), worked in a page with nothing else on it.
// CI's runners differ by half as much again and more (test/input-answered-browser's median act, 126 to 202 ms over
// 25 nights' runs of 28 December), so a time held to a target there is said with its runner's own speed beside it.
export class RunnerSpeed {
  // What the page is given: the reckoning's own text, one run warm and its median said in ms, as SteadyReckoning.read
  // says it. The method's text is one of an object, as it is one of a class.
  static readonly script = `(() => {
    const steady = { rows: ${SteadyReckoning.rows}, ${SteadyReckoning.worked.toString()} };
    for (let i = 0; i < ${SteadyReckoning.runs}; i++) { steady.worked(); }
    const times = Array.from({ length: ${SteadyReckoning.runs} }, () => {
      const t = performance.now(); steady.worked(); return performance.now() - t; });
    return times.sort((a, b) => a - b)[${Math.floor(SteadyReckoning.runs / 2)}];
  })()`;
  // What it reads on the runners CI usually gives: 13.9 to 14.1 ms over four readings (nightly 51451876428, job
  // 158995116314, 28 December), where the median act of the feel settles in 127 and 161 ms.
  static readonly usual = 14;
  // A time as it would have been on a usual runner. Only a slower one is read out, by the quicker of its readings (a
  // reading taken while something else had the machine would forgive too much); on a quicker one, a time is as it was.
  static steadied(ms: number, readings: readonly number[]): number {
    return Math.round(ms / Math.max(1, Math.min(...readings) / this.usual));
  }
  static async read(browser: Browser): Promise<number> {
    const page = await browser.newPage();
    try { return Math.round(await page.evaluate<number>(this.script) * 100) / 100; } finally { await page.close(); }
  }
}
