import { Narration, type Tidied } from '../presentation/narration';
import { Narrator } from '../presentation/narrator';
import type { ActionFeedback } from '../presentation/action-feedback';
import type { CampaignEvent } from '../record';
import type { Entry } from '../creation/protocol';
import { FightBegun } from '../presentation/fight-begun';
import { Voice } from '../narrative/voice';

export interface Said {
  id: number; said: string; move: boolean; moved: boolean; place: string; placeName: string; elapsed: number;
  // The label leaves out what it is about ("Take", in a list headed by the thing): the action's own name says it.
  named?: boolean;
}

// What a command leaves on the page. The page echoes what the company did, then tells what came of it, once: a
// thing learned is noted in the margin rather than told twice, coin spent is a note, and a walk from one room to
// the next is just the arrival.
export class PlayTranscript {
  // A line given as words alone (what it gained, its event's: see ActionFeedback.immediate).
  private static as(this: void, text: string): Tidied { return { text }; }
  private static worded(this: void, l: { text: string }): Tidied { return { text: l.text }; }
  static entry(event: CampaignEvent, f: ActionFeedback, c: Said): Entry {
    const fight = event.combat.some(e => e.type === 'end');
    const plain = c.move && c.moved && event.result === 'success' && !event.prelude;
    // Fallen on: what was seen and said as it happened comes before how the fight went.
    const ambush = FightBegun.once(event.prelude ? [...(event.prelude.perceptions ?? []).filter(p => p.kind === 'event')
      .map(p => p.text), event.prelude.response ?? ''] : []);
    // What the voice tables told of it (a greeting, someone joining) is the story's as it was the page's.
    const voiced = (event.voiced ?? []).filter(v => !Voice.apart(v.kind)).map(v => v.text);
    // How a fight ended is told after its blows, as the fight's page told it: the Story had "The fight is won." before
    // the badger bled and fell (the first blind cold play's P90, OR-259).
    const result = plain && f.fallback === 'arrival' ? [] : [f.result], first = f.ended ? [] : result, last = f.ended ? result : [];
    // Each line as it was made (what it gained goes with it: Narration.gain), the same words once.
    // And what a talk's opening told, where this was said as it opened, on either side of it (Spoken.greeted).
    const { before = [], asks = [] } = f.greeted ?? {};
    const lines: Tidied[] = [...before.map(this.worded), ...[...ambush, ...first, ...voiced].map(PlayTranscript.as),
      ...f.immediate.map(l => ({ ...l, text: l.witnessed ?? l.text })),
      // The fight's end as told, with who of the company it left down (LineMoments: down; OR-5203).
      // Of several fights, the last's (bout): each fight's end is its own, though its words are another's (OR-8701).
      ...last.map(text => ({ text, concluded: true as const, ...f.downed ? { down: f.downed } : {},
        ...f.bout === undefined ? {} : { bout: f.bout } })),
      ...(c.moved ? [] : f.observations).map(PlayTranscript.as),
      ...[...f.events, ...asks, ...f.warned ? [f.warned] : []].map(this.worded)];
    const told = Narration.tidy(lines.filter((l, i) => l.text
      && lines.findIndex(o => o.text === l.text && o.bout === l.bout) === i),
      fight ? event.combat.filter(e => e.type === 'action').length : 0);
    const said = told.join(' '), echo = c.named ? f.attempt : c.said;
    const notes = [...f.resources.map(r => Narrator.resource(r)),
      ...f.discoveries.filter(d => !said.includes(d)).map(d => `◆ In the journal: ${Narrator.gist(d)}`)];
    return { id: c.id, at: f.time.split(' · ').at(-1)!, elapsed: c.elapsed, place: c.place, placeName: c.placeName,
      ...(c.moved ? { arrival: true } : {}), ...(plain ? {} : { said: echo }),
      lines: told, notes, tone: fight ? 'fight' : event.result === 'failure' ? 'fail' : 'act',
      title: plain ? `→ ${c.placeName}` : echo };
  }
  // The entries the page tells for where the company is: everything since it last arrived here.
  static here(log: Entry[], place: string): Entry[] {
    let start = log.length;
    while (start > 0 && log[start - 1]!.place === place) {
      start--;
      if (log[start]!.arrival) { break; }
    }
    return log.slice(start);
  }
}
