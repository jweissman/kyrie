import type { Journey, Taken } from '../session/journey';
import { EditFaults } from './edit-faults';
import { ToldLines, type ToldLine } from './told-lines';
import type { WhySources } from './why-sources';

// How things stood once a step was done: where the company was and when, and the choices there, by what each does.
export interface Standing { page: string; place: string; watch: number; offers?: Record<string, string> }
// A command of the way to a moment: what was asked, what the page told, how it came out, and every change it made.
// untold: an hour within a long wait, its page never built.
export interface KeptStep extends Standing { label: string; command: string; grave?: string; untold?: true;
  result: string; changes: string[]; lines?: ToldLine[] }
// A moment kept (`kyrie revise keep`): the play it was, as `kyrie play` is asked it, and all of the way to it.
// files: every authored file as it was then, by a hash of its text (EditFaults.files).
export interface Moment { args: string[]; files: Record<string, string>; opening: Standing; steps: KeptStep[] }

// A play kept a command at a time, so that the same commands may be asked again after an edit, though the words of a
// choice be what was edited (OR-13784).
export class KeptMoment {
  static async keep(journey: Journey, o: { args: string[]; steps: readonly string[]; sources?: WhySources })
    : Promise<Moment> {
    const files = EditFaults.files(), opening = this.opening(journey), steps: KeptStep[] = [];
    for (const step of o.steps) {
      const from = journey.taken.length;
      await journey.step(step);
      const taken = journey.taken.slice(from), told = o.sources && new ToldLines(journey.campaign, o.sources);
      for (const t of taken) {
        const last = t === taken.at(-1);
        steps.push({ ...this.step(journey, t, last), ...told && !t.untold ? { lines: await told.of(t) } : {} });
      }
    }
    return { args: o.args, files, opening, steps };
  }
  static opening(j: Journey): Standing { return this.standing(j, j.seen(), true); }
  // offers: whether it is the last of its step, where the journey stands to read the choices of.
  static step(j: Journey, t: Taken, offers: boolean): KeptStep {
    return { ...this.standing(j, t.untold ? '' : t.page, offers), label: t.label, command: t.command,
      ...t.grave ? { grave: t.grave } : {}, ...t.untold ? { untold: true as const } : {}, result: t.event.result,
      changes: [...t.event.changes, ...(t.event.npc ?? []).flatMap(n => n.changes ?? [])] };
  }
  private static standing(j: Journey, page: string, offers: boolean): Standing {
    return { page, place: j.at(j.campaign.playerActor ?? 'party') ?? '', watch: j.watch(),
      ...offers ? { offers: Object.fromEntries(j.choices().map(c => [c.command, c.full])) } : {} };
  }
}
