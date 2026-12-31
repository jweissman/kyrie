import type { Battle } from '../battle';
import { Peril } from '../peril';
import { PressOn } from '../press-on';
import { ReckonSample } from './reckon-sample';

// Whether a fight played out to be reckoned would itself have warned of one of the company: before a turn of theirs,
// the blows declared or gathered against someone could bring them down at a chance the fight says (Peril.worth), which
// is what its page tells ("That could bring Caradoc down") and what pressing on halts for (PressOn). A forecast had
// asked only who fell. A gathered blow is nearly always broken by a company of four, so that none fell in thirty
// fights, "It is no match for you" was said of it, and its first round said that Caradoc could fall (OR-14025: of
// 133 such forecasts over companies of the first five levels, 24 warned of somebody in every fight).
export class Warned {
  // The fights of a reckoning looked on at: one that plays more is near a line of its odds, and is never easily won.
  static readonly fights = ReckonSample.grazes;
  // Whom it was first said of, by their id.
  whom: string | undefined;
  look(battle: Battle): void {
    if (this.whom) { return; }
    // The most those blows could do between them first, which is quickly read.
    const view = battle.view, most = this.most(battle, view);
    this.whom = view.combatants.find(f => f.team === 'fighters' && f.hp > 0 && f.hp <= most
      && Peril.material(battle, f, Peril.aimed(battle, f)))?.id;
  }
  // What each foe's declared move comes to at its most, read once in a fight.
  private readonly worst = new Map<string, number>();
  private most(battle: Battle, { combatants, intents, order = [] }: Battle['view']): number {
    return combatants.reduce((n, foe) => {
      const id = foe.team === 'fighters' || foe.hp === 0 ? undefined : (foe.windup ?? intents?.[foe.id])?.ability;
      if (!id) { return n; }
      const key = `${foe.id}:${id}`, ability = this.worst.has(key) ? undefined : battle.repertoire.find(a => a.id === id);
      const worst = this.worst.get(key) ?? (ability ? PressOn.worst(foe, ability) : 0);
      this.worst.set(key, worst);
      return n + worst * Math.max(1, order.filter(x => x === foe.id).length);
    }, 0);
  }
  // Whom the fights played warn of oftenest, where one in ten of them or more warns of anyone (as often as a blow must
  // land for a fight to speak of it); else nobody.
  static of(played: readonly { warned?: string | undefined }[]): string | undefined {
    const looked = played.slice(0, Warned.fights), over = looked.flatMap(t => t.warned ?? []);
    const count = new Map<string, number>();
    if (!over.length || over.length < Peril.worth * looked.length) { return undefined; }
    for (const id of over) { count.set(id, (count.get(id) ?? 0) + 1); }
    return [...count].sort((a, b) => b[1] - a[1])[0]![0];
  }
}
