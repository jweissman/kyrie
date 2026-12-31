import type { Choice } from '../presentation/choice-list';
import type { Frame } from '../creation/protocol';
import { DoableJourneys } from '../presentation/doable-journeys';
import type { Laid } from './onward-rows';

// What pulls next once an aim is seen through (Succession), where an act takes it up: one of the page's four, in the
// place of the last that gives way (a danger and the aim's gold never do). The page had drawn it as a button of its
// own under the words, a fifth row (OR-11320: a cave in Darkgrove beside b2's four; DR-007, DR-267). Its words stay
// with what was told; a journey beyond the hex is the map's, and is said alone.
export class Pulled {
  static placed(frame: Pick<Frame, 'screen' | 'leaf'>, all: Choice[], at: Laid,
    { room, stays }: { room: number; stays: readonly Choice[] }): Laid {
    const row = this.row(frame, all, at.four), i = at.four.findLastIndex(c => !stays.includes(c));
    if (!row || (at.four.length >= room && i < 0)) { return at; }
    const gone = at.four.length < room ? [] : [at.four[i]!];
    return { four: [...at.four.filter(c => !gone.includes(c)), row],
      bumped: [...gone, ...at.bumped.filter(c => c.id !== row.id)], kept: at.kept.filter(c => c.id !== row.id),
      promoted: at.promoted - (gone.length && i < at.promoted ? 1 : 0) };
  }
  // The row that takes it up, in its own words; none where one of the four does already, or nothing here does.
  private static row(frame: Pick<Frame, 'screen' | 'leaf'>, all: Choice[], four: Choice[]): Choice | undefined {
    const next = frame.leaf.glance?.next, does = next?.command;
    if (!next || !does || next.aim || four.some(c => this.takes(c, does))
      || DoableJourneys.beyond(frame.screen, { command: does })) { return undefined; }
    const held = all.find(c => this.takes(c, does));
    return held && { ...held, ...next.label ? { label: next.label } : {} };
  }
  // Whether a row is the one that takes it up: the page has just spoken of it, so that it is put behind no other. The
  // way to a lone tower had gone behind More ways… (OR-13760's fault, 31 December).
  static is({ leaf }: Pick<Frame, 'leaf'>, c: Choice): boolean {
    const next = leaf.glance?.next;
    return !!next?.command && !next.aim && this.takes(c, next.command);
  }
  private static takes(c: Choice, does: string): boolean { return c.id === does || c.command === does; }
}
