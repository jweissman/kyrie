#!/usr/bin/env bun
// Never repeat onscreen (the owner, 30 November, night: "'Say you have come' — well, okay? The subtitle just repeats
// but then adds a tiny bit of information … We should use subtitles to unpack what the action item is, not to mostly
// repeat its text"). Over every row the census walks ask (the warrior's golden walk, the gold-follower, the wanderer
// and the adversary on s0, and each life creation offers on s0: ThreadWalks), each row drawn as a client draws it:
// its intent where the measure is narrow, its title where there is room, and under it what a second look says
// (RowDepth.look), and its note beside it. Words under a row that begin with its words or hold most of them
// (RowDepth.repeats) are a breach; each distinct one is counted once, and the count is held by a ratchet that may only
// fall (doc/architecture/mission-22-beta/subtitle-census.json; test/small/subtitle-census).
//   bun scripts/subtitle-census.ts [--only golden|players|lives] [--write]
import { readFileSync, writeFileSync } from 'node:fs';
import type { Runner } from '../src/cli/runner';
import type { Question } from '../src/frame/talk-question';
import { RowDepth, type Depth } from '../src/frame/row-depth';
import type { Choice } from '../src/presentation/choice-list';
import { ThreadWalks, type Player } from '../test/support/thread-walks';

export interface Repeat { label: string; said: string; walk: string; turn: number }
export class SubtitleCensus {
  static readonly file = 'doc/architecture/mission-22-beta/subtitle-census.json';
  static readonly kinds: Player[] = ['gold', 'wanderer', 'adversary'];
  readonly rows = new Set<string>();
  readonly found = new Map<string, Repeat>();
  // At each turn a walk reads, the question the company was last asked.
  visit(r: Runner, walk: string, turn: number): void { this.take(r.session.told?.question, walk, turn); }
  // Each row of a question, at both its measures: what is drawn, and what is said under it.
  take(question: Question | undefined, walk: string, turn: number): void {
    for (const q of [question?.place, question?.talk]) {
      for (const r of q?.rows ?? []) { this.row(r, q?.depths?.[r.id], walk, turn); }
    }
  }
  private row(r: Choice, d: Depth | undefined, walk: string, turn: number): void {
    const drawn = d ? [d.intent, d.title] : [r.label];
    for (const label of new Set(drawn)) {
      this.rows.add(label);
      const under = [...d ? RowDepth.look(d, label) : [], ...r.note ? [r.note] : []];
      for (const said of under) {
        if (RowDepth.repeats(label, said) && !this.found.has(`${label}|${said}`)) {
          this.found.set(`${label}|${said}`, { label, said, walk, turn });
        }
      }
    }
  }
  static async walked(only?: string): Promise<SubtitleCensus> {
    const census = new SubtitleCensus();
    ThreadWalks.visit = census.visit.bind(census);
    try {
      if (!only || only === 'golden') { await ThreadWalks.golden(); }
      if (!only || only === 'players') {
        for (const p of this.kinds) { await ThreadWalks.played(await ThreadWalks.life('s0'), `s0/${p}`, p); }
      }
      if (!only || only === 'lives') { await ThreadWalks.lives('s0'); }
    } finally { ThreadWalks.visit = undefined; }
    return census;
  }
  static kept(): number {
    return (JSON.parse(readFileSync(this.file, 'utf8')) as { repeats: number }).repeats;
  }
  static async main(args: string[]): Promise<number> {
    const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : undefined;
    const census = await this.walked(only), found = [...census.found.values()];
    for (const f of found) { console.log(`${f.walk}#${f.turn}  ${f.label}\n      under: ${f.said}`); }
    console.log(`${census.rows.size} rows drawn; ${found.length} said again under them`);
    if (args.includes('--write')) {
      writeFileSync(this.file, `${JSON.stringify({ about: 'Rows whose words are said again under them, over the census '
        + 'walks (scripts/subtitle-census.ts); the count may only fall (test/small/subtitle-census).',
      rows: census.rows.size, repeats: found.length, found: found.map(f => `${f.label} | ${f.said}`).sort() },
      null, 1)}\n`);
      console.log(`written: ${this.file}`);
    }
    return 0;
  }
}

if (import.meta.main) { process.exit(await SubtitleCensus.main(process.argv.slice(2))); }
