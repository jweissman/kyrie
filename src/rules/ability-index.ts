import type { ArenaAbility } from 'kyr-lang';

// A list's abilities by id, the first of each, with its place in the list, and their ids: made once a list, never
// changed, so that none is looked for by a walk of all of it. The catalog's is some seven hundred long and grows with
// every spell the rules take in: a fight walked it for the level of every spell its fighters know, and for the shape
// of whatever each ability casts (OR-10492); and every fight had indexed it again (yard-1201).
export class AbilityIndex {
  private static readonly kept = new WeakMap<readonly ArenaAbility[], AbilityIndex>();
  readonly byId: ReadonlyMap<string, { a: ArenaAbility; at: number }>;
  readonly ids: string[];
  field?: readonly ArenaAbility[];
  // These with what a fight alone offers (BattleAbilities.standard).
  standard?: ArenaAbility[];
  // At most one form per spell and feat in this repertoire. Released with the encounter or catalog that owns it.
  readonly castings = new Map<string, ArenaAbility | undefined>();
  // The abilities of those known, by who knows what (BattleAbilities.listed).
  readonly lists = new Map<string, readonly ArenaAbility[]>();
  // These with the forms some fighters can cast, by which forms (Metamagic.repertoire): one list for all who can cast
  // alike, whichever fight asks, so that one known spell with a choice in it (Magic Missile, Dispel Magic) has not the
  // whole catalog indexed and looked over again for each fight and each trial of a reckoning.
  readonly repertoires = new Map<string, ArenaAbility[]>();
  // Whether this list is itself one of those.
  shared = false;
  private constructor(all: readonly ArenaAbility[]) {
    const byId = new Map<string, { a: ArenaAbility; at: number }>();
    this.ids = all.map(a => a.id);
    this.ids.forEach((id, at) => { if (!byId.has(id)) { byId.set(id, { a: all[at]!, at }); } });
    this.byId = byId;
  }
  static of(all: readonly ArenaAbility[]): AbilityIndex {
    let index = this.kept.get(all);
    if (index?.ids.length !== all.length) { this.kept.set(all, index = new AbilityIndex(all)); }
    return index;
  }
  static find(all: readonly ArenaAbility[], id: string): ArenaAbility | undefined {
    return this.of(all).byId.get(id)?.a;
  }
}
