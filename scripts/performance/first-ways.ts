#!/usr/bin/env bun
// A new life's first ways by layer (OR-5260): the worker's own host (EngineGuard, with the worker's installs), a1's
// life set out as the page sets it out, then ten ways (each to a place not yet come to where there is one), then
// the same ways taken again in the same life (warm: each place come to before) and, in a second life of the same
// process, the same walk once more (the rules warm, the places new to that life). Per act: the host's handling and the
// frame's engine, screen and narrative times, and whether its place was come to before in this life.
//   scripts/machine/heavy.sh bun scripts/performance/first-ways.ts [--world a1] [--ways 10] [--json] [--wait]
// --rapid: nothing taken up between frames (a hand pressing on at once).
// --wait: the first act a `wait`, not a way (the first watch alone); --stages: each act's stages (Costs).
import '../../src/canon/setting-install';
import '../../src/paintings/presentation-install';
import { EngineGuard } from '../../web/engine/engine-guard';
import type { Frame } from '../../src/creation/protocol';
import { Costs } from '../../src/costs';
import { EngineTakeUp } from '../../web/engine/engine-take-up';

interface Timed { life: number; act: string; place: string; again: boolean; handled: number; engine: number;
  screen: number; narrative: number; stages: string }
class FirstWays {
  static arg(name: string, otherwise: string): string {
    const i = process.argv.indexOf(`--${name}`);
    return i > 0 ? process.argv[i + 1] ?? otherwise : otherwise;
  }
  // The ways a frame offers (a row whose id is `exit:`, as the page's data-act), by their commands, in the order its
  // question holds them.
  static ways(frame: Frame): string[] {
    const seen = new Set<string>();
    // The rows shown first, then the ways the page draws under its Go… lens (More), as a player opens it.
    this.walk(frame.question?.place, seen); this.walk(frame.question?.ways, seen);
    return [...seen];
  }
  private static walk(x: unknown, seen: Set<string>): void {
    if (Array.isArray(x)) { for (const y of x) { this.walk(y, seen); } return; }
    if (!x || typeof x !== 'object') { return; }
    const row = x as { id?: unknown; command?: unknown };
    if (typeof row.id === 'string' && row.id.startsWith('exit:') && typeof row.command === 'string') {
      seen.add(row.command);
    }
    for (const y of Object.values(x)) { this.walk(y, seen); }
  }
  // A way to a place not yet come to in this life, where there is one (each new place's first visit read), else the
  // first: a way's command names where it goes last (go(passage, place)).
  static onward(ways: string[], seen: Set<string>): string | undefined {
    return ways.find(w => !seen.has(/,\s*([^,)]+)\)$/.exec(w)?.[1] ?? /^travel:(.*)$/.exec(w)?.[1] ?? ''))
      ?? ways[0];
  }
  // The keep and the reckoning ahead the host starts after a frame, let run, so that an act is never timed behind them.
  static async idle(host: EngineGuard): Promise<void> {
    for (let i = 0; i < 40; i++) { await new Promise(r => setTimeout(r, 25)); }
    await host.handle({ kind: 'idle' } as never);
  }
  static last?: Frame;
  static async act(host: EngineGuard, life: number, command: string, seen: Set<string>): Promise<Timed> {
    // A way across the hex is a journey (travel:<place>), asked as the page asks it; any other, performed.
    const asked = command.startsWith('travel:') ? { kind: 'travel' as const, destination: command.slice(7) }
      : { kind: 'perform' as const, command };
    const mark = Costs.mark(), t0 = performance.now(), frame = await host.handle(asked) as Frame;
    const handled = performance.now() - t0, stages = Costs.said(Costs.since(mark)), place = frame.screen.place.id;
    const again = seen.has(place);
    seen.add(place); this.last = frame;
    await this.idle(host);
    const t = frame.timing!;
    return { life, act: command, place, again, handled: Math.round(handled), engine: t.engine, screen: t.screen,
      narrative: t.narrative, stages };
  }
  static async life({ world, n, life, wait, walk }: { world: string; n: number; life: number; wait: boolean;
    walk?: string[] }) {
    const host = new EngineGuard(() => undefined), timed: Timed[] = [];
    await host.handle({ kind: 'world', seed: world });
    await host.handle({ kind: 'creation' });
    const t0 = performance.now();
    let frame = await host.handle({ kind: 'set-out' }) as Frame;
    const start = performance.now() - t0, seen = new Set([frame.screen.place.id]);
    await this.idle(host);
    if (wait) { timed.push(await this.act(host, life, 'wait', seen)); }
    const taken: string[] = [];
    for (let i = 0; i < n; i++) {
      const way = walk?.[i] ?? this.onward(this.ways(frame), seen);
      if (!way) { break; }
      timed.push(await this.act(host, life, way, seen)); taken.push(way); frame = this.last!;
    }
    return { start: Math.round(start), timed, taken, host };
  }
  static said(t: Timed): string {
    return `${t.life} ${t.again ? 'warm' : 'cold'} ${t.act.slice(0, 44).padEnd(44)} handled ${String(t.handled).padStart(4)}`
      + ` engine ${String(t.engine).padStart(4)} screen ${String(t.screen).padStart(4)} narrative ${String(t.narrative).padStart(4)}`
      + (process.argv.includes('--stages') ? `\n    ${t.stages}` : '');
  }
  private static median(xs: number[]): number {
    return xs.length ? [...xs].sort((a, b) => a - b)[Math.floor((xs.length - 1) / 2)]! : 0;
  }
  private static parts(xs: Timed[]) {
    return { n: xs.length, handled: this.median(xs.map(t => t.handled)), engine: this.median(xs.map(t => t.engine)),
      screen: this.median(xs.map(t => t.screen)), narrative: this.median(xs.map(t => t.narrative)) };
  }
  static summary(ts: Timed[]) {
    return { cold: this.parts(ts.filter(t => !t.again)), warm: this.parts(ts.filter(t => t.again)) };
  }
  static async main() {
    // --rapid: a hand that presses at once, nothing held back taken up between frames (OR-6681).
    if (process.argv.includes('--rapid')) { EngineTakeUp.grace = 1e9; }
    const world = this.arg('world', 'a1'), n = Number(this.arg('ways', '10')), wait = process.argv.includes('--wait');
    const one = await this.life({ world, n, life: 1, wait });
    // The same ways back and forth again in the same life: each place come to before.
    const back: Timed[] = [];
    const seen = new Set(one.timed.map(t => t.place));
    for (const way of one.taken) {
      const offered = this.ways(this.last!);
      const go = offered.includes(way) ? way : offered[0];
      if (!go) { break; }
      back.push(await this.act(one.host, 1, go, seen));
    }
    const two = await this.life({ world, n, life: 2, wait, walk: one.taken });
    const all = [...one.timed, ...back, ...two.timed];
    if (process.argv.includes('--json')) {
      console.log(JSON.stringify({ world, start: [one.start, two.start], acts: all, summary: this.summary(all) }));
      return;
    }
    console.log(`start: life 1 ${one.start} ms, life 2 ${two.start} ms`);
    for (const t of all) { console.log(this.said(t)); }
    const s = this.summary(all), firstWay = one.timed.find(t => t.act.startsWith('exit:'));
    console.log(`median cold ${JSON.stringify(s.cold)}\nmedian warm ${JSON.stringify(s.warm)}`);
    if (firstWay) { console.log(`FIRST-WAY ${JSON.stringify(firstWay)}`); }
  }
}
await FirstWays.main();
process.exit(0);
