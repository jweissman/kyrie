import type { CDPSession, Page } from 'playwright-core';

type Node = Awaited<ReturnType<typeof HallLateNames.profile>>['nodes'][number];
interface Took { own: number; whole: number }

// Which of the page's functions take the most of its time, by their names (scripts/survival/hall-late.ts --names): what
// each takes itself, and with all that it calls, in hundredths of the time that it was watched.
export class HallLateNames {
  private static readonly many = { own: 24, whole: 60 } as const;
  static async profile(to: CDPSession, ms: number, page: Page) {
    await to.send('Profiler.enable');
    await to.send('Profiler.start');
    await page.waitForTimeout(ms);
    return (await to.send('Profiler.stop')).profile;
  }
  static async told(page: Page, ms: number): Promise<void> {
    const { nodes, samples = [], timeDeltas = [] } = await this.profile(
      await page.context().newCDPSession(page), ms, page);
    const own = new Map<number, number>(), by = new Map<string, Took>();
    for (const [i, id] of samples.entries()) { own.set(id, (own.get(id) ?? 0) + timeDeltas[i]! / 1000); }
    this.goes(nodes[0]!.id, { all: new Map(nodes.map(n => [n.id, n])), own, by }, new Set());
    for (const which of ['own', 'whole'] as const) {
      console.table([...by].sort((a, b) => b[1][which] - a[1][which]).slice(0, this.many[which]).map(([name, took]) =>
        ({ name, own: this.part(took.own, ms), 'with all it calls': this.part(took.whole, ms) })));
    }
  }
  private static part(took: number, ms: number): string { return (100 * took / ms).toFixed(1); }
  // Down from one: a name that is over itself is counted with all it calls but once.
  private static goes(id: number, to: { all: ReadonlyMap<number, Node>; own: ReadonlyMap<number, number>;
    by: Map<string, Took> }, over: ReadonlySet<string>): number {
    const { callFrame: { functionName, lineNumber }, children = [] } = to.all.get(id)!, took = to.own.get(id) ?? 0;
    const name = `${functionName || 'unnamed'}:${lineNumber}`, under = new Set([...over, name]);
    const whole = children.reduce((n, c) => n + this.goes(c, to, under), took), one = to.by.get(name);
    to.by.set(name, { own: (one?.own ?? 0) + took, whole: (one?.whole ?? 0) + (over.has(name) ? 0 : whole) });
    return whole;
  }
}
