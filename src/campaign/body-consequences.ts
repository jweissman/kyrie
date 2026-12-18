import type { WorldDelta } from 'kyr-lang';
import type { CombatEvent } from '../model';
import type { CreatureStore } from '../creature-store';
import { Advancement } from '../rules/advancement';
import { CreatureDelta, type Moved } from './creature-delta';
import type { ActConsequence } from './act-consequences';

// What a command did to the company's bodies, typed, from what it changed of its creatures (CreatureDelta, OR-10221),
// never from a comparison of its own (OR-10210; asks/2026-12-26-structure.md, family 1): experience and mana risen or
// fallen, each of one of the company by its creature, and a level earned by the experience it gained, not yet taken (a
// level is taken at a sheltered rest: Advancement.train). Its coin is the world's count (quantity(actor, gold),
// projected from the purses: ActConsequences.counted), told with the rest of what the company holds.
// Each is covered by its own line where the part's events tell it whole (a gain of experience or of mana by so much, a
// fight its caster fought: the spell told), else told by the engine (ToldConsequences); a level earned is always the
// engine's, said where it is earned (impatient-presser-v3-1, P96-P125: past a thousand, no word of a second level).
// And hit points risen or fallen by an act outside a fight (health, OR-10271; careful-reader-v3-6, P107: a sprig of
// bay laid on, 1 to 4 of 12): covered where the part's own heals and wounds to them come to the amount, else told by
// the engine. A fight's are its blows', told by its lines (ToldContract.wounds).
export class BodyConsequences {
  // party: the company's creatures; now: the store after the part; combat: the part's own events, as shown.
  static of(delta: WorldDelta, now: CreatureStore, party: readonly string[],
    combat: readonly CombatEvent[]): ActConsequence[] {
    if (!delta.changes.length) { return []; }
    const xp = CreatureDelta.moved(delta, 'creatureXp'), mana = CreatureDelta.moved(delta, 'creatureMana');
    return [...party.filter(id => now.has(id) && (xp.has(id) || mana.has(id))).flatMap(id => {
      const c = now.peek(id), x = xp.get(id), m = mana.get(id), next = Advancement.threshold(c.base.level + 1);
      return [...x ? [this.moved('experience', { who: id, name: c.name }, x, combat)] : [],
        ...x && x.before < next && x.after >= next ? [{ kind: 'level-ready' as const, who: id, name: c.name,
          level: c.base.level + 1, handled: 'told' as const }] : [],
        ...m ? [this.moved('mana', { who: id, name: c.name }, m, combat)] : []];
    }), ...this.health(delta, now, party, combat)];
  }
  // Each of the company's hit points moved, where the part is no fight (no blow struck in it, no fight's end).
  private static health(delta: WorldDelta, now: CreatureStore, party: readonly string[],
    combat: readonly CombatEvent[]): ActConsequence[] {
    if (combat.some(e => this.fought.has(e.type))) { return []; }
    const hp = CreatureDelta.hp(delta);
    return party.filter(id => now.has(id) && hp.has(id)).map(id => {
      const c = now.peek(id), m = hp.get(id)!, amount = m.after - m.before;
      // Told by the part's own last heal or wound to them, where it leaves them as the command did.
      const last = combat.findLast(e => (e.type === 'heal' || e.type === 'damage') && e.target === id);
      const shown = last && 'hp' in last && last.hp === m.after;
      return { kind: 'health' as const, who: id, name: c.name, amount, left: m.after, most: c.base.maxHp,
        handled: shown ? 'covered' as const : 'told' as const };
    });
  }
  // What makes a part a fight: a blow struck, or a fight begun or ended in it.
  private static readonly fought: ReadonlySet<CombatEvent['type']> = new Set(['initiative', 'attack', 'end']);
  private static moved(kind: 'experience' | 'mana', of: { who: string; name: string }, m: Moved,
    combat: readonly CombatEvent[]): ActConsequence {
    const amount = m.after - m.before, shown = this.shown(kind, of.who, amount, combat);
    return { kind, ...of, amount, left: m.after, handled: shown ? 'covered' : 'told' };
  }
  // Told by the part's own events: gains of it to them that come to the amount, or (mana spent) a fight they acted in,
  // whose lines tell each spell cast.
  private static shown(kind: 'experience' | 'mana', who: string, amount: number,
    combat: readonly CombatEvent[]): boolean {
    const gained = combat.reduce((n, e) => e.type === 'gain' && e.target === who && e.visibility !== 'private'
      && (e.detail === kind || e.detail.startsWith(`${kind}: `)) ? n + (e.amount ?? 0) : n, 0);
    return gained === amount || (kind === 'mana' && amount < 0 && combat.some(e => e.type !== 'gain' && 'actor' in e
      && e.actor === who && e.visibility !== 'private'));
  }
}
