import type { Battle } from '../battle';
import { FightTurn } from '../fight-turn';
import { Figures } from '../figures';
import { FoeIntents } from '../foe-intents';
import { DangerSense } from '../presentation/danger-sense';
import type { CombatScreen } from '../presentation/screen-types';
import type { Pressing } from '../pressing';

// Why a fight pressed on was handed back, as each client says it: PressOn's reason, or, where that is the fight's turn,
// the turn in the words the fight itself says it in as it stands (FightTurn, by the standing's danger), so that no page
// says it two ways (OR-3302).
export class FightStopped {
  // The turn as it is said beside the fight's own standing, reckoned only once there is a turn to say.
  static turn(battle: Battle): string | undefined {
    return FightTurn.grind(battle.events, battle.state.combatants)
      && FightTurn.grind(battle.events, battle.state.combatants, DangerSense.of(battle).danger);
  }
  static why(pressed: Pressing, battle: Battle): string | undefined {
    return pressed.turned ? this.turn(battle) : pressed.halted;
  }
  // A page's fight as it waits on the player: why it stopped, what is coming, and the figure so far of one who
  // fights by them (Figures).
  static waits(combat: CombatScreen, battle: Battle, pressed: Pressing,
    called?: ReadonlyMap<string, string>): CombatScreen {
    const halted = pressed.turned ? combat.grind : pressed.halted;
    return { ...combat, ...halted ? { halted } : {}, coming: [...FoeIntents.lines(battle, called),
      ...Figures.lines(battle.view)] };
  }
}
