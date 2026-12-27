import { ObservationText, type Observation } from 'kyr-lang';
import { FictionalTime } from '../time';
import { Sentences } from './sentences';
import { Words } from './words';

type Line = { id: string; text: string };
type Heard = { key: string; before: string; after: string; room: string };
// What is heard alike from two rooms is one telling that names both (OR-12580): the monk's bone hall had said "Cold air
// comes out of the long gallery. Something in there breathes out, and never breathes in." and the same two sentences
// again of the mourners' hall, eight clauses of a screen of twenty-three. Any two bands of a kind beside one room do so
// (DeepSounds writes a sound for each band and each way to it), and so do two quiet ways. Joined as the lines are told
// and never in the world, where each is its own; known by the words its author wrote, the same but for the one room
// they name, never by the sentences compared. Only a room said after a preposition is joined, whose verb is not the
// rooms' ("Something is moving in the crypt and the well-room"); and by "or" where the sentence denies ("No sound
// comes from the crypt or the well-room").
export class HeardAlike {
  private static readonly prepositions: ReadonlySet<string> = new Set(['in', 'from', 'of', 'to', 'into', 'at', 'on',
    'beyond', 'behind', 'under', 'inside', 'toward']);
  private static readonly denies: ReadonlySet<string> = new Set(['no', 'not', 'nothing', 'never', 'neither']);
  // The lines, each sound like one before it told in that one, where the first of them stands.
  static joined<L extends Line>(lines: readonly L[], defs: ReadonlyMap<string, Observation>): L[] {
    const alike = new Map<string, { at: number; rooms: string[]; heard: Heard }>(), out: (L | undefined)[] = [...lines];
    lines.forEach((l, at) => {
      const heard = this.heard(l, defs), first = heard && alike.get(heard.key);
      if (!heard) { return; }
      if (!first) { alike.set(heard.key, { at, rooms: [heard.room], heard }); return; }
      if (!first.rooms.includes(heard.room)) { first.rooms.push(heard.room); }
      out[first.at] = { ...lines[first.at]!, text: this.said(first.heard, first.rooms) };
      out[at] = undefined;
    });
    return out.filter(l => l !== undefined);
  }
  // Texts told (what has changed since), so joined: each by the line seen here that says it.
  static texts(texts: readonly string[], observed: readonly Line[], defs: ReadonlyMap<string, Observation>): string[] {
    const ids = new Map(observed.map(o => [FictionalTime.prose(o.text), o.id]));
    return this.joined(texts.map(text => ({ id: ids.get(text) ?? '', text })), defs).map(l => l.text);
  }
  private static said({ before, after }: Heard, rooms: string[]): string {
    const words = (Sentences.split(before).at(-1) ?? '').toLowerCase().split(' ');
    return `${before}${Words.listed(rooms, words.some(w => this.denies.has(w)) ? 'or' : 'and')}${after}`;
  }
  // A sound that names one room and nothing else, after a preposition, parted there; the room as the company names it.
  private static heard(line: Line, defs: ReadonlyMap<string, Observation>): Heard | undefined {
    const def = defs.get(line.id.split('@')[0]!);
    if (def?.aspect !== 'sound') { return undefined; }
    const parts = ObservationText.map(def.text, () => this.gap, () => this.gap).split(this.gap);
    const [before, after] = parts, by = before?.trimEnd().split(' ').at(-1)?.toLowerCase();
    if (parts.length !== 2 || !this.prepositions.has(by!)) { return undefined; }
    const room = line.text.slice(before!.length, line.text.length - after!.length);
    if (!room || `${before}${room}${after}` !== line.text) { return undefined; }
    return { key: parts.join(this.gap), before: before!, after: after!, room };
  }
  private static readonly gap = '\u0000';
}
