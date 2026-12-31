#!/usr/bin/env bun
import '../../src/boot/preload';
import { readdirSync } from 'node:fs';
import { PlayTool } from '../../src/cli/play-tool';
import { Runner } from '../../src/cli/runner';
import { Travel } from '../../src/session/travel';
import { AsMeant } from '../../test/support/as-meant';
import { GoldenWalk } from '../../test/support/golden-walk';

// Where a still turn's time goes, method by method: every static method of every class of the directories named
// wrapped, its own time (less the wrapped methods it called) and its whole time (outermost), over the golden walk's
// turns that set out on no journey. A profile, not a gate: the wrapping inflates small methods' times, more the more
// directories are wrapped. UNDER counts only what is asked within one method; BY sorts by self or whole.
//   [BY=whole] [TOP=n] [UNDER=Class.method] bun scripts/performance/self-parts.ts [dir…]
//   (default src/presentation src/ui src/frame; packages/kyr-lang/src may be named too)
type Fn = (...a: unknown[]) => unknown;
interface Tally { n: number; self: number; whole: number }
class SelfParts {
  private readonly tally = new Map<string, Tally>();
  private readonly stack: { child: number }[] = [];
  private readonly open = new Map<string, number>();
  private on = false;
  private legs = 0;
  constructor(private readonly under?: string) {}
  // Of the same arity as the method (ohm reads a semantic action's).
  private wrapped(label: string, f: Fn): Fn {
    return Object.defineProperty(this.call.bind(this, label, f), 'length', { value: f.length }) as Fn;
  }
  private call(label: string, f: Fn, ...a: unknown[]): unknown {
    if (!this.on || (this.under && label !== this.under && !this.open.get(this.under))) { return f(...a); }
    const t = performance.now(), frame = { child: 0 };
    this.stack.push(frame); this.open.set(label, (this.open.get(label) ?? 0) + 1);
    try { return f(...a); } finally {
      const ms = performance.now() - t, depth = this.open.get(label)! - 1;
      this.stack.pop(); this.open.set(label, depth);
      const c = this.tally.get(label) ?? { n: 0, self: 0, whole: 0 };
      c.n++; c.self += ms - frame.child; if (!depth) { c.whole += ms; }
      this.tally.set(label, c);
      const up = this.stack.at(-1); if (up) { up.child += ms; }
    }
  }
  private static isClass(f: unknown): boolean {
    return typeof f === 'function' && /^class\b/.test(Function.prototype.toString.call(f));
  }
  async wrap(dir: string): Promise<void> {
    for (const file of readdirSync(dir).filter(f => f.endsWith('.ts') && !/\.d(\.json)?\.ts$/.test(f))) {
      const mod = await import(`${process.cwd()}/${dir}/${file}`) as Record<string, unknown>;
      for (const [name, cls] of Object.entries(mod).filter(([, c]) => SelfParts.isClass(c))) {
        for (const key of Object.getOwnPropertyNames(cls).filter(k => !['length', 'name', 'prototype'].includes(k))) {
          const d = Object.getOwnPropertyDescriptor(cls, key)!;
          if (!d.writable || typeof d.value !== 'function' || SelfParts.isClass(d.value)) { continue; }
          // Bound to its class, as `this.` inside it asks.
          (cls as Record<string, Fn>)[key] = this.wrapped(`${name}.${key}`, (d.value as Fn).bind(cls));
        }
      }
    }
  }
  async walk(): Promise<{ still: number; turns: number[] }> {
    const { journey } = await PlayTool.start(PlayTool.parse(GoldenWalk.args()));
    const r = new Runner(journey.session), turns: number[] = [];
    r.said();
    for (const line of GoldenWalk.lines()) {
      const before = new Map([...this.tally].map(([k, v]) => [k, { ...v }])), was = this.legs, t0 = performance.now();
      this.on = true; await AsMeant.ask(r, line); this.on = false;
      if (this.legs === was) { turns.push(performance.now() - t0); } else {
        this.tally.clear(); before.forEach((v, k) => this.tally.set(k, v));
      }
    }
    return { still: turns.length, turns: turns.sort((a, b) => a - b) };
  }
  private stepped(step: Fn, ...a: unknown[]): unknown { this.legs++; return step.apply(Travel, a); }
  said(still: number, turns: number[], by: keyof Tally, top: number): string[] {
    return [`${still} still turns, wrapped turn p50 ${turns[Math.floor(turns.length / 2)]!.toFixed(1)} ms; ms a turn`,
      `${'method'.padEnd(48)} ${'self'.padStart(7)} ${'whole'.padStart(7)} ${'calls'.padStart(7)}`,
      ...[...this.tally].sort((a, b) => b[1][by] - a[1][by]).slice(0, top).map(([k, c]) =>
        `${k.padEnd(48)} ${SelfParts.ms(c.self, still)} ${SelfParts.ms(c.whole, still)} `
        + `${(c.n / still).toFixed(0).padStart(7)}`)];
  }
  private static ms(x: number, still: number): string { return (x / still).toFixed(2).padStart(7); }
  static async main(dirs: string[]): Promise<number> {
    const s = new SelfParts(process.env.UNDER), t = Travel as unknown as Record<'step', Fn>, step = t.step;
    for (const dir of dirs.length ? dirs : ['src/presentation', 'src/ui', 'src/frame']) { await s.wrap(dir); }
    t.step = s.stepped.bind(s, step);
    const { still, turns } = await s.walk();
    t.step = step;
    const by = (process.env.BY ?? 'self') as keyof Tally;
    console.log(s.said(still, turns, by, Number(process.env.TOP ?? 60)).join('\n'));
    return 0;
  }
}

if (import.meta.main) { process.exit(await SelfParts.main(process.argv.slice(2))); }
