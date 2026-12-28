import type { Runner, Said } from '../../src/cli/runner';
import { LeaveWalked } from '../../src/session/leave-walked';

// A leave a walk takes that the page has no row for (OR-13285): of somebody whose talk is over already it is passed
// over; of somebody whose talk is open, and who waits on no answer, it is the turn from it to the place's own rows. Of
// anybody else it is a step not offered, and the walk fails there.
export class LeavesWalked {
  private static readonly by = new WeakMap<Runner, LeaveWalked>();
  static async of(r: Runner, step: string): Promise<Said | undefined> {
    if (!LeaveWalked.step.test(step)) { return undefined; }
    const { focus, campaign } = r.session, name = LeaveWalked.named(step);
    const open = focus.kind === 'talk' && LeaveWalked.is(campaign, focus.with, name);
    if (open) { return this.asked(r, '{"act":"focus:place"}'); }
    return this.passed(r, who => LeaveWalked.is(campaign, who, name));
  }
  // Passed over, of whoever it is, as a command names them.
  static async passed(r: Runner, is: (who: string) => boolean): Promise<Said | undefined> {
    const left = this.by.get(r) ?? new LeaveWalked();
    this.by.set(r, left);
    return left.over(r.session.campaign, is) ? this.asked(r, '{"look":true}') : undefined;
  }
  private static async asked(r: Runner, line: string): Promise<Said | undefined> {
    const said = await r.ask(line);
    return 'error' in said ? undefined : said;
  }
}
