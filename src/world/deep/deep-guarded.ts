import { Canon } from '../../canon/canon';
import { KyrTemplates } from '../kyr-template';
import { DeepBelow } from './deep-below';
import { DeepCarried } from './deep-carried';
import type { DeepLayout, DeepLevel } from './deep-layout';
import type { DeepContent } from './deep-pacing';
import type { DeepPurpose } from './deep-purposes';

// The first dungeon's two levels of serious resistance, each with a boss and a treasure cache (AGENTS.md's starting
// world; OR-8900: the hundred starts' census found 17 of 100 first levels holding less than a cache, the level a new
// life meets first often not one of the two it held). On each of a first dungeon's first two levels whose rolled
// treasure comes to less than a cache, the strongest band drawn there (by its level, a leader before a band of its own
// level) keeps what makes it one: stones, each Orsino's gemstone rolled on Deem's template, drawn one by one until the
// level comes to a cache and not much over, never placed; seen behind it while it stands, set down where it falls. A
// level whose own treasure is a cache already is as it was, and so is the economy of the deep: a hoard of Deem's
// `carried` template on each boss, coin and all, had piled the reference life's purse 571 against the 315 its ratchet
// keeps, and changed the reference country's deep (CI 49741766003). Drawn by keys of its own, so that the rest of the
// site is as it was.
export class DeepGuarded {
  // How many levels from the top: the two of serious resistance.
  static readonly levels = 2;
  // A cache, as the hundred starts' census reads one (scripts/quantity/dungeon.ts, QuantityDungeon.cache: a day's
  // rations and a light several times over, in what a dealer pays for things of worth).
  static readonly cache = 25;
  // Of one snake as of a band (OR-12512).
  static readonly said = 'The stones that were kept here can be taken now.';
  // The boss of a level: the leader who holds its gate, else the band drawn there that is strongest, or none where none
  // is drawn.
  static boss(contents: readonly DeepContent[], level: number): DeepContent | undefined {
    const held = contents.filter(c => c.room.level === level && c.dwellers);
    return held.find(c => c.dwellers!.holds)
      ?? held.reduce<DeepContent | undefined>((best, c) => !best || this.rank(c) > this.rank(best) ? c : best,
        undefined);
  }
  // By its level (the stronger of a party's two kinds), a leader before a band of its own level.
  private static rank(c: DeepContent): number {
    return Math.max(c.dwellers!.level, c.dwellers!.beside?.level ?? 0) * 2 + (c.dwellers!.elite ? 1 : 0);
  }
  // How far past a cache its stones may come (a stone that would bring them further is passed over): a cache, not a
  // hoard, so that the first level stays well under what the second holds (test/features/world/the-first-level-pays:
  // talirawe's first level had taken 256 against its second's 485 with a stone worth up to four caches).
  static readonly over = 5;
  // What a dealer pays for a thing: a part of its worth, half, as for every thing of the catalog (Overlays'
  // dealerPays).
  static readonly part = 2;
  static pays(worth: number): number { return Math.max(1, Math.floor(worth / this.part)); }
  // What a level's rolled treasure comes to at a dealer's, in things of worth (as the census reads a cache): its
  // stones, the makers' own valuables, and what of the canon's loot is treasure; coin and gear are not a cache's.
  static worth(contents: readonly DeepContent[], level: number, purpose: DeepPurpose): number {
    const own = new Map(Object.values(purpose.valuables ?? {}).flat().map(v => [v.id, v.worth]));
    return contents.filter(c => c.room.level === level).reduce((t, c) => t
      + (c.treasure?.stones ?? []).reduce((s, g) => s + this.pays(g.worth), 0)
      + (c.treasure?.items ?? []).reduce((s, k) => s + this.paid(k, own), 0), 0);
  }
  // A thing of worth at a dealer's: one of the makers' own valuables, or of the canon's loot what is treasure.
  private static paid(kind: string, own: ReadonlyMap<string, number>): number {
    const worth = own.get(kind) ?? (Canon.items[kind]?.category === 'treasure' ? Canon.items[kind]?.value ?? 0 : 0);
    return worth ? this.pays(worth) : 0;
  }
  // How far one of the first two levels' own treasure falls short of a cache; nothing on any other.
  static short(level: DeepLevel, contents: readonly DeepContent[], purpose: DeepPurpose): number {
    return level.index < this.levels ? Math.max(0, this.cache - this.worth(contents, level.index, purpose)) : 0;
  }
  static lines(layout: DeepLayout, contents: readonly DeepContent[], at: { purpose: DeepPurpose; key: string }):
    string[] {
    return layout.levels.flatMap(level => {
      const c = this.boss(contents, level.index), short = this.short(level, contents, at.purpose);
      if (!c || short <= 0) { return []; }
      const id = c.dwellers!.id, hoard = `${id}_hoard`;
      return [...KyrTemplates.group(DeepBelow.template, 'guarded', { id, room: c.room.id, hoard, within: level.id },
        'deep guarded'),
      ...DeepCarried.stones({ id, beyond: hoard, key: `${at.key}:guarded:${level.index}`, worth: short,
        over: this.over, said: this.said, part: this.part })];
    });
  }
}
