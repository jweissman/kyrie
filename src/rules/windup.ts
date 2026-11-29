import type { CombatEvent, Fighter } from '../model';
import type { EffectContext } from '../effect-context';

// A heavy blow wound up (an ability with a windup: the she-bear's maul, a mummy's smash): its winder gathers itself
// for a turn, on its card ("winds up Smash at Wenna"), and lands it on its next. The company can answer it (OR-3304,
// the combat study of 29 November: a windup answered is the clearest choice a round can offer):
// - brace: one standing on guard (Defend) when it lands takes half its harm;
// - interrupt: a winder struck hard before it lands (a quarter of its strength or more in one turn of the company's,
//   or felled, knocked down or stunned: Battle.startTurn) loses the blow it was gathering;
// - take it, and strike meanwhile.
export interface Staggering { turn: number; history: CombatEvent[]; abilities: readonly { id: string; name: string }[] }
export class Windup {
  // Harm a wound-up blow does to one braced against it (whose last act was to stand on guard: Defend's own stance
  // runs out as a round begins, before a blow wound up in the last can land): half, rounded down, never below one
  // where any was dealt.
  static braced(target: Fighter, context: Pick<EffectContext, 'landing' | 'events'>, amount: number): number {
    if (!context.landing || amount <= 0) { return amount; }
    const last = context.events.findLast(e => e.type === 'action' && e.command.actor === target.id);
    return last?.type === 'action' && last.command.ability === 'defend' ? Math.max(1, Math.floor(amount / 2)) : amount;
  }
  // A winder that loses its turn (stunned, asleep, knocked out) loses the blow it was winding up.
  static lost(f: Fighter, at: Staggering): void {
    if (!f.windup) { return; }
    at.history.push({ type: 'interrupt', turn: at.turn, actor: f.id, target: f.windup.target,
      detail: at.abilities.find(a => a.id === f.windup!.ability)?.name ?? f.windup.ability });
    delete f.windup;
  }
  // Those of the other side whose blow wound up is broken by what the company's turn did to them (its events): each
  // struck for a quarter of its strength or more loses the blow, told as an interruption.
  static staggered(fighters: readonly Fighter[], events: readonly CombatEvent[], at: Staggering): void {
    for (const f of fighters.filter(x => x.windup && x.hp > 0 && x.team !== 'fighters')) {
      const harm = events.reduce((n, e) => n + (e.type === 'damage' && e.target === f.id ? e.amount : 0), 0);
      if (harm * 4 >= f.maxHp) { Windup.lost(f, at); }
    }
  }
}
