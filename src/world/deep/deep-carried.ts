import text from '../../../data/generation/deep/carried.kyrt' with { type: 'text' };
import table from '../../../data/generation/deep/hoards.json';
import treasure from '../../../data/generation/tables/treasure.json';
import type { DeepPurpose } from './deep-purposes';
import { DeepRooms } from './deep-rooms';
import { Stones } from './stones';
import { KyrTemplates } from '../kyr-template';
import { ModuleSource } from '../kyr-values';
import { LootTables } from '../../canon/loot-tables';

// What a band of newcomers to a deep site carries (OR-1622: newcomers moving into emptied rooms had brought nothing to
// take), rolled on Deem's `possessions` template by what kind of thing they are and how deep their level is
// (data/generation/templates/treasure.json): the things themselves, each Orsino's loot of the level's tier, how many
// they came to, and how much coin. A thing that is a stone is a stone of its own (Stones). It waits with them beyond
// the workings, and is set down where they fall, in whichever room they had moved into: there to be taken only once
// they are beaten; and where they yield, or, but for the purse, are warned off or put to flight (inhabitants.kyr,
// sheds). Drawn by the band's own key, so that what else the site holds is as it was.
export interface Carried { things: { key: string }[]; count: number; tier: string; coin: number }
export class DeepCarried {
  static readonly q = JSON.stringify;
  private static readonly provenance = { generator: 'deep-carried', construct: 'Item' };
  static readonly template = KyrTemplates.parse(text);
  static readonly kinds = new Set(Object.keys(treasure.possessionCount.groups));
  // The depths the template's tiers are written for; deeper is as the deepest.
  static readonly deepest = Object.keys(treasure.possessionTier.groups).length - 1;
  static readonly pairs = table.carried as [string, string, string][];
  static roll(key: string, kind: string, depth: number): Carried {
    const known = this.kinds.has(kind) ? kind : 'any';
    return Stones.possessions(key, { kind: known, depth, deep: `d${Math.min(depth, this.deepest)}` }) as unknown as Carried;
  }
  static lines(at: { id: string; beyond: string; purpose: DeepPurpose; key: string; kind: string; depth: number;
    said?: string }): string[] {
    const { id, beyond, key } = at, roll = this.roll(key, at.kind, at.depth), lines: string[] = [];
    const things: string[] = [];
    for (const [n, thing] of roll.things.entries()) {
      const kind = LootTables.unnamable.has(thing.key) ? undefined : thing.key, item = `${id}_carried${n}`;
      if (!kind) { continue; }
      if (Stones.kinds.has(kind)) {
        lines.push(...this.stone(Stones.drawn(`${key}:${n}`, kind), item, beyond));
      } else {
        lines.push(ModuleSource.item(this.provenance, { id: item, name: DeepRooms.called(kind, at.purpose), kind,
          place: beyond }));
      }
      things.push(item);
    }
    if (roll.coin > 0) {
      lines.push(...DeepRooms.coins(beyond, roll.coin, { id: `${id}_coins`, key, pairs: this.pairs }));
      things.push(`${id}_coins`);
    }
    // A hoard's coin is no purse: it lies under what lies on it, which leaves it behind.
    const purse = roll.coin > 0 && at.kind !== 'hoard' ? this.section('purse', { id, x: `${id}_coins` }) : [];
    return things.length ? [...lines, ...purse, ...this.dropped(at, things)] : lines;
  }
  // Whether a roll comes to anything: a thing that can be named, or coin.
  static any(at: { key: string; kind: string; depth: number }): boolean {
    const roll = this.roll(at.key, at.kind, at.depth);
    return roll.coin > 0 || roll.things.some(t => !LootTables.unnamable.has(t.key));
  }
  // Stones alone, each Orsino's gemstone of its own, drawn one by one until together they come to so much (each by what
  // it comes to: its worth, or a part of it, as a dealer pays half): waiting beyond, and set down where the band falls
  // (a first dungeon's boss's cache, DeepGuarded). A stone that would bring them past so much and over is passed over
  // (Orsino's gemstone now and then draws a huge painite worth a thousand), and none is drawn past the twenty-fourth.
  static stones(at: { id: string; beyond: string; key: string; worth: number; over: number; said: string;
    part?: number }): string[] {
    const lines: string[] = [], things: string[] = [];
    for (let n = 0, worth = 0; worth < at.worth && n < 24; n++) {
      const item = `${at.id}_stone${things.length}`, g = Stones.drawn(`${at.key}:${n}`);
      const comes = Math.max(1, Math.floor(g.worth / (at.part ?? 1)));
      if (worth + comes > at.worth + at.over) { continue; }
      lines.push(...this.stone(g, item, at.beyond));
      things.push(item);
      worth += comes;
    }
    return things.length ? [...lines, ...this.dropped(at, things)] : lines;
  }
  static readonly said = 'What they carried lies where they fell.';
  // A stone of its own, its kind declared beside it (Stones.drawn).
  private static stone(g: ReturnType<typeof Stones.drawn>, item: string, beyond: string): string[] {
    const q = this.q;
    return [ModuleSource.field({ field: 'localkind', value: { id: g.kind, name: g.name, base: { like: g.type },
      worth: g.worth, description: g.text } }, `  Kind ${g.kind} ${q(g.name)} like ${g.type} worth ${g.worth} `
      + `described ${q(g.text)}.`, { generator: 'deep-carried', construct: 'Kind' }),
    ModuleSource.item(this.provenance, { id: item, name: g.name, kind: g.kind, place: beyond })];
  }
  // Theirs until they fall or give way, in whichever room they had moved into (data/generation/deep/carried.kyrt).
  private static dropped(at: { id: string; said?: string }, things: string[]): string[] {
    const { id } = at;
    return [...things.flatMap(x => this.section('carried', { id, x })),
      ...this.section('dropped', { id, said: at.said ?? this.said })];
  }
  private static section(group: string, values: Record<string, string>): string[] {
    return KyrTemplates.group(this.template, group, values, 'deep carried');
  }
}
