import type { Choice } from '../presentation/choice-list';
import type { Frame } from '../creation/protocol';
import { Words } from '../presentation/words';
import { Noted } from '../presentation/noted';
import type { Typed } from '../presentation/line-moments';
import { Sentences } from '../presentation/sentences';
import { AimSaid } from '../presentation/aim-said';
import { Typography } from '../presentation/typography';
import { AimNear } from '../presentation/aim-near';
import type { Screen } from '../presentation/screen-types';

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

// What a conversation keeps. Turning to someone and taking leave are choices like any other, known by their ids;
// whether a talk goes on after something is done is the session's to say (Focusing).
export class TalkLines {
  static typed({ ended, levelled, roll }: Typed): Typed {
    return { ...ended ? { ended } : {}, ...levelled ? { levelled } : {}, ...roll ? { roll } : {} };
  }
  // Whether a row turns to someone, or takes leave of them, by its id: done by its command, whatever it holds.
  static turns(choice: Choice): boolean { return /#(talk|leave)$/.test(choice.id); }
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
  // What a line of a talk is, said over it: what came to be known, or an aim, by its own label (Noted.labels) or by how
  // the aim stands; none of any other line, nor of a thing learned under the same words as the one before it (things
  // learned together are one "You know now": Mission 20's fourth round, E 34). The painted page's alone until OR-11907.
  static heading(line: TalkLine, prior?: TalkLine, screen?: Pick<Screen, 'aims' | 'path'>): string | undefined {
    if (line.kind !== 'learned' && line.kind !== 'aim') { return undefined; }
    const said = this.label(line, screen);
    return line.kind === 'learned' && prior?.kind === 'learned' && said === this.label(prior, screen) ? undefined : said;
  }
  private static label(l: TalkLine, screen?: Pick<Screen, 'aims' | 'path'>): string {
    return l.label ?? (l.kind === 'aim' ? this.aimed(l, screen) : 'You know now');
  }
  // An aim taken up, by how it stands: the company's own, near or far off.
  static aimed(line: { aim?: string }, screen?: Pick<Screen, 'aims' | 'path'>): string {
    if (!screen || !line.aim) { return 'A new aim'; }
    // A place's own aim folded into an aim held for it is what is known of that place, not an aim of its own.
    if (!screen.aims?.some(a => a.id === line.aim)) { return 'Of your aim'; }
    return AimNear.near(screen, { id: line.aim }) ? 'A new aim' : 'Noted, further off';
  }
  // Where they came to the company in the course of what it did (Focusing.comer): what it did, the place it did it in
  // by the first thing now seen there, and then their coming and what they say. The rest that is seen is the place's
  // to tell once they are answered or left (Morrow had asked his question over four lines of the pit he asked it in).
  static coming(lines: readonly TalkLine[]): TalkLine[] {
    const done = lines.filter(l => l.kind === 'telling' || l.kind === 'you');
    return [...done, ...lines.filter(l => l.kind === 'change').slice(0, 1),
      ...lines.filter(l => l.kind !== 'change' && !done.includes(l))];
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
