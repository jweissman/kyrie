import text from '../../../data/generation/deep/carried.kyrt' with { type: 'text' };
import table from '../../../data/generation/deep/hoards.json';
import treasure from '../../../data/generation/tables/treasure.json';
import type { DeepPurpose } from './deep-purposes';
import { DeepRooms } from './deep-rooms';
import { Stones } from './stones';
import { KyrTemplates } from '../kyr-template';
import { LootTables } from '../../canon/loot-tables';
import { Draw } from '../land/draw';

// What a band of newcomers to a deep site carries (OR-1622: newcomers moving into emptied rooms had brought nothing to
// take), rolled on Deem's `possessions` template by what kind of thing they are and how deep their level is
// (data/generation/templates/treasure.json): the things themselves, each Orsino's loot of the level's tier, how many
// they came to, and how much coin. A thing that is a stone is a stone of its own (Stones). It waits with them beyond
// the workings, and is set down where they fall, in whichever room they had moved into: there to be taken only once
// they are beaten. Drawn by the band's own key, so that what else the site holds is as it was.
export interface Carried { things: { key: string }[]; count: number; tier: string; coin: number }
export class DeepCarried {
  static readonly q = JSON.stringify;
  static readonly template = KyrTemplates.parse(text);
  static readonly kinds = new Set(Object.keys(treasure.possessionCount.groups));
  // The depths the template's tiers are written for; deeper is as the deepest.
  static readonly deepest = Object.keys(treasure.possessionTier.groups).length - 1;
  static readonly pairs = table.carried as [string, string][];
  static roll(key: string, kind: string, depth: number): Carried {
    const known = this.kinds.has(kind) ? kind : 'any';
    return Stones.possessions(key, { kind: known, depth, deep: `d${Math.min(depth, this.deepest)}` }) as unknown as Carried;
  }
  static lines(at: { id: string; beyond: string; purpose: DeepPurpose; key: string; kind: string; depth: number;
    said?: string; dug?: boolean }): string[] {
    const { id, beyond, key } = at, roll = this.roll(key, at.kind, at.depth), q = this.q, lines: string[] = [];
    const things: string[] = [];
    for (const [n, thing] of roll.things.entries()) {
      const found = at.dug ? this.dug(at.purpose, roll.tier, `${key}:dug:${n}`) : thing.key;
      const kind = LootTables.unnamable.has(found) ? undefined : found, item = `${id}_carried${n}`;
      if (!kind) { continue; }
      if (Stones.kinds.has(kind)) {
        const g = Stones.drawn(`${key}:${n}`, kind);
        lines.push(`  Kind ${g.kind} ${q(g.name)} like ${g.type} worth ${g.worth} described ${q(g.text)}.`,
          `  Item ${item} ${q(g.name)} is ${g.kind} at ${beyond}.`);
      } else { lines.push(`  Item ${item} ${q(DeepRooms.called(kind, at.purpose))} is ${kind} at ${beyond}.`); }
      things.push(item);
    }
    if (roll.coin > 0) {
      lines.push(...DeepRooms.coins(beyond, roll.coin, { id: `${id}_coins`, key, pairs: this.pairs }));
      things.push(`${id}_coins`);
    }
    return things.length ? [...lines, ...this.dropped(at, things)] : lines;
  }
  // What diggers dug out of the place (DeepGroup.dug): one of its own finds of the roll's tier, the makers' valuables
  // the likelier (as a room's treasure draws them, DeepPacing), by its own key; else what the roll drew.
  static dug(purpose: DeepPurpose, tier: string, key: string): string {
    const draw = new Draw(key), own = (purpose.valuables?.[tier] ?? []).map(v => v.id);
    const finds = purpose.finds?.[tier] ?? [];
    if (own.length && (!finds.length || draw.next() < 0.6)) { return draw.pick(own); }
    return finds.length ? draw.pick(finds) : (own[0] ?? '');
  }
  static readonly said = 'What they had brought down with them lies where they fell.';
  // Set down where they fall, in whichever room they had moved into (data/generation/deep/carried.kyrt).
  private static dropped(at: { id: string; beyond: string; said?: string }, things: string[]): string[] {
    const { id, beyond } = at, moved = things.map(x => `Retract at(${x}, ${beyond}). Assert at(${x}, ?r).`).join(' ');
    return KyrTemplates.declared(this.template.sections.flatMap(t => t.lines),
      { id, beyond, said: at.said ?? this.said, moved }, 'deep carried');
  }
}
