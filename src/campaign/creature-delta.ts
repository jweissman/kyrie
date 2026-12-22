import { Delta, type Changed, type WorldDelta } from 'kyr-lang';
import type { Creature } from '../creature';
import type { CreatureStore } from '../creature-store';

// What a command changed of its creatures, as values beside the world's (OR-10214; asks/2026-12-26-structure.md,
// family 1): a creature's state lives in its store (CreatureStore), not among the world's facts, and had stood
// outside the command's delta, so that a fight's hit points were nowhere in what the fight did. Joined into the
// command's delta where it is made (Campaign.complete, CommandResult.act), read from the creatures whose version
// moved since the command began (CreatureStore.moved): no other creature is read.
// Its names are the store's, never a world relation's (a module's own carries and wears are the world's): each begins
// `creature`, a word no module's relation or measure begins with (test/small/creature-delta), and the history writes
// them as it writes the world's ("- creatureHp(wenna) = 12", "+ creatureHp(wenna) = 7"):
// - creatureHp(creature): its hit points, a measure, gone at its value before and come at its value after;
// - creatureSlots(creature, level): its spell slots unspent at a spell level (1 the first), a measure as above;
// - creatureCondition(creature, condition): a condition come on it (+) or gone (-);
// - creatureCarries(creature, item, kind): a thing it holds, come or gone, by the thing's id and its kind;
// - creatureWears(creature, item): a thing it holds put on (+) or taken off (-);
// and, as measures (OR-10221): creatureLevel(creature), its level; creatureXp(creature), its experience;
// creatureMana(creature), its mana (a psion's power points among them); creatureGold(creature), the coin in its own
// purse (the company's count, quantity(actor, gold), is the world's, projected from these);
// creatureUses(creature, use), what it has used today of what it can do only so often a day (DailyUses: cast, its
// kind's own spells; else the ability by its id), 0 where none.
// A creature come into the store during the command (a module installed, a band drawn) is not among them: its coming
// is the world's (its facts projected), and it has no before.
export interface Moved { before: number; after: number }
export class CreatureDelta {
  static readonly names: readonly string[] = ['creatureHp', 'creatureSlots', 'creatureCondition', 'creatureCarries',
    'creatureWears', 'creatureLevel', 'creatureXp', 'creatureMana', 'creatureGold', 'creatureUses'];
  static readonly named: ReadonlySet<string> = new Set(CreatureDelta.names);
  // Whether a change is a creature's (one of names), not the world's.
  static is(c: Changed): boolean { return CreatureDelta.named.has(c.name); }
  // What changed of the creatures from was (the store as the command began: its checkpoint's copy) to now.
  static between(was: CreatureStore, now: CreatureStore): WorldDelta {
    const moved = now.moved(was);
    if (!moved.length) { return Delta.none; }
    const changes = moved.flatMap(id => was.has(id) && now.has(id) ? this.of(was.peek(id), now.peek(id)) : []);
    return changes.length ? Delta.made(changes) : Delta.none;
  }
  // One creature's changes, before to after.
  static of(before: Creature, after: Creature): Changed[] {
    const id = after.id, slots = Math.max(before.state.slots?.length ?? 0, after.state.slots?.length ?? 0);
    return [this.measure('creatureHp', [id], before.state.hp, after.state.hp),
      ...Array.from({ length: slots }, (_, i) => this.measure('creatureSlots', [id, String(i + 1)],
        before.state.slots?.[i] ?? 0, after.state.slots?.[i] ?? 0)),
      this.set('creatureCondition', id, this.conditions(before), this.conditions(after)),
      this.set('creatureCarries', id, this.carried(before), this.carried(after)),
      this.set('creatureWears', id, this.worn(before), this.worn(after)),
      this.measure('creatureLevel', [id], before.base?.level ?? 0, after.base?.level ?? 0),
      this.measure('creatureXp', [id], before.state.experience, after.state.experience),
      this.measure('creatureMana', [id], before.state.mana, after.state.mana),
      this.measure('creatureGold', [id], before.state.gold, after.state.gold),
      ...this.uses(before, after)].flat();
  }
  // What it has used today, by each use either day has (its spells, then each ability by its id).
  private static uses(before: Creature, after: Creature): Changed[][] {
    const was = before.state.daily, now = after.state.daily;
    if (!was && !now) { return []; }
    const keys = [...new Set(['cast', ...Object.keys(was?.used ?? {}), ...Object.keys(now?.used ?? {})])];
    return keys.map(k => this.measure('creatureUses', [after.id, k], this.used(was, k), this.used(now, k)));
  }
  private static used(daily: Creature['state']['daily'], use: string): number {
    return (use === 'cast' ? daily?.cast : daily?.used?.[use]) ?? 0;
  }
  // The hit points of each creature whose hit points the delta moved: before (its value gone) and after (come).
  static hp(delta: WorldDelta): Map<string, Moved> { return this.moved(delta, 'creatureHp'); }
  // A measure of each creature the delta moved (creatureXp, creatureMana, creatureGold: one argument), by the
  // creature: before and after.
  static moved(delta: WorldDelta, name: string): Map<string, Moved> {
    const out = new Map<string, Moved>();
    for (const c of Delta.named(delta, name)) {
      const id = c.args[0]!, was = out.get(id) ?? { before: c.value ?? 0, after: c.value ?? 0 };
      out.set(id, c.sign === '-' ? { ...was, before: c.value ?? 0 } : { ...was, after: c.value ?? 0 });
    }
    return out;
  }
  private static measure(name: string, args: string[], before: number, after: number): Changed[] {
    return before === after ? [] : [{ sign: '-', name, args, value: before }, { sign: '+', name, args, value: after }];
  }
  // Facts gone, then come, each by the creature and its own arguments.
  private static set(name: string, id: string, before: Map<string, string[]>, after: Map<string, string[]>):
    Changed[] {
    const out: Changed[] = [];
    for (const [k, rest] of before) { if (!after.has(k)) { out.push({ sign: '-', name, args: [id, ...rest] }); } }
    for (const [k, rest] of after) { if (!before.has(k)) { out.push({ sign: '+', name, args: [id, ...rest] }); } }
    return out;
  }
  private static conditions(c: Creature): Map<string, string[]> {
    return new Map(c.state.conditions.map(x => [x.id, [x.id]]));
  }
  private static carried(c: Creature): Map<string, string[]> {
    return new Map((c.state.inventory ?? []).map(i => [i.id, [i.id, i.definition]]));
  }
  private static worn(c: Creature): Map<string, string[]> {
    return new Map((c.state.inventory ?? []).filter(i => i.equipped).map(i => [i.id, [i.id]]));
  }
}
