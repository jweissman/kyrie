#!/usr/bin/env bun
import '../../src/boot/preload';
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { execFileSync } from 'node:child_process';
import making from '../../data/origins/making.json';
import type { PlaySession } from '../../src/session/play-session';
import { QuantityExpeditions, type Trip } from '../quantity/expeditions';
import { SoakWatch, type Breach, type Cap, type End } from './watch';
import { SoakReading } from './reading';

// The long-horizon runner (OR-7364; the owner, 3 December: "leave a few 'long horizon' runners going continuously …
// it flushes out a lot of bugs in complex simulations like this. However it would also just be interesting to do a
// vanilla version of each class and see which one can stay alive the longest"). Each calling creation offers
// (data/origins/making.json) begun vanilla, as the expeditions begin a life (QuantityExpeditions: a human of that
// calling, no perk, no card, the wanderer's origin, alone; the companion waiting at the stair taken on when the purse
// holds their fee, as the careful policy does), and played by the world gate's careful expedition policy with no
// stopping point: expedition after expedition until the life ends, or its cap (game days or expeditions). Every turn
// is read against the autoplay laboratory's invariants (SoakWatch). Each life's seed is drawn from a stable list by
// the run's key and the calling's place, so that a failing life is played again exactly by its calling and seed:
//   bun scripts/soak/soak.ts --callings mage --seed s4
//   bun scripts/soak/soak.ts --run 17 [--days 60] [--trips 30] [--history <file>] [--out <dir>]
// Exits 1 when any life broke an invariant or threw; never a gate on main's push.
export interface Sample { n: number; day: number; coin: number; level: number; hp: number; gear: number;
  deepest: number; fights: number; turned: string }
export interface Life {
  calling: string; seed: string; days: number; expeditions: number; deepest: number; coin: number; level: number;
  // How it ended: died (no one standing, or the game over), a cap reached, stuck (no expedition moved it), its
  // wall-clock budget spent, or a throw out of the policy; what it died of.
  end: End; cause?: string; turns: number; ms: number;
  curve: Sample[]; breaches: Breach[]; broken: number; replay: string;
}
export type { Cap };
export interface SoakRun { at: string; sha: string; run: string; cap: Cap; lives: Life[] }
export class Soak {
  // The reference seeds whose town is the reference game's (QuantityExpeditions.seeds), each drawn in turn.
  static readonly seeds = ['s0', 's4', 's7'];
  static readonly callings: readonly string[] = making.callings;
  // Sixty game days or sixty expeditions bound a life's record; twenty minutes of the runner's wall clock bound its
  // cost (ended "budget", which a slower machine reaches sooner: a reading, never a failure).
  static readonly cap: Cap = { days: 60, trips: 60, ms: 1_200_000 };
  static seed(run: number, calling: number, seeds = this.seeds): string {
    return seeds[(run + calling) % seeds.length]!;
  }
  // A throw out of the policy (an engine's, met outside a command: a fight foreseen, a page built) ends the life, kept
  // as a breach at the turn it came after.
  static async life(calling: string, seed: string, cap: Cap = this.cap): Promise<Life> {
    const was = QuantityExpeditions.as, watch = new SoakWatch(cap);
    let trips: readonly Trip[] = [];
    QuantityExpeditions.as = `human/${calling}/Wenna`;
    try {
      trips = await QuantityExpeditions.run(cap.trips, { grammar: true }, seed, watch);
    } catch (error) {
      if (!watch.s) { throw error; }
      watch.end = 'threw';
      watch.keep([{ kind: 'throw', message: `${(error as Error).message} (${this.where(error as Error)})` }], 'the policy');
      trips = watch.trips;
    } finally { QuantityExpeditions.as = was; }
    const s = watch.s!, standing = this.standing(s);
    if (watch.felt.length < trips.length) { watch.feel(s); }
    const end = watch.end === 'threw' ? 'threw' : !standing ? 'died' : watch.end ?? 'trips';
    return this.record(s, { calling, seed, trips, end, watch });
  }
  // Where a throw came from: its first frame in the engine.
  private static where(error: Error): string {
    return /at (\S+) \(.*?\/((?:src|scripts)\/[^:)]+:\d+)/.exec(error.stack ?? '')?.slice(1).join(' ') ?? 'no stack';
  }
  private static record(s: PlaySession, at: { calling: string; seed: string; trips: readonly Trip[]; end: End;
    watch: SoakWatch }): Life {
    const { trips, watch } = at;
    let minutes = 0;
    const curve = trips.map(t => {
      minutes += t.minutes ?? 0;
      return { n: t.n, day: this.round(minutes / 1440), coin: t.coin, ...watch.felt[t.n - 1] ?? { level: 0, hp: 0 },
        gear: t.items.length, deepest: t.approach.deepest, fights: t.fights ?? 0, turned: t.approach.turned };
    });
    const me = SoakWatch.protagonist(s);
    return { calling: at.calling, seed: at.seed, days: this.round(watch.days(s)), expeditions: trips.length,
      deepest: Math.max(0, ...trips.map(t => t.approach.deepest)), coin: trips.at(-1)?.coin ?? 0,
      level: me?.base.level ?? 0, end: at.end, ...at.end === 'died' ? { cause: this.cause(s) } : {},
      turns: watch.turn, ms: Date.now() - watch.began, curve, breaches: watch.breaches, broken: watch.count,
      replay: `bun scripts/soak/soak.ts --callings ${at.calling} --seed ${at.seed}` };
  }
  private static round(n: number): number { return Math.round(n * 10) / 10; }
  static standing(s: PlaySession): boolean {
    const r = s.campaign.readout;
    return s.campaign.running && r.creatures.some(k => r.partyIds.includes(k.id) && k.state.hp > 0);
  }
  // What the life died of: the last blow that brought one of the company to nothing, by whom; else the act it died
  // in and the conditions on the fallen.
  static cause(s: PlaySession): string {
    const c = s.campaign, party = new Set(c.readout.partyIds);
    for (const e of [...c.history].reverse().slice(0, 12)) {
      const blow = [...e.combat].reverse().find(x => x.type === 'damage' && party.has(x.target) && x.hp <= 0);
      if (blow && blow.type === 'damage') { return `${this.named(s, blow.actor)} (${e.action.replace(/\(.*$/, '')})`; }
    }
    const fallen = c.readout.creatures.filter(k => party.has(k.id) && k.state.hp <= 0);
    const conditions = [...new Set(fallen.flatMap(k => k.state.conditions.map(x => x.id)))];
    const act = c.history.at(-1)?.action.replace(/\(.*$/, '') ?? 'nothing';
    return `${act}${conditions.length ? ` (${conditions.join(', ')})` : ''}`;
  }
  private static named(s: PlaySession, id: string): string {
    return s.campaign.readout.creatures.find(k => k.id === id)?.name ?? id.replace(/^.*__/, '').replace(/_\d+$/, '');
  }
  static async run(key: number, callings = this.callings, cap = this.cap, seed?: string): Promise<SoakRun> {
    const lives: Life[] = [];
    for (const [i, calling] of callings.entries()) {
      const life = await this.life(calling, seed ?? this.seed(key, this.callings.indexOf(calling) < 0 ? i
        : this.callings.indexOf(calling)), cap);
      console.log(SoakReading.row(life));
      lives.push(life);
    }
    return { at: new Date().toISOString(), sha: this.sha(), run: String(key), cap, lives };
  }
  private static sha(): string {
    try { return execFileSync('git', ['rev-parse', '--short=9', 'HEAD'], { encoding: 'utf8' }).trim(); } catch { return ''; }
  }
  static async main(args: string[]): Promise<number> {
    const key = Number(SoakReading.option(args, '--run') ?? process.env.GITHUB_RUN_NUMBER ?? 0);
    const cap = { days: Number(SoakReading.option(args, '--days') ?? this.cap.days),
      trips: Number(SoakReading.option(args, '--trips') ?? this.cap.trips), ms: Number(SoakReading.option(args, '--ms') ?? this.cap.ms) };
    const run = await this.run(key, SoakReading.option(args, '--callings')?.split(',') ?? this.callings, cap,
      SoakReading.option(args, '--seed'));
    const history = SoakReading.option(args, '--history'), out = SoakReading.option(args, '--out');
    if (history) { mkdirSync(dirname(history), { recursive: true }); appendFileSync(history, `${JSON.stringify(run)}\n`); }
    if (out) { mkdirSync(out, { recursive: true }); writeFileSync(join(out, 'soak.json'), `${JSON.stringify(run)}\n`); }
    const lines = SoakReading.report(run);
    console.log(lines.join('\n'));
    if (process.env.GITHUB_STEP_SUMMARY) { appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${lines.join('\n')}\n`); }
    return run.lives.some(l => l.broken > 0) ? 1 : 0;
  }
}

if (import.meta.main) { process.exit(await Soak.main(process.argv.slice(2))); }
