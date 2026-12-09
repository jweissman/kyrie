import { PlaceQuestion } from './place-question';
import { MenuModel } from './menu-model';
import type { Frame, Request } from '../creation/protocol';

// The walk the health page plays (web/reader/health-main.ts), apart from any page, so that a spec plays it headlessly
// through the engine's host (test/health-walk): a seeded life begun, then a few acts of it, each a row of the
// place's question that does something in the world, keyed by the turn, asked of the engine as the page asks it
// (MenuModel.request: a journey, travel:, set out on as the page sets out on one). Where the page shown holds no such
// row, its next is turned to (Something else…, focus:page:<n>) as a player would; nothing left to do is no act on any
// of its pages (OR-7100: the walk had passed over every journey, so a shop whose ways were all journeys had been read
// as nothing left to do).
export class HealthWalk {
  static readonly seed = 's0';
  static readonly steps = 6;
  static readonly begin: Request = { kind: 'begin', campaign: 'world', seed: this.seed, opening: 'none',
    party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] } as Request;
  // How many pages of one question are turned looking for an act before it is called nothing left to do.
  static readonly pages = 8;
  static async walk(ask: (r: Request) => Promise<Frame>, first: Frame):
    Promise<{ frame: Frame; times: number[]; error?: string; acts: string[] }> {
    const times: number[] = [], acts: string[] = [];
    let frame = first;
    for (let i = 0; i < this.steps; i++) {
      frame = await this.turned(ask, frame);
      const command = this.next(frame, i);
      if (!command) { return { frame, times, acts, error: `nothing left to do after ${i} acts` }; }
      const at = performance.now();
      frame = await ask(MenuModel.request(command));
      times.push(performance.now() - at);
      acts.push(command);
    }
    return { frame, times, acts };
  }
  // The question's pages turned until one holds an act, or there are none left to turn.
  private static async turned(ask: (r: Request) => Promise<Frame>, frame: Frame): Promise<Frame> {
    for (let n = 0; n < this.pages && !this.acts(frame).length; n++) {
      const place = frame.question?.place;
      // At the end of the place's pages, the person lens's own (OR-8198), once.
      const self = place && PlaceQuestion.personal(place);
      const more = place && (place.rows.find(r => r.command?.startsWith('focus:page:'))?.command
        ?? PlaceQuestion.next(place)?.command ?? (self && !self.on ? self.command : undefined));
      if (!more) { break; }
      frame = await ask({ kind: 'perform', command: more });
    }
    return frame;
  }
  // The rows of the place's question that do something in the world: not a view, a turn of its focus (a page of
  // it, a person: a talk begun, whose question is the talk's, not the place's), nor an aim followed. Finnan given
  // something to tell (the map by his door, OR-7282) had put a talk where the walk's second act fell, and it had
  // stopped there.
  static acts(frame: Frame): string[] {
    return (frame.question?.place?.rows ?? []).flatMap(r => r.command
      && !/^(view:|focus:|follow:|talk_to\()/.test(r.command)
      ? [r.command] : []);
  }
  static next(frame: Frame, i: number): string | undefined {
    const rows = this.acts(frame);
    return rows.length ? rows[i % rows.length] : undefined;
  }
}
