import { CommandRefused } from '../campaign/command-refused';
import type { Journey } from '../session/journey';
import { InspectTool } from './inspect-tool';
import { KeptMoment, type KeptStep, type Moment, type Standing } from './kept-moment';

// One step as it was kept and as it is told now; what: how it comes out otherwise than in its words (its outcome, what
// it changed, where and when it leaves the company), choices: those there after it that are gone, new or said anew.
export interface Again { n: number; label: string; was: string; now: string; what: string[]; choices: string[] }
// parted: the step the way could not be gone on from, and why.
export interface Played { steps: Again[]; parted?: { n: number; label: string; why: string[] } }

// A kept moment's commands asked again of the world as it is written now (OR-13784), and each step set beside what was
// kept of it. The way is gone only as far as it is the same way: where a command is refused, or a step before the last
// leaves the world otherwise than it did, what comes after would be another play, and is not played.
export class MomentAgain {
  static async play(journey: Journey, kept: Moment): Promise<Played> {
    const opening = this.beside({ n: 0, label: 'where it begins' }, kept.opening, KeptMoment.opening(journey));
    const steps = [opening], total = kept.steps.length;
    if (opening.what.length) { return { steps, parted: { n: 0, label: opening.label, why: opening.what } }; }
    for (const [i, was] of kept.steps.entries()) {
      const at = { n: i + 1, label: was.label };
      let now: KeptStep;
      try { now = await this.step(journey, was); } catch (error) {
        return { steps, parted: { ...at, why: this.refused(journey, was, error as Error) } };
      }
      const again = this.beside(at, was, now, [...was.result === now.result ? [] : [`${was.result}, now ${now.result}`],
        ...this.differ(was.changes, now.changes)]);
      steps.push(again);
      if (again.what.length && i + 1 < total) { return { steps, parted: { ...at, why: again.what } }; }
    }
    return { steps };
  }
  private static async step(j: Journey, was: KeptStep): Promise<KeptStep> {
    const from = j.taken.length, paged = j.unpaged;
    j.unpaged = !!was.untold;
    try { await j.perform(was.command, was.label, was.grave); } finally { j.unpaged = paged; }
    const now = KeptMoment.step(j, j.taken[from]!, !!was.offers);
    return was.untold ? { ...now, page: '' } : now;
  }
  private static beside(at: { n: number; label: string }, was: Standing, now: Standing, what: string[] = []): Again {
    return { ...at, was: was.page, now: now.page, what: [...what,
      ...was.place === now.place ? [] : [`at ${was.place}, now at ${now.place}`],
      ...was.watch === now.watch ? [] : [`watch ${was.watch}, now ${now.watch}`]],
    choices: was.offers && now.offers ? this.choices(was.offers, now.offers) : [] };
  }
  private static differ(was: readonly string[], now: readonly string[]): string[] {
    return [...was.filter(c => !now.includes(c)).map(c => `no longer: ${c}`),
      ...now.filter(c => !was.includes(c)).map(c => `now also: ${c}`)];
  }
  private static choices(was: Record<string, string>, now: Record<string, string>): string[] {
    return [...Object.entries(was).flatMap(([c, label]) => now[c] === undefined ? [`gone: ${label}`]
      : now[c] === label ? [] : [`${label}, now ${now[c]}`]),
    ...Object.entries(now).filter(([c]) => was[c] === undefined).map(([, label]) => `new: ${label}`)];
  }
  // Why a command that was taken cannot be: no declaration of it now (and the choice of the same words there, if its id
  // is what was edited), or the first of its conditions that does not hold.
  private static refused(j: Journey, was: KeptStep, error: Error): string[] {
    if (!(error instanceof CommandRefused)) { return [error.message]; }
    const schema = was.command.split('(')[0]!, { reason } = error;
    const alike = j.choices().find(c => c.label === was.label);
    if (!j.campaign.module.actions.some(a => a.id === schema)) {
      return [`nothing is declared as ${schema} now`,
        ...alike ? [`a choice of the same words is offered: ${alike.command.split('(')[0]!}`] : []];
    }
    if (reason.kind === 'ended') { return [`the game is over by then: ${error.message}`]; }
    // Of the bindings nearest to being offered, what each fails (InspectTool), said once.
    const fails = InspectTool.report(j.campaign, `^${schema}$`).filter(l => l.startsWith('    '))
      .map(l => l.trim().replace(/^fails: /, ''));
    return [fails.length ? `it is not offered, as its condition fails: ${[...new Set(fails)].join('; ')}` : error.message];
  }
}
