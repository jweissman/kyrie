#!/usr/bin/env bun
import '../src/boot/preload';
import { Ratchets } from './ratchet-ledger';
import { RepetitionCensus, type Walked } from './repetition-census';

// The repetition census's wanderer, read over several of its lives and held on the mean life (DR-543). One life had
// been held, with a line to spare: but the same player on the same build is told a line again from 16 to 65 times in a
// hundred turns, by where its draws take it, so whatever moved a row of its four moved the count by more than most
// mends do. Read over thirty-two lives of one build (On demand 52543524711), drawn apart in two groups of four:
//   told  the means differ by 6.4 and the middling lives by 6.8, so the mean is held;
//   same  the middling lives differ by less, and are blind: most lives have no trip that repeats the last, and theirs
//         could not rise until half had. The mean is held, as the trips of all four lives together.
// Four lives cannot tell a small change. A build that plays the same reads higher than another by no more than the
// slack nineteen times in twenty; only past it is a rise anything but the draw, and only past it does a fall lower the
// ratchet, or the luckiest reading would come to be the bar. A smaller change wants some thirty lives, read once on
// both builds. The walks whose picks no draw makes are held to the line (RepetitionCensus.held).
// The lives are the first by name, whatever they read; one that ends early counts as it is.
//   bun scripts/wanderers.ts [--update]   each life, what is held, and the rule before DR-543 read on the same walks
export type Wandered = 'told' | 'same';
export class Wanderers {
  static readonly prefix = 'wanderers';
  static readonly lives = ['wander', 'wander-1', 'wander-2', 'wander-3'];
  static readonly slack: Readonly<Record<Wandered, number>> = { told: 13, same: 2 };
  // The first life is the repetition census's own, already walked; the others after it.
  static async run(first: Walked[], steps = RepetitionCensus.steps): Promise<Walked[]> {
    const walk = RepetitionCensus.walks(steps).find(w => w.player === 'wander')!;
    const lives = first.filter(w => w.player === 'wander');
    for (const seed of this.lives.slice(lives.length)) {
      lives.push(await RepetitionCensus.walk({ ...walk, name: `s0-${seed}`, seed }));
    }
    return lives;
  }
  // Lines told again in a hundred turns, of the mean life; and the trips that repeat the last, of all of them.
  static held(lives: Walked[]): Record<Wandered, number> {
    const counts = lives.map(w => RepetitionCensus.count([w]));
    const told = counts.reduce((n, c) => n + 100 * c.told / Math.max(1, c.turns), 0) / Math.max(1, counts.length);
    return { told: Math.round(told), same: counts.reduce((n, c) => n + c.same, 0) };
  }
  static read(): Record<Wandered, number> {
    const { told, same } = Ratchets.group(this.prefix);
    if (told === undefined || same === undefined) { throw new Error('Missing wanderers ratchet'); }
    return { told, same };
  }
  // What has risen past what the draw alone gives.
  static over(now: Record<Wandered, number>, was = this.read()): string[] {
    return (['told', 'same'] as const).filter(k => now[k] > was[k] + this.slack[k])
      .map(k => `wanderers' ${k} ${now[k]} > ${was[k]}, by more than ${this.slack[k]}`);
  }
  static lowered(now: Record<Wandered, number>, was = this.read()): Record<Wandered, number> {
    return { told: this.fallen('told', now, was), same: this.fallen('same', now, was) };
  }
  private static fallen(k: Wandered, now: Record<Wandered, number>, was: Record<Wandered, number>): number {
    return now[k] < was[k] - this.slack[k] ? now[k] : was[k];
  }
  static update(now: Record<Wandered, number>): void {
    Ratchets.update(Ratchets.falling(this.prefix, this.lowered(now)));
  }
  static async main(argv: string[]): Promise<number> {
    const { walked, counts } = await RepetitionCensus.run(), lives = await this.run(walked), now = this.held(lives);
    for (const w of lives) { console.log(`${w.walk}: ${w.turns.length} turns ${JSON.stringify(this.held([w]))}`); }
    console.log(`held: the walks no draw steers ${JSON.stringify(RepetitionCensus.held(walked))}, the wanderer's lives `
      + `${JSON.stringify(now)}; by the rule before DR-543, one wanderer among the five: told `
      + `${RepetitionCensus.per(counts.told, counts.turns)} (${counts.told} of ${counts.turns}), same ${counts.same}`);
    if (argv.includes('--update')) { this.update(now); }
    return 0;
  }
}
if (import.meta.main) { process.exit(await Wanderers.main(process.argv.slice(2))); }
