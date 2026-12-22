import type { Command } from '../model';
import type { Battle } from '../battle';
import { Tactics } from '../tactics';

// The blow a player who only ever presses Attack strikes: the first of the company's own weapon attacks the fight
// offers (melee or ranged, as its arms have it), never an ability. The careful readers fought Morrow's yard so, and
// lost it four runs in five under "you would likely beat Captain Morrow" (careful-reader-v3-7, P57-P88): the game's
// own tactics ("Whole fight") won it eight fights in ten from where they stood, plain blows not seven, and the yard's
// dice, keyed by the fight's identity, are the same in every run, so a plain player lost it every time. A reckoning
// plays its fights both ways by turns (DangerSense), and a calibration holds its words to each (ForecastCalibration).
// One who casts plays as the game's tactics do, plainly or not: the obvious row of a calling of spells is a spell, and
// a sixteenth-level mage striking with a staff had made the Eye's dragon lost where the party wins it eight fights in
// ten (test/the-eye).
export class PlainBlows {
  static readonly kinds: ReadonlySet<string> = new Set(['melee', 'ranged', 'attack']);
  static of(legal: readonly Command[]): Command | undefined {
    return legal.find(c => PlainBlows.kinds.has(c.ability));
  }
  // The plain blow of whoever acts now, where they strike plainly (none for one who casts: the tactics' turn).
  static turn(battle: Battle, legal: readonly Command[]): Command | undefined {
    const view = battle.view, f = view.combatants.find(c => c.id === view.actor);
    return f && PlainBlows.casts(f) ? undefined : PlainBlows.of(legal);
  }
  static casts(f: { maxMana?: number; maxSlots?: number[] }): boolean {
    return (f.maxMana ?? 0) > 0 || (f.maxSlots ?? []).some(n => n > 0);
  }
  // A fight played out until nothing is left to do: the company's every turn its plain blow (plain), else as the game's
  // tactics choose; the foes each by the blow it has shown it means (Battle.chosen).
  static fight(battle: Battle, company: ReadonlySet<string>, plain?: boolean): void {
    for (let actor = battle.acting; actor; actor = battle.acting) {
      // A foe's blow is the one it means, most turns: what else it could do is not worked out to strike it.
      if (!company.has(actor)) { battle.step(battle.chosen()); continue; }
      const legal = battle.legalCommands(), blow = plain ? PlainBlows.turn(battle, legal) : undefined;
      battle.step(blow ?? Tactics.choose(battle.view, battle.plain(legal)));
    }
  }
}
