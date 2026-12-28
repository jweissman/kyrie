import { AimAnswer, type Answer } from './aim-answer';
import { AimBesides } from './aim-besides';
import type { AimCase } from './aim-case';
import { AimClears } from './aim-clears';
import type { Candidate } from './promotion';
import { Counted } from '../counted';
import { FictionalTime } from '../time';
import { Words } from './words';

// The page at a way that is shut now and that the company can have open (AimClears, OR-13050): waited for beside it,
// gold; and wherever else the step is for the sake of it, why.
export class AimShutNow {
  private static readonly hour = 60;
  // The way open in a while, and the company at it: the wait is the step.
  static wait(c: AimCase): Answer | undefined {
    const { clears } = c.lead;
    if (clears?.opens === undefined || clears.from !== c.here) { return undefined; }
    const said = AimClears.said(c.campaign, c.here, clears), wait = this.waiting(c, clears.opens);
    return !wait ? AimAnswer.stands(AimAnswer.plain(c.acts), said)
      : AimAnswer.needed(AimAnswer.gold(AimBesides.of(c.acts), wait, `${said} Wait for it here.`));
  }
  // The longest wait that goes no more than an hour past it.
  private static waiting({ open, campaign }: AimCase, opens: number): Candidate | undefined {
    const left = (opens - campaign.elapsed) * FictionalTime.minutesPerTick;
    return open.filter(x => x.kind === 'wait' && !x.barred && !!x.minutes && x.minutes < left + this.hour)
      .toSorted((a, b) => b.minutes! - a.minutes!)[0];
  }
  // Beside a threat that stands the company off (AimStandoff): both said, for it is no place to wait.
  static threatened(c: AimCase, said: string): string {
    const { clears } = c.lead, why = clears && AimClears.said(c.campaign, c.here, clears), by = c.screen.warned?.by ?? '';
    return !why ? said : clears.opens === undefined || clears.from !== c.here ? `${why} ${said}`
      : `${why} ${Words.upper(by)} will not let you wait here: fight ${Counted.several(by) ? 'them' : 'it'}, or wait `
        + 'somewhere else.';
  }
  // Any other step for the sake of it, with why, where nothing else is said.
  static told(c: AimCase, answer: Answer): Answer {
    const { clears } = c.lead, on = 'again' in answer ? undefined : answer.continuance;
    return !clears || !on || on.kind === 'frontier' || on.said ? answer
      : { ...answer, continuance: { ...on, said: AimClears.said(c.campaign, c.here, clears), need: true } };
  }
}
