import type { CampaignEvent } from '../../src/record/command-event';
import type { CombatController, PlaySession } from '../../src/session/play-session';

// A spec's step through the session's one public lifecycle (PlaySession.command, OR-9503), its event alone, told
// nothing (Given.quiet) and its frame read, if at all, before the next (Given.unsealed): the specs' way in where they
// had called the session's perform and leg, retired from its public surface (test/small/one-lifecycle).
export class Played {
  // As a step is played (Movement's 'kept': a way that goes somewhere a leg toward it), the act's own where it is had.
  static async leg(s: PlaySession, command: string, controller?: CombatController, act?: string):
    Promise<CampaignEvent> {
    const given = { key: command, ...act ? { act } : {}, movement: 'kept' as const, quiet: true as const,
      unsealed: true as const };
    return (await s.command(given, controller)).result;
  }
  // As a local act of the scene (a journey's leg within Travel.go is carried by the journey's own crossing).
  static async perform(s: PlaySession, command: string, controller?: CombatController): Promise<CampaignEvent> {
    return (await s.command({ key: command, quiet: true, unsealed: true }, controller)).result;
  }
}
