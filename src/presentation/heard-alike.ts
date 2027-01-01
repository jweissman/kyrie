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
// rooms' ("You hear breathing in the crypt and the well-room"); and by "or" where the sentence denies ("No sound
// comes from the crypt or the well-room").
// One being is never told of in two rooms: where the words are of one ("Someone is in the oubliette, and has stopped to
// listen."), what is heard in the first room is told whole, and who or what is in each other after it by itself
// ("Someone else is in the mill yard."). Captain Morrow in the yard and his rider in the pit had been one somebody in
// both (OR-14391).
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
  private static readonly being = /\b(some(one|body|thing)|a hoof|a large body)\b/i;
  private static said(heard: Heard, rooms: string[]): string {
    const { before, after } = heard;
    if (this.being.test(`${before}${after}`)) { return this.apart(heard, rooms); }
    const words = (Sentences.split(before).at(-1) ?? '').toLowerCase().split(' ');
    return `${before}${Words.listed(rooms, words.some(w => this.denies.has(w)) ? 'or' : 'and')}${after}`;
  }
  // The first room's whole, and the others' as far as the room: "Someone else is in the yard.", "Cold air comes out of
  // the crypt too.", and where the room leads, a preposition alone before it, "From the crypt comes the same.".
  private static apart({ before, after }: Heard, [first, ...others]: string[]): string {
    const whole = `${before}${first}${after}`, other = before.replace(/^Some(one|body|thing)\b/, '$& else');
    if (!others.length) { return whole; }
    const leads = before.split(' ').length === 2;
    const rest = other !== before ? others.map(r => `${other}${r}.`).join(' ')
      : `${before}${Words.listed(others, 'and')}${leads ? ' comes the same' : ' too'}.`;
    return `${whole} ${rest}`;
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
