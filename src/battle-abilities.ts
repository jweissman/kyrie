import type { ArenaAbility } from 'kyr-lang';
import type { Command } from './model';
import { Spellcasting } from './rules/spellcasting';
import { Parley } from './parley';
import { AbilityIndex } from './rules/ability-index';

// What one creature could do as the fight stood (key), and those it knew by id, with the abilities they are.
interface Could { key?: string; commands: readonly Command[]; known: readonly string[]; list: readonly ArenaAbility[] }
// A fight's abilities by id, each with its place in the fight's order, their ids once, and what each creature could do
// as the fight stands, kept until it moves on (an event, a turn, a round). A fight's hot path had filtered the whole
// catalog for every creature's every turn, listed its ids for every act, and worked out the one acting's commands for
// its choice, again to check the choice, and every intent's again after every act (yard-1201).
export class BattleAbilities {
  // These actions belong to a fight. No class learns them and each has its own eligibility rule.
  private static readonly expanded = new WeakMap<ArenaAbility[], ArenaAbility[]>();
  static standard(base: ArenaAbility[]): ArenaAbility[] {
    const known = this.expanded.get(base);
    if (known) { return known; }
    const extra = [Parley.ability, Spellcasting.maintenance].filter(a => !base.some(b => b.id === a.id));
    const all = extra.length ? [...base, ...extra] : base;
    this.expanded.set(base, all);
    return all;
  }
  private readonly byId: ReadonlyMap<string, { a: ArenaAbility; at: number }>;
  readonly ids: string[];
  private readonly lists: Map<string, readonly ArenaAbility[]>;
  private readonly could = new Map<string, Could>();
  constructor(abilities: readonly ArenaAbility[]) {
    const index = AbilityIndex.of(abilities);
    this.byId = index.byId; this.ids = index.ids; this.lists = index.lists;
  }
  get(id: string): ArenaAbility | undefined { return this.byId.get(id)?.a; }
  // The ability an act is of, the fight about to move on from what was kept of it.
  take(id: string): ArenaAbility | undefined { this.forget(); return this.get(id); }
  private of(id: string): Could {
    let could = this.could.get(id);
    if (!could) { this.could.set(id, could = { commands: [], known: [], list: [] }); }
    return could;
  }
  // Those a creature knows by id, in the fight's order, each once.
  // Made once for the same ones known, whichever fight of these abilities asks: a creature knows the same most of a
  // fight, and through every one of a forecast's.
  listed(id: string, known: readonly string[]): readonly ArenaAbility[] {
    const could = this.of(id);
    if (known.length !== could.known.length || known.some((x, i) => x !== could.known[i])) {
      could.known = known; could.list = this.found(known);
    }
    return could.list;
  }
  private found(known: readonly string[]): readonly ArenaAbility[] {
    const key = known.join(' ');
    let list = this.lists.get(key);
    if (!list) {
      list = [...new Set(known)].flatMap(id => { const x = this.byId.get(id); return x ? [x] : []; })
        .sort((x, y) => x.at - y.at).map(x => x.a);
      if (this.lists.size >= BattleAbilities.most) { this.lists.clear(); }
      this.lists.set(key, list);
    }
    return list;
  }
  private static readonly most = 500;
  // What a creature could do, worked out only when the fight has moved on since (key), to be read only.
  commands(id: string, key: string, work: () => readonly Command[]): readonly Command[] {
    const could = this.of(id);
    if (could.key !== key) { could.commands = work(); could.key = key; }
    return could.commands;
  }
  // Whether a command is one of those themselves, the fight not moved on since.
  holds(command: Command, key: string): boolean {
    const had = this.could.get(command.actor);
    return had?.key === key && had.commands.includes(command);
  }
  forget(): void { for (const could of this.could.values()) { could.key = undefined; } }
}
