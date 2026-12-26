import { Delta, type WorldDelta } from 'kyr-lang';
import type { CombatEvent } from '../model';
import type { CreatureStore } from '../creature-store';
import { Advancement } from '../rules/advancement';
import { Conditions } from '../ports/conditions';
import { CreatureDelta, type Moved } from '../record/creature-delta';
import { ToldWitness, type Witness } from '../record/told-witness';
import { ActConsequences } from './act-consequences';
import type { ActConsequence } from '../record/act-consequence';

// One of the company, as the part left them, and what the part's own record holds.
interface Body { who: string; name: string; most: number; combat: readonly CombatEvent[] }
// What a command did to the company's bodies, typed, from what it changed of its creatures (CreatureDelta, OR-10221),
// never from a comparison of its own (OR-10210; asks/2026-12-18-structure.md, family 1): experience and mana risen or
// fallen, each of one of the company by its creature; a level earned by the experience it gained, not yet taken (a
// level is taken at a sheltered rest: Advancement.train), and one taken; hit points risen or fallen (OR-10271); and
// each condition come on them or gone (a torch lit or burnt out, a fever, a blessing). Its coin is the world's count
// (quantity(actor, gold), projected from the purses: ActConsequences.counted), told with the rest of what the company
// holds.
// Each is covered by the part's own record where that tells it whole, and names the event that does (ToldWitness): a
// gain of experience or of mana by so much; a fight its caster fought (the spell told); the last blow, heal or return
// that leaves them where the command did, in a fight or out of one; a condition's own beginning or end. Else it is
// told by the engine (ToldConsequences). A level is always the engine's: earned, said where it is earned
// (impatient-presser-v3-1, P96-P125: past a thousand, no word of a second level), and taken, said where it is taken
// (its gain's own line is the log's).
export class BodyConsequences {
  // party: the company's creatures; now: the store after the part; combat: the part's own events, as shown.
  static of(delta: WorldDelta, now: CreatureStore, party: readonly string[],
    combat: readonly CombatEvent[]): ActConsequence[] {
    if (!delta.changes.length) { return []; }
    const [xp, mana, level, hp] = ['creatureXp', 'creatureMana', 'creatureLevel', 'creatureHp']
      .map(n => CreatureDelta.moved(delta, n)) as [Map<string, Moved>, Map<string, Moved>, Map<string, Moved>,
        Map<string, Moved>];
    const bodies = party.filter(id => now.has(id)).map((who): Body => {
      const c = now.peek(who);
      return { who, name: c.name, most: c.base.maxHp, combat };
    });
    return [...bodies.flatMap(b => {
      const at = now.peek(b.who).base.level, x = xp.get(b.who), m = mana.get(b.who), l = level.get(b.who);
      return [...x ? [this.moved('experience', b, x), ...this.earned(b, x, at)] : [],
        ...m ? [this.moved('mana', b, m)] : [],
        ...l ? [{ kind: 'level' as const, who: b.who, name: b.name, level: l.after, ...this.grown(b)
          ? { hp: { gained: this.grown(b), most: b.most } } : {}, handled: 'told' as const }] : []];
    }), ...bodies.flatMap(b => hp.has(b.who) ? this.health(b, hp.get(b.who)!) : []),
    ...bodies.flatMap(b => this.conditions(b, delta))];
  }
  private static earned(b: Body, x: Moved, level: number): ActConsequence[] {
    const next = Advancement.threshold(level + 1);
    return x.before < next && x.after >= next ? [{ kind: 'level-ready', who: b.who, name: b.name, level: level + 1,
      handled: 'told' }] : [];
  }
  // The hit points a level taken gave.
  private static grown(b: Body): number {
    return b.combat.reduce((n, e) => n
      + (e.type === 'gain' && e.target === b.who && e.detail.startsWith('level ') ? e.amount ?? 0 : 0), 0);
  }
  // Hit points moved: told by the part's own last blow, heal or return, where it leaves them as the command did (less
  // what a level taken after it gave, which is the level's); else by the engine, from where that last one left them.
  private static health(b: Body, m: Moved): ActConsequence[] {
    const last = b.combat.flatMap(e => this.left(e, b.who)).at(-1), grown = this.grown(b);
    const amount = m.after - m.before, c = { kind: 'health' as const, who: b.who, name: b.name, amount, left: m.after,
      most: b.most };
    if (last === undefined && grown && amount === grown) { return []; }
    return [last !== undefined && last + grown === m.after
      ? { ...c, handled: 'covered', witness: `fight:hp:${b.who}:${last}` }
      : { ...c, amount: last === undefined || last === m.after ? amount : m.after - last, handled: 'told' }];
  }
  private static left(e: CombatEvent, who: string): number[] {
    if ((e.type === 'heal' || e.type === 'damage') && e.target === who) { return [e.hp]; }
    return e.type === 'revive' && e.target === who && e.amount !== undefined ? [e.amount] : [];
  }
  // A condition come or gone: told by its own event, whatever name the record calls it by.
  private static conditions(b: Body, delta: WorldDelta): ActConsequence[] {
    return Delta.named(delta, 'creatureCondition').filter(c => c.args[0] === b.who).map(c => {
      const condition = c.args[1]!, gained = c.sign === '+', id = Conditions.resolve(condition);
      const e = b.combat.findLast(x => (gained ? x.type === 'status' : x.type === 'expire' || x.type === 'remove')
        && 'target' in x && x.target === b.who && 'detail' in x && Conditions.resolve(x.detail) === id);
      const told: ActConsequence = { kind: 'condition', who: b.who, name: b.name, condition, gained, handled: 'told' };
      return e ? ActConsequences.covered(told, ToldWitness.fight(e)[0]!) : told;
    });
  }
  private static moved(kind: 'experience' | 'mana', b: Body, m: Moved): ActConsequence {
    const amount = m.after - m.before, witness = this.shown(kind, b, amount);
    const c: ActConsequence = { kind, who: b.who, name: b.name, amount, left: m.after, handled: 'told' };
    return witness ? ActConsequences.covered(c, witness) : c;
  }
  // Told by the part's own events: gains of it to them that come to the amount, or (mana spent) a fight they acted in,
  // whose lines tell each spell cast.
  private static shown(kind: 'experience' | 'mana', { who, combat }: Body, amount: number): Witness | undefined {
    const gain: Witness = `fight:gain:${who}:${kind}`, acted: Witness = `fight:acted:${who}`;
    const gained = combat.reduce((n, e) => e.type === 'gain' && ToldWitness.fight(e).includes(gain)
      ? n + (e.amount ?? 0) : n, 0);
    return gained === amount ? gain : kind === 'mana' && amount < 0
      && combat.some(e => ToldWitness.fight(e).includes(acted)) ? acted : undefined;
  }
}
