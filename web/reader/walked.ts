import type { LifeTold } from '../arenas/arena-life';
import type { Frame } from '../../src/creation/protocol';
import type { Choice } from '../../src/presentation/choice-list';
import { Explored } from '../../src/frame/explored';
import { ExploredPlaces } from '../../src/frame/explored-places';
import { WalkedWays } from './walked-ways';

// What is shown of a life that is walked (WalkedReader): the floor, with the talk over it or not; or the storybook's
// page.
export type Shows = 'floor' | 'talk' | 'page';

// The words between a life's page and the arenas' page that it is walked on (ArenaLife), and where it is opened.
export class Walked {
  static readonly address = WalkedWays.city;
  static readonly floor = 'arenas/index.html?life';
  static asked(query: URLSearchParams): boolean { return query.has('walked'); }
  private static word(data: unknown): string | undefined { return (data as { kyrie?: string } | null)?.kyrie; }
  static begins(data: unknown): boolean { return this.word(data) === 'life-begins'; }
  static ready(data: unknown): boolean { return this.word(data) === 'life-ready'; }
  static away(data: unknown): boolean { return this.word(data) === 'arenas-away'; }
  // The floor as it was seen when a row of it was pressed.
  static still(data: unknown): Blob | undefined {
    return this.word(data) === 'life-still' ? (data as { still: Blob }).still : undefined;
  }
  static pressed(data: unknown): string | undefined {
    return this.word(data) === 'life-press' ? (data as { row: string }).row : undefined;
  }
  // Which of the company is to be played, by where they stand in it: a number pressed on the floor.
  static plays(data: unknown): number | undefined {
    return this.word(data) === 'life-plays' ? (data as { who: number }).who : undefined;
  }
  static shows(frame?: Frame): Shows {
    const came = frame && Explored.came(frame);
    return !came || came.page ? 'page' : came.talk ? 'talk' : 'floor';
  }
  // Every row of the page's that the floor offers: to speak with somebody, what is done with a thing, and each way out.
  static rows(frame: Frame): Choice[] {
    const { people, things, ways } = Explored.here(frame);
    return [...people.flatMap(p => p.talk ? [p.talk] : []), ...things.flatMap(t => t.rows), ...ways.map(w => w.row)];
  }
  // A way is walked here, and is no row of a talk: where the talk has one, its end is in that one's place.
  static over(frame: Frame): Frame {
    const { question } = frame, asked = question?.talk, on = asked?.onward;
    if (!question || !asked || !on || !Explored.here(frame).arena) { return frame; }
    const { talk: { leave }, dismiss: { command }, rows } = asked;
    const ends: Choice = { ...leave, ...command !== undefined && { command } };
    const talk = { ...asked, rows: rows.some(r => r.id === leave.id) ? rows.filter(r => r.id !== on.id)
      : rows.map(r => r.id === on.id ? ends : r) };
    delete talk.onward;
    return { ...frame, question: { ...question, talk } };
  }
  // plays: who of the company is walked, by their name there.
  static told(frame: Frame, plays?: string): LifeTold | undefined {
    const { here: { arena, ashore, people, place, things, ways }, talk, told } = Explored.came(frame);
    if (arena === undefined) { return undefined; }
    return { arena, place: ExploredPlaces.local(place.id), ...ashore && { ashore }, held: !!talk, came: told,
      abroad: frame.abroad ?? {}, along: Explored.along(frame), ...plays !== undefined && { plays },
      things: things.map(({ id, name, says, rows }) =>
        ({ id, name, says, rows: rows.map(r => ({ row: r.id, label: r.label })) })),
      ways: ways.map(({ way, to, row }) => ({ way, row: row.id, label: row.label,
        ...to !== undefined && ExploredPlaces.of(to)?.arena === arena && { to: ExploredPlaces.local(to) } })),
      people: people.flatMap(({ id, name, note, stand, looks, talk: row }) => stand && looks
        ? [{ id, name, stand, looks, ...note && { note }, ...row && { row: row.id } }] : []) };
  }
}
