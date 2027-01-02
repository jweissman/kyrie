import { CanonPorts } from './canon-ports';
import { CanonReads } from './canon-reads';
import { GeneratedKyr } from './census/generated-kyr';
import { ScriptKyr } from './census/script-kyr';
import { Cycles } from './cycles';
import { EngineWordReads } from './engine-word-reads';
import { KeptTime } from './kept-time';
import { KnowledgeDoor } from './knowledge-door';
import { KnowledgeRatchets } from './knowledge-ratchets';
import { KyrWriters } from './kyr-writers';
import { Layers } from './layers';
import { MemoCensus } from './memo-census';
import { PagesUnread } from './pages-unread';
import { PlayerContract } from './player-contract';
import { PresenterReads } from './presenter-reads';
import { Ratchets } from './ratchet-ledger';
import { RatchetMerge, type RatchetLedger } from './ratchet-merge';
import { RulesApart } from './rules-apart';
import { SmallLane } from './small-lane';
import { SpecHorizons } from './spec-horizons';
import { WorldStarters } from './world-starters';

// A held number as haystack's provider schema has it.
export interface Held { name: string; value: number; held: number; direction: 'lower' | 'higher'; file: string;
  line: number }
// The cheap numbers of ratchets.json, those counted from the files alone, all in a second and a half (OR-14095): each
// as it is today beside what it is held at, for haystack to judge as a set (scripts/haystack-held.ts). Our own specs
// judge them still, and `bun scripts/ratchets.ts update` writes them; the rest (a walk's, a night's, a world's) are not
// here. One counted that the ledger does not hold is held at none.
export class HeldNumbers {
  private static readonly file = 'ratchets.json';
  static read(): Record<string, number> {
    const horizons = SpecHorizons.census(), writers = KyrWriters.census();
    return { ...this.of('canon-ports', CanonPorts.count()), ...this.of('canon-reads', CanonReads.count()),
      ...this.of('presenter-reads', PresenterReads.count()), ...this.of('player-contract', PlayerContract.count()),
      ...this.of('engine-word-reads', EngineWordReads.limits()), ...this.of('memo-census', MemoCensus.count()),
      ...this.of('generated-kyr', GeneratedKyr.readBack()), ...this.of('script-kyr', ScriptKyr.census()),
      ...this.of('kyr-writers.files', writers.files), 'kyr-writers.templates': writers.templates,
      ...this.of('rules-named', RulesApart.count()), ...this.of('rules-apart', this.edges(RulesApart.beside())),
      ...this.of('layers', this.edges(Layers.edges())), ...this.of('cycles', this.edges(Cycles.edges())),
      ...this.doors(),
      'spec-horizons.horizon': horizons.horizon, 'spec-horizons.rules': horizons.rules,
      'untimed-specs': Ratchets.untimed(), 'suite.minutes': KeptTime.held(),
      'browser.minutes': KeptTime.held(KeptTime.times(KeptTime.browser)), 'small.whole': SmallLane.whole(),
      'world-starters': WorldStarters.list().length, 'pages-unread': PagesUnread.list().length };
  }
  // The names that had a line within the month and have none now, of the families where a count at nothing keeps none
  // (RatchetMerge.none): given still, at none and held at none, or haystack takes one that came to nothing for lost.
  static gone(ledger: RatchetLedger): string[] {
    const log = ['git', 'log', '--since=30.days', '--format=', '-p', '--unified=0', '--', this.file];
    const lines = Bun.spawnSync(log).stdout.toString().matchAll(/^-\s*("(?:[^"\\]|\\.)*"):/gm);
    const names = new Set([...lines].map(m => JSON.parse(m[1]!) as string));
    return [...names].filter(n => !ledger[n] && RatchetMerge.family(n));
  }
  // Each beside what holds it, a kept one that is counted no more at none, and one that is gone.
  static beside(counted: Record<string, number>, ledger: RatchetLedger, text: string,
    gone: readonly string[] = []): Held[] {
    const lines = new Map(text.split('\n').map((l, i) => [/^\s*("(?:[^"\\]|\\.)*"):/.exec(l)?.[1] ?? '', i + 1]));
    const groups = new Set(Object.keys(counted).map(k => this.group(k)));
    const kept = [...Object.keys(ledger), ...gone].filter(k => groups.has(this.group(k)));
    const names = new Set([...kept, ...Object.keys(counted)]);
    return [...names].sort().map(name => ({ name, value: counted[name] ?? 0, held: ledger[name]?.value ?? 0,
      direction: ledger[name]?.direction === 'max' ? 'higher' : 'lower', file: this.file,
      line: lines.get(JSON.stringify(name)) ?? 1 }));
  }
  private static group(name: string): string { return name.split('.')[0]!; }
  private static of(group: string, counts: Record<string, number>): Record<string, number> {
    return Object.fromEntries(Object.entries(counts).map(([k, n]) => [`${group}.${k}`, n]));
  }
  private static edges(all: readonly string[]): Record<string, number> {
    return Object.fromEntries(all.map(e => [e, 1]));
  }
  private static doors(): Record<string, number> {
    return Object.fromEntries(Object.entries(KnowledgeDoor.count()).flatMap(([file, kinds]) =>
      Object.entries(kinds).map(([kind, n]) => [KnowledgeRatchets.key(file, kind), n])));
  }
}
