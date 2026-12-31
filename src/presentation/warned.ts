import type { Battle } from '../battle';
import { Peril } from '../peril';
import { PressOn } from '../press-on';

// Whether a fight played out to be reckoned would itself have warned of one of the company: before a turn of theirs,
// the blows declared or gathered against someone could bring them down at a chance the fight says (Peril.worth), which
// is what its page tells ("That could bring Caradoc down") and what pressing on halts for (PressOn). A forecast had
// asked only who fell. A gathered blow is nearly always broken by a company of four, so that none fell in thirty
// fights, "It is no match for you" was said of it, and its first round said that Caradoc could fall (OR-14025: of
// 133 such forecasts over companies of the first five levels, 24 warned of somebody in every fight).
export class Warned {
  // Whom it was first said of, by their id.
  whom: string | undefined;
  look(battle: Battle): void {
    if (this.whom) { return; }
    // The most those blows could do first, which is quickly read (as PressOn asks it).
    const threat = PressOn.threat(battle);
    this.whom = battle.view.combatants.find(f => f.team === 'fighters' && f.hp > 0
      && (threat.get(f.id)?.harm ?? 0) >= f.hp && Peril.material(battle, f, Peril.aimed(battle, f)))?.id;
  }
  // Whom the fights played warn of oftenest, where one in ten of them or more warns of anyone (as often as a blow must
  // land for a fight to speak of it); else nobody.
  static of(played: readonly { warned?: string | undefined }[]): string | undefined {
    const over = played.flatMap(t => t.warned ?? []), count = new Map<string, number>();
    if (!over.length || over.length < Peril.worth * played.length) { return undefined; }
    for (const id of over) { count.set(id, (count.get(id) ?? 0) + 1); }
    return [...count].sort((a, b) => b[1] - a[1])[0]![0];
  }
}
