import type { TalkAsked } from '../frame/talk-question';
import { WayOut } from '../frame/way-out';
import type { Listed, Offered } from './terminal';
import type { TerminalMarks } from './terminal-marks';

// While someone is spoken with, what can be put to them: the engine's question (OR-1451), each row as the turn lists
// its act, marked as the question marks it, the question's own rows (Trade, the next page, Back) by their commands.
// "Talk to the wagoner" had been drawn blue, and opened onto nothing to ask him (M21's playability investigation).
// What the talk is left by, where no row of it is (TalkAsked.dismiss, DR-332), is typed as back, or as it is printed,
// and is the picker's own back. A page of it that tells something of its own (TalkAsked.brings) reads it out.
export class TerminalTalk {
  static offered(talk: TalkAsked, byId: Map<string, Listed>, marks: TerminalMarks): Omit<Offered, 'all'> | undefined {
    const away = WayOut.of({ talk });
    const first = talk.rows.flatMap(r => !r.command ? [] : [{ ...byId.get(r.command) ?? { id: r.command, name: r.label,
      time: 0 }, ...marks.of(r.command), ...r.teaches ? { told: ['teaches'] } : {} } as Listed]);
    return first.length ? { first, talk: true, rest: [], ...talk.brings ? { says: talk.brings.join(' ') } : {},
      ...away?.command ? { back: { command: away.command, label: away.label, at: 0, of: 1, leaves: [] } } : {} }
      : undefined;
  }
  static away({ talk, back }: Offered): Listed | undefined {
    return talk && back ? { id: back.command, name: back.label, time: 0 } : undefined;
  }
}
