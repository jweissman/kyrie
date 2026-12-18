import type { Command } from '../model';
import type { Battle } from '../battle';
import { Tactics } from '../tactics';

// The blow a player who only ever presses Attack strikes: the first of the company's own weapon attacks the fight
// offers (melee or ranged, as its arms have it), never an ability. The careful readers fought Morrow's yard so, and
// lost it four runs in five under "you would likely beat Captain Morrow" (careful-reader-v3-7, P57-P88): the game's
// own tactics ("Whole fight") won it eight fights in ten from where they stood, plain blows not seven, and the yard's
// dice, keyed by the fight's identity, are the same in every run, so a plain player lost it every time. A reckoning
// plays its fights both ways by turns (DangerSense), and a calibration holds its words to each (ForecastCalibration).
export class PlainBlows {
  static readonly kinds: ReadonlySet<string> = new Set(['melee', 'ranged', 'attack']);
  static of(legal: readonly Command[]): Command | undefined {
    return legal.find(c => PlainBlows.kinds.has(c.ability));
  }
  // A fight played out until nothing is left to do: the company's every turn its plain blow (plain), else as the game's
  // tactics choose; the foes each by the blow it has shown it means (Battle.chosen).
  static fight(battle: Battle, company: ReadonlySet<string>, plain?: boolean): void {
    for (let legal = battle.legalCommands(); legal.length; legal = battle.legalCommands()) {
      const own = company.has(battle.view.actor);
      battle.step(own ? (plain ? PlainBlows.of(legal) : undefined) ?? Tactics.choose(battle.view, battle.plain(legal))
        : battle.chosen());
    }
  }
}
