import type { Campaign } from './campaign';
import { JoinedCheck } from './joined-check';
import { ModuleInstallations } from './module-installations';

// The checks of a life begun in the page, made after its first frame (OR-12320). What a world declares is checked as it
// is made, each module as it is compiled and then the whole they join, and a check says only yes or no: nothing the
// first frame shows, nor any act after it, reads one, and they had been a tenth of the wait for it. So a life whose
// host asks it (Assembly.owes: the page's worker alone, web/engine/engine-worker.ts) keeps each check to be made while
// the player reads: the same checks, in their order, with the words they would have said, one module at a time. Every
// other start, a spec's, a gate's or the terminal's, checks first and is refused by what fails.
// What is installed while any is owed (the stories held through the first frame) owes its own too; once all are made,
// each module is checked as it is installed. A module that joins the world by a crossing first has them all made
// (Campaign.install), as if they had been made at the start.
export type Owing = (check: () => void) => void;
export class OwedChecks {
  // How many were put off and how many of those were made since, for the spec that holds the first frame to none.
  static readonly counts = { owed: 0, made: 0 };
  private readonly checks: (() => void)[] = [];
  // A module's own checks, what fails in them said of its files (explain), as when it is compiled.
  owing(explain: (error: unknown) => unknown): Owing { return this.owe.bind(this, explain); }
  private owe(explain: (error: unknown) => unknown, check: () => void): void {
    OwedChecks.counts.owed++;
    this.checks.push(() => { try { check(); } catch (error) { throw explain(error); } });
  }
  // The next made; whether one was left.
  private next(): boolean {
    const check = this.checks.shift();
    if (!check) { return false; }
    OwedChecks.counts.made++; check();
    return true;
  }
  // A country made for another life, taken up by this one: what is still owed of it is this life's to make, now where
  // it owes none.
  static taken(country: Campaign, owed: OwedChecks | undefined): void {
    if (owed) { country.owed ??= owed; } else { this.made(country); }
  }
  // Those owed made at once, before a module is joined that is checked with the whole.
  static made(campaign: Campaign): void {
    const { owed } = campaign;
    campaign.owed = undefined;
    while (owed?.next()) { /* each in its order */ }
  }
  // Each a step, and the joined whole last, after which none is owed. What fails is given to `failed`, and the rest
  // are made all the same.
  static *steps(campaign: Campaign, failed: (error: unknown) => void): Generator<void> {
    const { owed } = campaign;
    while (owed && campaign.owed === owed) {
      try { campaign.within(() => { if (!owed.next()) { OwedChecks.whole(campaign); } }); } catch (error) {
        failed(error);
      }
      yield;
    }
  }
  private static whole(campaign: Campaign): void {
    campaign.owed = undefined;
    if (!JoinedCheck.held(campaign.module)) { ModuleInstallations.check(campaign.module, campaign.world); }
  }
}
