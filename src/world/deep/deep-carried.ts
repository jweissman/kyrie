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
// they are beaten. Drawn by the band's own key, so that what else the site holds is as it was.
export interface Carried { things: { key: string }[]; count: number; tier: string; coin: number }
export class DeepCarried {
  static readonly q = JSON.stringify;
  private static readonly provenance = { generator: 'deep-carried', construct: 'Item' };
  static readonly template = KyrTemplates.parse(text);
  static readonly kinds = new Set(Object.keys(treasure.possessionCount.groups));
  // The depths the template's tiers are written for; deeper is as the deepest.
  static readonly deepest = Object.keys(treasure.possessionTier.groups).length - 1;
  static readonly pairs = table.carried as [string, string][];
  static roll(key: string, kind: string, depth: number): Carried {
    const known = this.kinds.has(kind) ? kind : 'any';
    return Stones.possessions(key, { kind: known, depth, deep: `d${Math.min(depth, this.deepest)}` }) as unknown as Carried;
  }
  // stones: so many stones besides what the roll gives, each Orsino's gemstone of its own (a first dungeon's boss's
  // cache, DeepGuarded).
  static lines(at: { id: string; beyond: string; purpose: DeepPurpose; key: string; kind: string; depth: number;
    said?: string; stones?: number }): string[] {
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
    for (let n = 0; n < (at.stones ?? 0); n++) {
      const item = `${id}_stone${n}`;
      lines.push(...this.stone(Stones.drawn(`${key}:besides${n}`), item, beyond));
      things.push(item);
    }
    if (roll.coin > 0) {
      lines.push(...DeepRooms.coins(beyond, roll.coin, { id: `${id}_coins`, key, pairs: this.pairs }));
      things.push(`${id}_coins`);
    }
    return things.length ? [...lines, ...this.dropped(at, things)] : lines;
  }
  static readonly said = 'What they had brought down with them lies where they fell.';
  // A stone of its own, its kind declared beside it (Stones.drawn).
  private static stone(g: ReturnType<typeof Stones.drawn>, item: string, beyond: string): string[] {
    const q = this.q;
    return [ModuleSource.field({ field: 'localkind', value: { id: g.kind, name: g.name, base: { like: g.type },
      worth: g.worth, description: g.text } }, `  Kind ${g.kind} ${q(g.name)} like ${g.type} worth ${g.worth} `
      + `described ${q(g.text)}.`, { generator: 'deep-carried', construct: 'Kind' }),
    ModuleSource.item(this.provenance, { id: item, name: g.name, kind: g.kind, place: beyond })];
  }
  // Set down where they fall, in whichever room they had moved into (data/generation/deep/carried.kyrt).
  private static dropped(at: { id: string; beyond: string; said?: string }, things: string[]): string[] {
    const { id, beyond } = at, moved = things.map(x => `Retract at(${x}, ${beyond}). Assert at(${x}, ?r).`).join(' ');
    return KyrTemplates.declared(this.template.sections.flatMap(t => t.lines),
      { id, beyond, said: at.said ?? this.said, moved }, 'deep carried');
  }
}
