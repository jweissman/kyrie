#!/usr/bin/env bun
import '../src/boot/preload';
import { writeFileSync } from 'node:fs';
import { Colours, type Colour } from './five-loops/colour-holdings';
import { FiveLoopsWeek } from './five-loops/week';
import { WeekLedger, type Lived, type Move } from './five-loops/week-ledger';

// The five colours over a week nobody plays (DR-381, OR-11050): for each of the five the owner named (5 December:
// meat red, coin gold, herbs green, rumours blue, ancient coins violet) what a life came by and where, what took it,
// whether it was gone out for again once spent, and where it only lay in the pack. A reading, said and never held.
// Two temperaments, each on the game's own offers:
//   gold     follows the gold as the repetition census's follower does; where the page has nothing it has not twice
//            tried that day, it sleeps or waits, and the turn is kept as one nothing led (idle)
//   careful  the quantity gate's careful player: prepares, goes down, comes home and sells, until the week is out
// Sixteen lives are the nightly's `loops` job, run where it is named; here, one life at a time.
//   bun scripts/five-loops.ts [--lives s0/warrior/gold,s4/thief/careful,…] [--days 7] [--turns 400] [--json out.json]
// A loop as the moves read: gained away from the town, spent, and gained away from it again after. rounds: how many
// times gained out and then spent; again: how many of those were followed by another gain out; days: from a round's
// gain to the next one's, each.
export interface Loop { got: number; out: number; spent: number; rounds: number; again: number; days: number[];
  from: [string, number][]; to: [string, number][]; left: number }

export class FiveLoopsReport {
  static verb(m: Move): string {
    return m.act.split(' + ').at(-1)!.split('(')[0]!.replace(/^region__[a-z]+\d+_/, '').replace(/^\w+__/, '');
  }
  static loop(l: Pick<Lived, 'moves' | 'days'>, colour: Colour): Loop {
    const moves = l.moves.filter(m => m.colour === colour), days: number[] = [];
    let since: number | undefined, spent = false, rounds = 0, again = 0;
    for (const m of moves) {
      if (m.by < 0 && since !== undefined && !spent) { spent = true; rounds++; }
      if (m.by > 0 && m.out) {
        if (spent) { again++; days.push(Math.round(10 * (m.minute - since!) / WeekLedger.day) / 10); }
        if (spent || since === undefined) { since = m.minute; spent = false; }
      }
    }
    const got = moves.filter(m => m.by > 0), spends = moves.filter(m => m.by < 0);
    return { got: this.sum(got), out: this.sum(got.filter(m => m.out)), spent: this.sum(spends), rounds, again, days,
      from: this.by(got), to: this.by(spends),
      left: l.days.at(-1)?.held[colour] ?? 0 };
  }
  private static sum(moves: Move[]): number { return moves.reduce((n, m) => n + Math.abs(m.by), 0); }
  private static by(moves: Move[]): [string, number][] {
    const n = new Map<string, number>();
    for (const m of moves) { n.set(this.verb(m), (n.get(this.verb(m)) ?? 0) + Math.abs(m.by)); }
    return [...n].sort((a, b) => b[1] - a[1]);
  }
  static top(xs: [string, number][]): string {
    return xs.slice(0, 5).map(([k, n]) => `${k} ${n}`).join(', ') || 'nothing';
  }
  private static over<T>(xs: T[], f: (x: T) => number): number { return xs.reduce((t, x) => t + f(x), 0); }
  static life(l: Lived): string[] {
    const a = l.adrift;
    const led = l.life.endsWith('careful') ? 'its own plan, no lead read'
      : `nothing led on ${this.over(l.days, d => d.idle)}, ${this.over(l.days, d => d.lost)} of them in the town`;
    const from = a ? `, ten together from turn ${a.turn}, day ${a.day + 1}, ${a.at}` : '';
    return [`${l.life}: ${l.turns} turns over ${l.days.length} days (${l.ended}, ${Math.round(l.ms / 1000)} s); `
      + led + from,
    ...Colours.map(c => {
      const x = this.loop(l, c);
      return `  ${c.padEnd(6)} got ${x.got} (${x.out} out), spent ${x.spent}, rounds ${x.rounds}, gone out again `
        + `${x.again}${x.days.length ? ` after ${x.days.join(', ')} days` : ''}; asked for on ${l.asked[c]} turns; `
        + `held by day ${l.days.map(d => d.held[c]).join(' ')}\n`
        + `         from ${this.top(x.from)}; to ${this.top(x.to)}`;
    }), `  wonders held by day ${l.days.map(d => d.wonders).join(' ')}; draughts `
      + l.days.map(d => d.draughts).join(' '), ...(l.refused ?? []).map(x => `  refused ${x}`)];
  }
  static all(lives: Lived[]): string[] {
    return ['colour  | got | of it out | spent | share spent | lives with a round | rounds | gone out again | left',
      ...Colours.map(c => {
        const xs = lives.map(l => this.loop(l, c)), got = this.over(xs, x => x.got);
        const spent = this.over(xs, x => x.spent);
        return [c.padEnd(7), got, this.over(xs, x => x.out), spent, `${Math.round(100 * spent / Math.max(1, got))}%`,
          `${xs.filter(x => x.rounds).length} of ${xs.length}`, this.over(xs, x => x.rounds),
          this.over(xs, x => x.again), this.over(xs, x => x.left)].join(' | ');
      })];
  }
  private static flag(argv: string[], name: string): string | undefined {
    return argv.includes(name) ? argv[argv.indexOf(name) + 1] : undefined;
  }
  static async main(argv: string[]): Promise<number> {
    const lives: Lived[] = [], json = this.flag(argv, '--json');
    const days = Number(this.flag(argv, '--days') ?? 7), turns = Number(this.flag(argv, '--turns') ?? 400);
    for (const name of this.flag(argv, '--lives')?.split(',') ?? FiveLoopsWeek.lives) {
      const l = await FiveLoopsWeek.life(name, days, turns);
      lives.push(l);
      console.log(this.life(l).join('\n'));
      if (json) { writeFileSync(json, JSON.stringify(lives, null, 1)); }
    }
    console.log(this.all(lives).join('\n'));
    return 0;
  }
}
if (import.meta.main) { process.exit(await FiveLoopsReport.main(process.argv.slice(2))); }
