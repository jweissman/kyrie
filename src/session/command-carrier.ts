import { Tactics } from '../tactics';
import type { Campaign } from '../campaign/campaign';
import type { CampaignEvent } from '../record';
import type { Battle } from '../battle';
import type { Command } from '../model';
import { Crossing } from '../campaign/crossing';
import { PlayerView } from '../presentation/player-view';
import { Focusing } from './focus';
import { Travel, type Journeyed } from './travel';
import { CommandCoordinator, type Given } from './command-coordinator';

// Chooses the next command for the player's side. Must return one of battle.legalCommands().
export type CombatController = (battle: Battle) => Promise<Command>;
// The act a command is of where the one who asks has it: a journey's leg's way (OR-1361), or the act a client sent
// with the row's id as its key (CommandCoordinator, OR-8696).
export type Known = string | { act: string };
// What the carrier works with of the session (PlaySession), given to it rather than reached for: its campaign, what the
// world held back taken up first where it must be (before), the one way it does a command once resolved (performed),
// and where it keeps the journey last set out on (journeyed; given none, that journey is over).
export interface Carrying {
  campaign: Campaign;
  before(command: string): Promise<void>;
  performed(command: string, controller: CombatController, id?: Known): Promise<CampaignEvent>;
  journeyed(done?: Journeyed): void;
}

// A command carried as it is given (Given.movement, OR-9503): a journey set out on from the map (travel:place) leg by
// leg; the session's own (an aim followed, the focus, a take-up); a leg of a journey, the one act that may cross into
// another hex, toward its leg's end alone; a kept step played again as it was played (a way gone by, a leg toward
// where it goes); and anything else as an act of the scene, which crosses into no other hex.
export class CommandCarrier {
  static auto(this: void, battle: Battle): Promise<Command> {
    return Promise.resolve(Tactics.choose(battle.state, battle.plain(battle.legalCommands())));
  }
  static async carried(s: Carrying, given: Given, controller: CombatController): Promise<CampaignEvent> {
    const { key: command, movement = 'local' } = given;
    if (!CommandCarrier.taking(command)) { await s.before(given.act ?? command); }
    if (command.startsWith('travel:')) { return this.journey(s, command.slice('travel:'.length), controller); }
    if (command.startsWith('dream:') || command.startsWith('follow:') || Focusing.is(command) || CommandCarrier.taking(command)) {
      return s.performed(command, controller);
    }
    // An act of the world after a journey: why the journey stopped is no longer how the company came to be here. Kept,
    // it was told again as the arrival by whatever read the session afresh ("The gnolls stand their ground and watch
    // you" at the foot of a stair, long after they were met a level above: OR-10661).
    s.journeyed();
    if (typeof movement === 'object') {
      const way = given.act ?? CommandCoordinator.act(s.campaign, command);
      return s.campaign.crossing.travelling(movement.leg, () => s.performed(command, controller, way));
    }
    // Resolved once, here: where it goes and the command itself read from the same act (a row's id had been found
    // again through the frame twice a command, OR-8750's census).
    const act = { act: CommandCoordinator.act(s.campaign, command, given.act) };
    const to = movement === 'kept' ? this.whither(s.campaign, command, act.act) : undefined;
    return to ? s.campaign.crossing.travelling(to, () => s.performed(command, controller, act))
      : s.performed(command, controller, act);
  }
  static taking(command: string): boolean { return command.startsWith('take-up:'); }
  // A journey (travel:place), as the page sets out on one from the map: leg by leg (Travel.go), its last told.
  // Each leg's fight is the player's, as on the page: the terminal's journeys had fought it for them (Wynn struck at
  // Tenebraetumulo's door with no choice put: M21's playability investigation).
  private static async journey(s: Carrying, destination: string, controller: CombatController):
    Promise<CampaignEvent> {
    const done = await Travel.go({ campaign: s.campaign, perform: this.leg.bind(this, { s, controller }) },
      destination);
    s.journeyed(done);
    // None taken: a wait, where the company can wait; else what was last told (one held where it lies cannot).
    const held = !PlayerView.only(s.campaign, CommandCarrier.waits).some(c => c.choice.id === 'wait');
    const last = done.legs.at(-1)?.event ?? (held ? s.campaign.history.at(-1) : undefined);
    // Told with what its legs before brought (see Travel.way): a copy, not the campaign's record.
    const way = Travel.way(done);
    return last ? way.length ? { ...last, way } : last : s.performed('wait', controller);
  }
  // A leg of a journey, as Travel.go takes it (its words aside), its fight the controller's.
  private static leg(by: { s: Carrying; controller: CombatController }, command: string, _said: string, id: string) {
    return by.s.performed(command, by.controller, id);
  }
  // Whether the company can wait: the wait's rows alone, not the whole frame (PlayerView.only).
  private static readonly waits: ReadonlySet<string> = new Set(['wait']);
  // Where an offered command goes, if it goes anywhere.
  static whither(campaign: Campaign, command: string, act?: string): string | undefined {
    const id = CommandCoordinator.act(campaign, command, act);
    const action = campaign.offered().find(a => a.id === id);
    return action && Crossing.whither(action);
  }
}
