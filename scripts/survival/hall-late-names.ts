import type { CDPSession, Page } from 'playwright-core';

type Node = Awaited<ReturnType<typeof HallLateNames.profile>>['nodes'][number];
interface Made { callFrame: Node['callFrame']; selfSize: number; children: Made[] }
// A function as it was called from one place: what it took itself, and with all that it calls, in milliseconds.
interface Took { name: string; own: number; whole: number; calls: Took[] }

// Which of the page's functions take the most of its time, by their names (scripts/survival/hall-late.ts --names): what
// each takes itself; and the tree of what calls what, all in hundredths of the time that it was watched.
export class HallLateNames {
  private static readonly many = 24;
  // Nothing is shown of the tree that is less than this.
  private static readonly least = 0.7;
  static async profile(to: CDPSession, ms: number, page: Page) {
    await to.send('Profiler.enable');
    await to.send('HeapProfiler.startSampling', { samplingInterval: 16384, includeObjectsCollectedByMajorGC: true,
      includeObjectsCollectedByMinorGC: true });
    await to.send('Profiler.start');
    await page.waitForTimeout(ms);
    const { profile } = await to.send('Profiler.stop');
    this.wastes((await to.send('HeapProfiler.stopSampling')).profile.head, ms);
    return profile;
  }
  // Which of them make the most that is thrown away again, in megabytes a second: it is for that that a frame now and
  // then stands still.
  private static wastes(head: Made, ms: number): void {
    const by: Record<string, number> = {}, all = [head];
    for (const { callFrame, selfSize, children } of all) {
      const name = this.name(callFrame);
      by[name] = (by[name] ?? 0) + selfSize;
      for (const one of children) { all.push(one); }
    }
    const each = (1e6 * ms) / 1000, whole = Object.values(by).reduce((a, b) => a + b, 0);
    console.log('MB a second', (whole / each).toFixed(1));
    for (const [name, size] of Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, this.many)) {
      console.log((size / each).toFixed(1).padStart(6), name);
    }
  }
  static async told(page: Page, ms: number): Promise<void> {
    const { nodes, samples = [], timeDeltas = [] } = await this.profile(
      await page.context().newCDPSession(page), ms, page);
    const own = new Map<number, number>(), by: Record<string, number> = {};
    for (const [i, id] of samples.entries()) { own.set(id, (own.get(id) ?? 0) + timeDeltas[i]! / 1000); }
    for (const { id, callFrame } of nodes) {
      const name = this.name(callFrame);
      by[name] = (by[name] ?? 0) + (own.get(id) ?? 0);
    }
    const dearest = Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, this.many);
    for (const [name, took] of dearest) { console.log(this.part(took, ms).padStart(6), name); }
    this.shows(this.tree([nodes[0]!], new Map(nodes.map(n => [n.id, n])), own)[0]!, ms);
  }
  private static name({ functionName, lineNumber }: Node['callFrame']): string {
    return `${functionName || 'unnamed'}:${lineNumber}`;
  }
  private static part(took: number, ms: number): string { return (100 * took / ms).toFixed(1); }
  // Those of one name that are called from the same place are one.
  private static tree(nodes: readonly Node[], all: ReadonlyMap<number, Node>,
    own: ReadonlyMap<number, number>): Took[] {
    return [...Map.groupBy(nodes, n => this.name(n.callFrame))].map(([name, those]) => {
      const calls = this.tree(those.flatMap(n => n.children ?? []).map(id => all.get(id)!), all, own);
      const took = those.reduce((n, { id }) => n + (own.get(id) ?? 0), 0);
      return { name, own: took, whole: calls.reduce((n, c) => n + c.whole, took), calls };
    }).sort((a, b) => b.whole - a.whole);
  }
  private static shows({ name, own, whole, calls }: Took, ms: number, deep = 0): void {
    if (100 * whole / ms < this.least) { return; }
    console.log(`${'  '.repeat(deep)}${this.part(whole, ms)} ${name} (${this.part(own, ms)})`);
    for (const one of calls) { this.shows(one, ms, deep + 1); }
  }
}
