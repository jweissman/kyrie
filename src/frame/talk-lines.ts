import type { Choice } from '../presentation/choice-list';
import { Attending, type Attention } from '../presentation/attending';
import { SceneModel } from '../presentation/scene';
import type { Frame } from '../creation/protocol';
import { Words } from '../presentation/words';
import { Noted } from '../presentation/noted';
import type { Typed } from '../presentation/line-moments';
import { Sentences } from '../presentation/sentences';
import { AimSaid } from '../presentation/aim-said';
import { Typography } from '../presentation/typography';

// One line of a conversation as it is kept on the page: what the company said, what was said back or done, what it
// came to know, and what it paid or was given.
// What a line of the telling is besides its words (a moment, a roll), as the engine says it (AR-05).
export interface TalkLine extends Pick<Typed, 'ended' | 'levelled' | 'roll'> {
  kind: 'you' | 'speech' | 'telling' | 'event' | 'change' | 'fight' | 'roll' | 'opening' | 'revelation' | 'learned' | 'aim'
    | 'tally';
  text: string;
  // Who said it (a speech), by the name the company knows them by; and the turn whose telling it is, the index of the
  // committed command in the campaign's history that caused it (OR-2501: the words are the command's, kept with it as
  // the player saw them, never worked out again by a client).
  by?: string; turn?: number;
  // An aim taken up: its id, by which it is followed.
  aim?: string;
  // What a note is, said before it ("A new aim", "The aim now", "You know now").
  label?: string;
}

// Where the player's attention goes, and what a conversation keeps. Turning to someone, to a thing, away from a thing
// or taking leave are choices like any other, known by their ids; whether attention holds after something is done is
// the world's to say: it holds while the one spoken with (or the thing looked at) is still there, and the company has
// not gone anywhere, come to blows, or slept the night (or half a day) away.
export class TalkLines {
  static readonly place: Attention = { kind: 'place' };
  // Ten-minute turns: past six hours, whatever was being said is over.
  static readonly night = 36;
  static typed({ ended, levelled, roll }: Typed): Typed {
    return { ...ended ? { ended } : {}, ...levelled ? { levelled } : {}, ...roll ? { roll } : {} };
  }
  static turn(choice: Choice): Attention | undefined {
    const m = /^(.+)#(talk|look|leave|back)$/.exec(choice.id);
    if (!m) { return undefined; }
    return m[2] === 'talk' ? { kind: 'person', id: m[1]! } : m[2] === 'look' ? { kind: 'thing', id: m[1]! } : this.place;
  }
  static holds(attention: Attention, before: Frame, after: Frame): Attention {
    if (attention.kind === 'place' || after.combat || !after.screen.running
      || after.screen.place.id !== before.screen.place.id
      || after.screen.elapsed - before.screen.elapsed >= this.night) { return this.place; }
    const scene = SceneModel.build(after.screen);
    const there = attention.kind === 'person' ? Attending.talk(scene, attention.id) : Attending.thing(scene, attention.id);
    return there ? attention : this.place;
  }
  // What a frame adds: the company's words (not for the turning to them, which the greeting answers, nor for an act
  // whose telling says it again: "Give healing herbs to Erevan" over "Aldith gives healing herbs to Erevan"), then
  // what came of them, then what was learned.
  // heard: the conversation's lines so far. What was said back word for word earlier in it is told as said again, its
  // words still above (the second blind playtest, BL-09: "Ask again" replayed the whole speech).
  static readonly again = 'The same answer as before.';
  static lines(frame: Frame, choice: Choice, said: string, heard: readonly TalkLine[] = []): TalkLine[] {
    const exchange = frame.leaf.exchange, words = exchange?.said ?? said.split(' › ').at(-1)!;
    const first = exchange?.lines.find(l => !l.before);
    const restated = first?.passageOfTime || Words.restates(Words.echo(words), first?.text);
    const you: TalkLine[] = /#talk$/.test(choice.id) || restated ? [] : [{ kind: 'you', text: Words.echo(words) }];
    // What it took up is said from the aims themselves, each by its id (see Exchange.aims); the narration's notes of
    // them are the terminal's.
    // Nor a thing learned in the very words of an aim it took up (the second blind playtest, BL-09: one sentence
    // under "You know now" and again under "Noted, further off").
    const aims = exchange?.aims ?? [], aimed = new Set(aims.map(a => a.text));
    const before = new Set(heard.filter(l => l.kind === 'speech').map(l => l.text));
    // A check's dice are never a line of what was said, in any client: told by what came of it, its numbers the
    // engine's log's, the Book's Story (OR-2081; the owner, 17 November: a fold to open them "should be forbidden").
    // Said as the talk opened, the company's words come after their greeting and before the answer (OR-2324, OR-10820).
    const all = (exchange?.lines ?? []).filter(l => !l.update && l.kind !== 'roll' && !l.roll);
    const [greeting, told] = [true, false].map(g => all.filter(l => !!l.before === g)
      .map(l => l.kind === 'speech' && before.has(l.text)
      ? { kind: 'telling' as const, text: this.again }
      : { kind: l.kind, text: l.text, ...l.by ? { by: l.by } : {}, ...this.typed(l) })) as [TalkLine[], TalkLine[]];
    const notes: TalkLine[] = [...(exchange?.noted ?? []).filter(n => n.kind !== 'tally'
      && (!aims.length || !Noted.aim(n)) && !aimed.has(n.text))
      .map(n => ({ kind: Noted.known(n) ? 'learned' as const : 'aim' as const,
        text: n.text, ...Noted.labels[n.kind] ? { label: Noted.labels[n.kind] } : {} })),
    ...aims.map(a => ({ kind: 'aim' as const, text: a.text, aim: a.id }))]
      .filter(n => n.kind !== 'aim' || !this.offered(frame, n.text));
    return [...greeting, ...you, ...told, ...this.spare(told, notes)];
  }
  // An aim the menu offers already is not said again under the talk (the screen's economy, 29 November): the census of
  // four first hours had found four, a debt and an errand said beneath the talk that gave them (quality: doubled).
  private static offered(frame: Frame, text: string): boolean {
    const plain = Typography.plain(text);
    return (frame.screen?.aims ?? []).some(a => plain.includes(AimSaid.title(Typography.plain(a.text))));
  }
  // What came of a talk besides what was said and done (something known now, an aim taken up or to take up) is
  // optional (the owner, 29 November: "Most of the 'you know now' and 'an aim to take up' should be optional, just in
  // case there's not so much else on-screen"): one of it, the first, said only where what was said back is a sentence
  // at most; otherwise it is the Book's news alone (News), and an aim the menu's to offer. What was spent or got (a
  // tally) is never said here: the purse says it, and the Book's log keeps it. An answer, the brothers' letter given,
  // had stood over "You know now", "An aim to take up" and "A new aim", the rows run off the foot of a laptop's window.
  static readonly room = 1;
  static spare(told: readonly TalkLine[], notes: readonly TalkLine[]): TalkLine[] {
    const said = told.filter(l => l.kind !== 'roll').reduce((n, l) => n + Sentences.split(l.text).length, 0);
    return said <= this.room ? notes.slice(0, 1) : [];
  }
}
