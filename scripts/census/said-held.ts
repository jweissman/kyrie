#!/usr/bin/env bun
// What the first village's words say that its world does not hold (OR-13583, DR-584): every sentence of its templates
// (the town's and the first deep's, the small pleasures', and how a life's old acquaintance knew them) that says
// something of the company, of somebody or of a thing (Claims), by what stands behind it (ClaimGround): a condition
// or a write in the world; the Book alone; or nothing. Told things framed as told are apart (DR-045).
//   bun scripts/census/said-held.ts [--list] [--json] [--write]
// The counts of those held by nothing are ratchets that only fall (ratchets.json's said-held.you, .here, .self, by whom
// they are said of; test/said-held), and the village's own are held by test/small/said-held.
//
// How far it can be believed, judged by hand on 29 December:
// - sixty sentences drawn at random were labelled before it was written, and it was tuned on them; sixty more were
//   labelled before it was run on them. Of the second sixty it agreed on 50 in five ways (no claim, told, held, the
//   Book alone, nothing), and on whether nothing holds it on all 60, three of which nothing did.
// - of forty drawn from those it says nothing holds, 31 are so (78 %), after four such draws it was mended by. The
//   nine: lore told as plain fact, a turn of speech, and a condition a table's own code keeps.
// - it is a floor. A sentence whose condition is of something else is read as held, and of the five the first sixty had
//   that nothing holds it missed four.
import '../../src/boot/preload';
import { readFileSync } from 'node:fs';
import { Glob } from 'bun';
import { Ratchets } from '../ratchet-ledger';
import { type About, type ClaimKind, Claims } from './claims';
import { ClaimsRead, type Judged } from './claims-read';

export class SaidHeld {
  // What the first village is written of, and what a life's old acquaintance there says of them.
  static files(): string[] {
    const placed = readFileSync('data/generation/scenes/pastimes.json', 'utf8');
    const pastimes = [...new Glob('data/situations/*/situation.scene').scanSync('.')]
      .filter(f => placed.includes(`"${f.split('/')[2]!}"`));
    return [...new Set([...new Glob('data/generation/{town,deep}/*.{kyrt,json}').scanSync('.'), ...pastimes,
      ...this.village])].sort();
  }
  // What a player meets first: the village's own page, its keepers, and whoever there knew them.
  static readonly village = ['data/generation/town/village.kyrt', 'data/generation/town/settlement.kyrt',
    'data/career/first-aims.kyrt', 'data/career/old-ties.json', ClaimsRead.ties];
  // Every sentence once: a table's told twice is one to mend.
  static judged(files: readonly string[] = this.files()): Judged[] {
    return [...new Map(ClaimsRead.judged(files).map(j => [`${j.file}\n${j.text}`, j])).values()];
  }
  static readonly abouts: readonly About[] = ['you', 'here', 'self'];
  static bare(all: readonly Judged[]): Judged[] { return all.filter(j => j.ground === 'bare'); }
  // The ratchet's: how many say something nothing holds, by whom they say it of.
  static counts(all: readonly Judged[] = this.judged()): Record<About, number> {
    const bare = this.bare(all);
    return Object.fromEntries(this.abouts.map(a =>
      [a, bare.filter(j => j.about === a).length])) as Record<About, number>;
  }
  // Which come first: of the company before anybody else, and the village's own before what is under it.
  private static rank(j: Judged): number {
    const met = [this.village, ['undertown', 'neighbours', 'notice', 'situations'], ['town/']];
    const at = met.findIndex(of => of.some(f => j.file.includes(f)));
    return this.abouts.indexOf(j.about!) * 10 + (at < 0 ? met.length : at);
  }
  // The worst twenty, by kind: as many of each as there are kinds to share them, the first met first.
  static worst(all: readonly Judged[], n = 20): Partial<Record<ClaimKind, Judged[]>> {
    const bare = this.bare(all).sort((a, b) => this.rank(a) - this.rank(b)), out: Judged[] = [];
    const of = Object.fromEntries(Claims.kinds.map(k => [k, bare.filter(j => j.claim === k)]));
    for (let i = 0; out.length < Math.min(n, bare.length); i++) {
      out.push(...Claims.kinds.flatMap(k => of[k]![i] ?? []).slice(0, n - out.length));
    }
    return Object.fromEntries(Claims.kinds.map(k => [k, out.filter(j => j.claim === k)])
      .filter(([, found]) => found!.length));
  }
  static main(args: string[]): void {
    const all = this.judged(), counts = this.counts(all);
    if (args.includes('--json')) { console.log(JSON.stringify(this.bare(all), null, 2)); return; }
    const [held, noted, bare] = ['held', 'noted', 'bare'].map(g => all.filter(j => j.ground === g).length);
    console.log(`${all.length} sentences, ${all.filter(j => j.ground).length} of which say something the world could hold:`
      + ` ${held} held, ${noted} in the Book alone, ${bare} held by nothing`
      + ` (${this.abouts.map(a => `${a} ${counts[a]}`).join(', ')}). Told as told: ${
        all.filter(j => j.claim === 'told').length}`);
    for (const [kind, of] of Object.entries(this.worst(all, args.includes('--list') ? Infinity : 20))) {
      console.log(kind);
      for (const j of of) { console.log(`  ${j.about!.padEnd(4)} ${j.file.slice('data/'.length)}:${j.line}  ${j.text}`); }
    }
    if (args.includes('--write')) { Ratchets.update(Ratchets.falling('said-held', counts)); }
  }
}
if (import.meta.main) { SaidHeld.main(process.argv.slice(2)); }
