#!/usr/bin/env bun
// The caches kept for a world, or for a campaign as it stands, that a reading kept by the world's reads may find
// (OR-8596; the presenter graph's note): a value kept bare, without what it read, is read by a keeper that finds it as
// nothing, and the keeper holds past a change to it (KnownCountry, the map's places told of; Agency.plan, a walker idle
// past a gate opened). The one way to keep such a value is WorldMemo, which notes what it read wherever it is used
// again. Every Map or WeakMap made in the engine's sources and keyed by a world (by its type, or by what it is asked
// with) or by a campaign is found here; each kept by hand is named in `byHand`, with why it is safe, and one that is
// not named is a hazard (test/small/world-caches). So is every file that keeps a value while the world's stamps for
// what it read agree (World.agrees), whatever it is keyed by (Agency.plan's, by the module). The count by hand may
// only fall (ratchets.json, world-caches).
//   bun scripts/world-caches.ts [--list]
import { readFileSync } from 'node:fs';
import { Glob } from 'bun';

export type Why = 'notes' | 'handle' | 'no-world' | 'every' | 'command';
export interface Found { file: string; line: number; name: string; key: 'world' | 'campaign' }
export class WorldCaches {
  static readonly roots = ['packages/kyr-lang/src', 'src'];
  // Each kept by hand, by `file#name`, and why a keeper that finds it keeps rightly:
  // - notes: it notes what it read wherever it is used again (WorldReads.note or noted, KeptReading.holds);
  // - handle: it keeps an object made for the world that reads nothing as it is made, whose own parts are kept by
  //   WorldMemo or as nodes of the presenter graph (PresenterNode, which notes what they read: KnownCountry's parts);
  // - no-world: what it keeps reads nothing of the world's facts (the log, a diff of two worlds' lists, words told);
  // - every: used again inside a reading under way, it is read there as everything is (WorldReads.all): it turns on
  //   the campaign's parts besides the world, which no reading of the world's names can tell;
  // - command: it is asked only as the world is moved on (a watch, the rules' pass), never inside a reading (none so on
  //   the golden walk and a journey on a1, counted: OR-8596).
  static readonly byHand: Readonly<Record<string, Why>> = {
    'packages/kyr-lang/src/world-memo.ts#kept': 'notes',
    'packages/kyr-lang/src/kept-reading.ts#diffs': 'no-world',
    'src/campaign/nearby.ts#kept': 'notes',
    'src/presentation/passage-model.ts#read': 'notes',
    'src/presentation/known-country.ts#known': 'handle',
    'src/session/seen-perceptions.ts#kept': 'no-world',
    'src/campaign/pending-placements.ts#aheadSaid': 'no-world',
    'src/presentation/player-view.ts#chronicled': 'every',
    'src/presentation/campaign-reading.ts#kept': 'every',
    'src/presentation/campaign-reading.ts#deriving': 'every',
    'src/presentation/player-revision.ts#kept': 'every',
    'src/presentation/player-revision.ts#held': 'no-world',
  };
  // Each file that keeps a value by the world's stamps (World.agrees), and why.
  static readonly stamped: Readonly<Record<string, Why>> = {
    'packages/kyr-lang/src/kept-reading.ts': 'notes',
    'packages/kyr-lang/src/observation-text.ts': 'notes',
    'src/campaign/agency.ts': 'notes',
    'src/campaign/kept-groundings.ts': 'notes',
    'src/presentation/kept-parts.ts': 'notes',
    'src/campaign/journey.ts': 'command',
    'src/campaign/campaign-tick.ts': 'command',
  };
  // What a file must say for each reason: where it notes, or reads everything.
  static readonly says: Readonly<Record<Why, RegExp | undefined>> = {
    notes: /WorldReads\.(?:note|noted)\(|KeptReading\.holds\(/, every: /WorldReads\.all\(\)/,
    handle: /WorldMemo|PresenterNode/, 'no-world': undefined, command: undefined };
  // A value kept while the world's stamps agree.
  static readonly agrees = /\b\w*[wW]orld\.agrees\(/;
  // A class's field or a module's constant made a Map or WeakMap (not a function's own), its name and its key's type.
  static readonly made = new RegExp('^(?:  )?(?:(?:export|static|private|protected|public|readonly|const)\\s+)+'
    + '(#?\\w+)\\s*(?::[^=]+)?=\\s*new\\s+(?:Weak)?Map<\\s*([\\w.]+(?:\\[[^\\]]*\\])*)');
  // What a map asked with a world or a campaign is asked with.
  static readonly world = /^(?:world|w|this\.world|campaign\.world)$/;
  static readonly campaign = /^campaign$/;
  static found(): Found[] {
    const out: Found[] = [];
    for (const root of this.roots) {
      for (const file of [...new Glob(`${root}/**/*.ts`).scanSync('.')].sort()) {
        if (file.endsWith('.d.ts')) { continue; }
        const text = readFileSync(file, 'utf8'), lines = text.split('\n');
        lines.forEach((line, i) => {
          const m = this.made.exec(line);
          if (!m) { return; }
          const key = this.key(m[2]!, this.asked(text, m[1]!));
          if (key) { out.push({ file, line: i + 1, name: m[1]!, key }); }
        });
      }
    }
    return out;
  }
  // What a map is asked with: the first argument of each get, has and set of it in its file.
  private static asked(text: string, name: string): string[] {
    const re = new RegExp(`\\b${name.replace('#', '\\#')}\\.(?:get|has|set)\\(\\s*([\\w.]+)`, 'g');
    return [...text.matchAll(re)].map(m => m[1]!);
  }
  private static key(type: string, asked: readonly string[]): Found['key'] | undefined {
    if (type === 'World' || asked.some(a => this.world.test(a))) { return 'world'; }
    if (type === 'Campaign' || asked.some(a => this.campaign.test(a))) { return 'campaign'; }
    return undefined;
  }
  // The files that keep a value by the world's stamps.
  static agreeing(): string[] {
    return this.roots.flatMap(root => [...new Glob(`${root}/**/*.ts`).scanSync('.')].sort()
      .filter(file => !file.endsWith('.d.ts') && this.agrees.test(readFileSync(file, 'utf8'))));
  }
  static id(f: Pick<Found, 'file' | 'name'>): string { return `${f.file}#${f.name}`; }
  // Those that hide what they read: neither named by hand, nor saying in their file what their reason says.
  static hidden(found = this.found(), agreeing = this.agreeing()): string[] {
    return [...found.filter(f => this.hides(f.file, this.byHand[this.id(f)])).map(f => `${this.id(f)}:${f.line}`),
      ...agreeing.filter(file => this.hides(file, this.stamped[file])).map(file => `${file} (stamps)`)];
  }
  // Unnamed, or its file not saying what its reason says.
  private static hides(file: string, why?: Why): boolean {
    const says = why && this.says[why];
    return !why || (!!says && !says.test(readFileSync(file, 'utf8')));
  }
  // Each count: those kept by hand (every map and file found, each named with its reason) and those hidden.
  static count(): { byHand: number; hidden: number } {
    const found = this.found(), agreeing = this.agreeing(), hidden = this.hidden(found, agreeing).length;
    return { byHand: found.length + agreeing.length - hidden, hidden };
  }
}

if (import.meta.main) {
  if (process.argv.includes('--list')) {
    for (const f of WorldCaches.found()) { console.log(`${f.key}\t${WorldCaches.byHand[WorldCaches.id(f)] ?? '-'}\t${f.file}:${f.line} ${f.name}`); }
    for (const file of WorldCaches.agreeing()) { console.log(`stamps\t${WorldCaches.stamped[file] ?? '-'}\t${file}`); }
  }
  for (const h of WorldCaches.hidden()) { console.log(`hidden\t${h}`); }
  const { byHand, hidden } = WorldCaches.count();
  console.log(`by hand ${byHand} · hidden ${hidden}`);
}
