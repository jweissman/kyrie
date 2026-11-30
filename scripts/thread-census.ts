#!/usr/bin/env bun
// The Atlas's threads read at every turn of the walks (Threads, ThreadWalks; the owner, 30 November: "the indicator
// threads should never lie or be broken"): the warrior's golden walk, the gold-follower, the wanderer and the
// adversary on s0 and s4, and each life creation offers on s0. Prints each breach once by kind, row and what was
// drawn, with the first walk and turn it was found at, and the count by kind; --write keeps the count as the
// ratchet (doc/architecture/mission-22-beta/thread-census.json), which may only fall (test/thread-census,
// test/thread-census-wide).
//   bun scripts/thread-census.ts [--only golden|players:s0|players:s4|lives] [--turns n] [--write]
import { readFileSync, writeFileSync } from 'node:fs';
import { Threads, type ThreadKind } from '../src/frame/threads';
import { ThreadWalks, type Found, type Player } from '../test/support/thread-walks';

export class ThreadCensus {
  static readonly file = 'doc/architecture/mission-22-beta/thread-census.json';
  static readonly seeds = ['s0', 's4'];
  static readonly kinds: Player[] = ['gold', 'wanderer', 'adversary'];
  // The walks, by part: the golden walk; the players on a seed; the lives creation offers on s0.
  static async walked(only?: string, turns = ThreadWalks.turns): Promise<Found[]> {
    const out: Found[] = [];
    if (!only || only === 'golden') { out.push(...await ThreadWalks.golden()); }
    for (const seed of this.seeds.filter(x => !only || only === `players:${x}`)) {
      out.push(...await this.players(seed, turns));
    }
    if (!only || only === 'lives') { out.push(...await ThreadWalks.lives('s0')); }
    return out;
  }
  static async players(seed: string, turns = ThreadWalks.turns): Promise<Found[]> {
    const out: Found[] = [];
    for (const p of this.kinds) {
      out.push(...await ThreadWalks.played(await ThreadWalks.life(seed), `${seed}/${p}`, p, turns));
    }
    return out;
  }
  // The ratchet kept: the breaches by kind, each of which may only fall.
  static kept(): Record<ThreadKind, number> {
    return (JSON.parse(readFileSync(this.file, 'utf8')) as { counts: Record<ThreadKind, number> }).counts;
  }
  // Each breach once, by kind, row and what was drawn.
  static distinct(found: readonly Found[]): Found[] {
    const seen = new Set<string>();
    return found.filter(f => { const k = `${f.kind}|${f.row}|${f.said}`; return !seen.has(k) && !!seen.add(k); });
  }
  static async main(args: string[]): Promise<number> {
    const only = args[args.indexOf('--only') + 1], at = args.indexOf('--turns');
    const found = await this.walked(args.includes('--only') ? only : undefined,
      at >= 0 ? Number(args[at + 1]) : undefined);
    const distinct = this.distinct(found);
    for (const f of distinct) { console.log(`${f.kind.padEnd(9)} ${f.walk}#${f.turn} ${f.at}: ${f.row}: ${f.said}`); }
    const counts = Threads.counted(distinct);
    console.log(JSON.stringify({ turns: ThreadWalks.read$, counts }));
    if (args.includes('--write')) {
      writeFileSync(this.file, `${JSON.stringify({ about: 'The Atlas threads broken over the walks, by kind, each '
        + 'distinct breach once (scripts/thread-census.ts); each may only fall (test/thread-census, test/thread-census-wide).', counts }, null, 1)}\n`);
    }
    return 0;
  }
}

if (import.meta.main) { process.exit(await ThreadCensus.main(process.argv.slice(2))); }
