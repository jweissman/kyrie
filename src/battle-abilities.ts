import type { ArenaAbility } from 'kyr-lang';
import type { Command } from './model';

// A fight's abilities by id, each with its place in the fight's order, their ids once, and what each creature could do
// as the fight stands, kept until it moves on (an event, a turn, a round). A fight's hot path had filtered the whole
// catalog for every creature's every turn, listed its ids for every act, and worked out the one acting's commands for
// its choice, again to check the choice, and every intent's again after every act (yard-1201).
// The index of a list is made once for the list (the catalog's, every fight's but one carrying things to use up), never
// changed: every fight, and every one of a reckoning's up to 192, had indexed its four hundred abilities again.
type Indexed = { byId: ReadonlyMap<string, { a: ArenaAbility; at: number }>; ids: string[]; length: number };
export class BattleAbilities {
  private static readonly indexed = new WeakMap<readonly ArenaAbility[], Indexed>();
  private readonly byId: ReadonlyMap<string, { a: ArenaAbility; at: number }>;
  readonly ids: string[];
  private readonly could = new Map<string, { key: string; commands: Command[] }>();
  constructor(abilities: readonly ArenaAbility[]) {
    let index = BattleAbilities.indexed.get(abilities);
    if (index?.length !== abilities.length) {
      const byId = new Map<string, { a: ArenaAbility; at: number }>();
      abilities.forEach((a, at) => { if (!byId.has(a.id)) { byId.set(a.id, { a, at }); } });
      index = { byId, ids: abilities.map(a => a.id), length: abilities.length };
      BattleAbilities.indexed.set(abilities, index);
    }
    this.byId = index.byId; this.ids = index.ids;
  }
  get(id: string): ArenaAbility | undefined { return this.byId.get(id)?.a; }
  // The ability an act is of, the fight about to move on from what was kept of it.
  take(id: string): ArenaAbility | undefined { this.forget(); return this.get(id); }
  // Those known by id, in the fight's order, each once.
  listed(known: readonly string[]): ArenaAbility[] {
    return [...new Set(known)].flatMap(id => { const x = this.byId.get(id); return x ? [x] : []; })
      .sort((x, y) => x.at - y.at).map(x => x.a);
  }
  // What a creature could do, worked out only when the fight has moved on since (key), and given as copies.
  commands(id: string, key: string, work: () => Command[]): Command[] {
    let had = this.could.get(id);
    if (had?.key !== key) { had = { key, commands: work() }; this.could.set(id, had); }
    return had.commands.map(c => ({ ...c }));
  }
  forget(): void { this.could.clear(); }
}
