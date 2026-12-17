// How a row or a choice is taken, as the engine says it for every client (OR-1975; the owner, 28 November: "they should
// be long touch, if only so that a single touch to inspect isn't conflated with long-press to commit ... these are
// consequential decisions; you should commit to them, and again at least be able to read about them"). A row says
// nothing of it where a press takes it, as every row of play is taken. Where a choice is consequential the engine says
// hold: a press reads it (opens its card, its page in the book, its star), and a press held for `ms` takes it, the hold
// shown filling and let go to cancel, alike for a finger, the mouse and the keys (a held Enter). `take` is the words of
// the row that takes it beside what is read, held as the row is, and taken too by a second press while it is armed
// (one who cannot hold: an assistive technology's activation, a key pressed twice).
// The kinds are open: a mechanism may later declare a press of its own (a triple tap on a lamp, a contested press) as a
// short cut past a menu chain, a kind of its own here, which a client that cannot draw it takes as a tap.
export type Press = { kind: 'tap' } | { kind: 'hold'; ms: number; take: string };
export type Held = Extract<Press, { kind: 'hold' }>;
// The act just done, where it is offered again: held, it is done again (OR-2226: RepeatGuard); refused: a hand's press
// of it back to back was not taken.
export interface Repeat { command: string; press: Held; refused?: boolean }
export class Presses {
  // Long enough not to be a tap that lingered (a phone's own long press is about half a second), short enough not to be
  // a wait: the fill says how long while it is held.
  static readonly ms = 650;
  static readonly tap: Press = { kind: 'tap' };
  // What a held control says once a press has armed it, for every client that draws one: a second press takes it, as a
  // hold does (OR-9898: a gold row held by its act, "Turn your back to the draught", had done nothing at a second press
  // and said nothing of a hold).
  static readonly armed = 'Hold it, or press again';
  static hold(take: string): Held { return { kind: 'hold', ms: Presses.ms, take }; }
  // The long one, held three to five seconds, for a commitment made once and celebrated (the owner, 28 November,
  // evening: "one final celebratory 'ultralong' press for 3-5 seconds or so to finalize our character"; OR-2228): the
  // fill crosses its row over the whole of it.
  static readonly long = 4000;
  static made(take: string): Held { return { kind: 'hold', ms: Presses.long, take }; }
  // A press's weight, for a census of a segment's (OR-2228): a tap, a hold, or the long one.
  static weight(press: Press | undefined): 0 | 1 | 2 {
    return !Presses.held(press) ? 0 : press.ms >= Presses.long ? 2 : 1;
  }
  static held(press: Press | undefined): press is Held { return press?.kind === 'hold'; }
  // The act just done, where a choice of this command offers it again (Frame.repeat): held to be done again, as every
  // client's row of it takes it; none where the choice is another act, or nothing was just done.
  static again(repeat: Repeat | undefined, command: string | undefined): Repeat | undefined {
    return command && repeat?.command === command ? repeat : undefined;
  }
}
