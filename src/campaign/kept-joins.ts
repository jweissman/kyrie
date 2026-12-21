import { WorldSlots, type KeptEntry, type KeptSlot, type Module, type SlotReads, type World,
  type WorldNamed } from 'kyr-lang';
import type { CampaignDefinition } from './definition';

// A list as a slot held it, kept with a game: runs of the places ([from, to)) among the list as it stands of the
// entries it held and holds still (the same entry), and in their place, where one is no longer held, what names it
// (its key's fields; a creature's id; else nothing, as an entry none other is).
type KeptList = ([number, number] | { x: unknown })[];
interface KeptSlotOf { id: string; rank: number; module: Record<string, KeptList>; definition: Record<string, KeptList>;
  catalog: Record<string, string[]>; creatures: KeptList; world: KeptSlot }
// What JoinOrder keeps with a game (Campaign.save): each slot not yet taken up, and the ranks of what was placed by
// those taken up (by key; an entry of the world by its name and key; an entry of a list of no keys by its place).
export interface KeptJoinOrder { slots: KeptSlotOf[]; ranks: [string, number][]; entries: [KeptEntry, number][];
  listed: [string, number, number][] }
// A slot as JoinOrder holds it: its module's and its definition's lists, its world, its creatures' ids, its rank.
// Its world: the world itself, or as a game kept it, found again in the world opened when it is taken up (WorldSlots).
// reads: what was read of it as it was last kept (see list, WorldSlots.kept), once for each list and name as it stands.
export interface SlotHeld { module: Module; definition: CampaignDefinition; world: World | WorldNamed | KeptWorld;
  creatures: readonly string[]; rank: number; reads?: { lists: Map<readonly unknown[], [readonly unknown[], KeptList]>;
    names: SlotReads } }
// What a campaign is as it is kept or opened again, read as JoinOrder reads it.
interface Now { module: Module; definition: CampaignDefinition; world: World; creatures: readonly string[] }
type Keys = Record<string, readonly string[]>;
interface KeptWorld { kept: KeptSlot; in: World }
interface Reads { reads: Map<readonly unknown[], [readonly unknown[], KeptList]> }

// JoinOrder's slots kept with a game and found again in the game opened (OR-7850): every list and every relation as
// it was at the slot, by what it holds still among the game's own, so that a game opened again, a world made ahead
// taken up in a new process or a country kept on disk, takes up what it holds back where the world installed whole
// holds it, as the game never kept does: the same entries found the same, by what they are in the game opened.
export class KeptJoins {
  static slot(id: string, slot: SlotHeld, now: Now, keys: { module: Keys; definition: Keys }): KeptSlotOf {
    const catalog = Object.fromEntries((['items', 'species', 'peoples', 'callings'] as const).map(family =>
      [family, Object.keys(slot.module.catalog?.[family] ?? {})]));
    const reads = slot.reads ??= { lists: new Map(), names: new Map() }, lists = { reads: reads.lists };
    return { id, rank: slot.rank, module: this.lists(keys.module, slot.module, now.module, lists),
      definition: this.lists(keys.definition, slot.definition, now.definition, lists), catalog,
      creatures: this.list(slot.creatures, now.creatures, [], lists),
      world: WorldSlots.kept(this.world(slot), now.world, reads.names) };
  }
  // A slot found again in a game opened (its world read when it is taken up: the game's world as it was opened).
  held(kept: KeptSlotOf, now: Now, keys: { module: Keys; definition: Keys }): SlotHeld {
    const catalog = Object.fromEntries(Object.entries(kept.catalog).map(([family, ks]) =>
      [family, Object.fromEntries(ks.map(k => [k, true]))]));
    const module = { ...this.founds(keys.module, kept.module, now.module), catalog };
    return { rank: kept.rank, module: module as unknown as Module,
      definition: this.founds(keys.definition, kept.definition, now.definition) as unknown as CampaignDefinition,
      creatures: this.found(kept.creatures, now.creatures) as string[], world: { kept: kept.world, in: now.world } };
  }
  // A slot's world, found again once where a game kept it.
  static world(slot: SlotHeld): World | WorldNamed {
    const w = slot.world;
    if ('kept' in w) { slot.world = WorldSlots.found(w.kept, w.in); }
    return slot.world as World | WorldNamed;
  }
  // Semantic positions follow the saved declarations, lowered in the same order on return.
  private static lists(of: Keys, was: object, is: object, at: Reads): Record<string, KeptList> {
    return Object.fromEntries(Object.keys(of).map(list =>
      [list, this.list(this.read(was, list), this.read(is, list), of[list]!, at)]));
  }
  private founds(of: Keys, from: Record<string, KeptList>, is: object): Record<string, unknown[]> {
    return Object.fromEntries(Object.keys(of).map(list =>
      [list, this.found(from[list] ?? [], KeptJoins.read(is, list))]));
  }
  static read(m: object, list: string): readonly unknown[] {
    return (m as Record<string, unknown[] | undefined>)[list] ?? [];
  }
  // Read in step with the list as it stands while they are the same (a list a join appends to), the rest by identity;
  // once for each list as a slot held it and as it stands (kept again after every act, its lists not written between).
  private static list(slot: readonly unknown[], now: readonly unknown[], fields: readonly string[], at: Reads)
    : KeptList {
    const known = at.reads.get(slot);
    if (known?.[0] === now) { return known[1]; }
    const out: KeptList = [];
    let index: Map<unknown, number> | undefined;
    for (const [n, x] of slot.entries()) {
      const i = now[n] === x ? n : (index ??= new Map(now.map((y, j) => [y, j]))).get(x), last = out.at(-1);
      if (i === undefined) { out.push({ x: this.named(x, fields) }); } else if (Array.isArray(last) && last[1] === i) {
        last[1]++;
      } else { out.push([i, i + 1]); }
    }
    at.reads.set(slot, [now, out]); return out;
  }
  // What names an entry no longer held: its key's fields (see JoinOrder.key), itself if it is a word.
  private static named(x: unknown, fields: readonly string[]): unknown {
    if (typeof x !== 'object' || x === null) { return x; }
    const [, ...named] = fields;
    return Object.fromEntries(named.map(f => [f, (x as Record<string, unknown>)[f]]));
  }
  // Consecutive placements often waited at the same point in a list. Restore that
  // prefix once per opening. Share only immutable slot lists, never the live array.
  private readonly prefixes = new Map<readonly unknown[], Map<number, unknown[]>>();
  private found(kept: KeptList, now: readonly unknown[]): unknown[] {
    const run = kept[0];
    if (kept.length === 1 && Array.isArray(run) && run[0] === 0) {
      let cuts = this.prefixes.get(now);
      if (!cuts) { cuts = new Map(); this.prefixes.set(now, cuts); }
      const held = cuts.get(run[1]);
      if (held) { return held; }
      const prefix = now.slice(0, run[1]);
      cuts.set(run[1], prefix);
      return prefix;
    }
    return kept.flatMap(run => Array.isArray(run) ? now.slice(run[0], run[1]) : [run.x]);
  }
}
