import { Pressable } from '../pressable';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { CreationCard } from '../../../src/creation/creation-flow';
import type { Press } from '../../../src/presentation/press';
import { Typography } from '../../../src/presentation/typography';
import { HeldPress } from '../held-press';
import { ComposedRow } from './composed-row';
import { Figures } from './figures';
import { Glyphs } from './glyphs';

// What the wheel is told by its page: the step's cards in the engine's order, the one attended (lit, the menu's lit
// row) and the one the wheel has turned to (facing), the one taken while the engine answers, and the three operations
// of the menu's own rows: attending to a card (look), reading it at a press (read), and taking it (choose), at a hold
// where the engine holds the choice (press). label: what the cards are, said to a reader (the callings, where unsaid).
export interface Wheeled { cards: CreationCard[]; lit: string; facing: string; taken?: string; label?: string;
  look: (id: string) => void; read: (id: string) => void; choose: (id: string) => void; press?: Press }

// The callings as an instrument (the owner, 2 December: "Consider presenting the class emblems as figures arranged on
// a rotating wheel or turntable … the object of attention becoming prominent while the surrounding figures recede.
// The visual relationship among the classes should be interesting in itself"): the owner's emblems (making.json's
// emblems, a picture each) stood round a turntable seen a little from above, in the engine's order, the one the wheel
// faces at its front, whole and nearest, the others going back round the ring, smaller and fainter the further they
// stand. It is a second way to the same rows, never a second action system: the hand coming to an emblem attends to it
// (its row lit, its note shown), as coming to its row does; a press reads it, as a press on its row does, and turns
// the wheel to it; a hold takes it where the engine holds the choice, the same choice its row and the row that takes
// it send. The wheel turns only at a reading, or as the rows are attended to (the hand resting on one, the keys): never
// under the hand that is over it, which would carry the emblem away from it. The turn is one property the stylesheet
// eases (--wheel-turn), the shorter way round; none for one who asks for less motion.
export class CallingWheel {
  static View({ cards, lit, facing, taken, look, read, choose, press, label = 'The callings' }: Wheeled) {
    const n = cards.length, at = Math.max(0, cards.findIndex(c => c.id === facing));
    const turn = CallingWheel.useTurn(at, n), front = cards[at];
    return <div className="calling-wheel" data-region="instrument" data-facing={front?.id}
      role="group" aria-label={label} style={{ '--wheel-turn': `${turn}turn` } as CSSProperties}>
      <div className="wheel-ring">
        {cards.map((c, i) => <CallingWheel.Emblem key={c.id} card={c} i={i} n={n} at={at} lit={lit === c.id}
          taken={taken === c.id} told={{ look, read, choose, press }} />)}
      </div>
      <p key={front?.id} className="wheel-name" aria-hidden="true">{Typography.curl(front?.name ?? '')}</p>
    </div>;
  }
  // An emblem round the ring: its place on it (a share of a turn from the first), how near it stands to the front when
  // the wheel has come to rest (which of two overlapping is drawn over the other), and the menu's three operations on
  // it. Out of the keys' way: the rows are where the keys go (data-nav), the wheel is the hand's.
  static Emblem({ card, i, n, at, lit, taken, told }: { card: CreationCard; i: number; n: number; at: number;
    lit: boolean; taken: boolean; told: Pick<Wheeled, 'look' | 'read' | 'choose' | 'press'> }) {
    const pressed = HeldPress.use(told.press, { choice: card.id, read: () => told.read(card.id),
      take: () => told.choose(card.id) });
    const near = Math.round(10 + 10 * Math.cos(2 * Math.PI * (i - at) / n)), dwell = useRef(0);
    useEffect(() => () => window.clearTimeout(dwell.current), []);
    // Attended to once the hand rests on it a moment: a hand passing over the wheel on its way elsewhere is no
    // attention, and the note does not flicker through every emblem it crosses.
    const come = () => {
      window.clearTimeout(dwell.current);
      if (ComposedRow.moved()) { dwell.current = window.setTimeout(() => told.look(card.id), CallingWheel.dwell); }
    };
    return <Pressable.Own className="wheel-emblem" data-control="emblem" data-emblem={card.id} tabIndex={-1}
      {...i === at ? { 'data-front': true } : {}} {...lit ? { 'data-considered': true } : {}}
      {...taken ? { 'data-taken': true } : {}} aria-label={`${card.name}: what it is`}
      onMouseEnter={come} {...pressed} onMouseLeave={() => window.clearTimeout(dwell.current)}
      style={{ ...pressed.style as CSSProperties, '--at': `${i / n}turn`, zIndex: near } as CSSProperties}>
      <CallingWheel.Face card={card} />
    </Pressable.Own>;
  }
  // The picture an emblem is drawn by, whichever its card has: the owner's painted emblem (a calling's), else its
  // figure at the design system's whole size, else its line glyph. A card with none of them stands as an empty place
  // on the ring, named when the wheel faces it.
  static Face({ card }: { card: CreationCard }) {
    if (card.art) { return <img src={`paintings/${card.art}`} alt="" draggable={false} />; }
    if (card.figure) { return <Figures.View figure={card.figure} size="whole" className="wheel-figure" />; }
    return card.emblem ? <Glyphs.View id={card.emblem} className="wheel-glyph" /> : null;
  }
  // The wheel's turn, in turns, accumulated so that it goes to the emblem the shorter way round and never spins back
  // through the whole ring (from the last to the first is one step on, not five back).
  static useTurn(at: number, n: number): number {
    const was = useRef<{ at: number; turn: number }>(undefined);
    if (!was.current) { was.current = { at, turn: n ? -at / n : 0 }; }
    if (was.current.at !== at && n) {
      let step = (at - was.current.at) % n;
      if (step > n / 2) { step -= n; } else if (step < -n / 2) { step += n; }
      was.current = { at, turn: was.current.turn - step / n };
    }
    return was.current.turn;
  }
  // Which emblem the wheel faces: the one chosen or first as the step comes; then the one read, at once; or the row the
  // hand or the keys rest on a moment (passing over the rows turns nothing: CallingWheel.rest). Nothing else turns it:
  // not the pointer leaving, not the turn's end, not the rows recomposed (the owner, 2 December: "It should not
  // automatically undo its own focus state").
  static useFacing(step: string | undefined, first: string): [string, (id: string) => void, (id: string) => void] {
    const [facing, face] = useState(first), timer = useRef(0), shown = useRef(step);
    if (shown.current !== step) { shown.current = step; face(first); }
    useEffect(() => {
      const keys = () => { CallingWheel.keys = true; }, hand = () => { CallingWheel.keys = false; };
      window.addEventListener('keydown', keys, true); window.addEventListener('pointermove', hand, true);
      return () => { window.clearTimeout(timer.current); window.removeEventListener('keydown', keys, true);
        window.removeEventListener('pointermove', hand, true); };
    }, []);
    const now = (id: string) => { window.clearTimeout(timer.current); face(id); };
    // Turned to a row only if the hand is still on it, or the keys are, as the rest ends: a row passed over on the way to
    // the wheel had turned it a moment after the hand was on an emblem.
    const soon = (id: string) => {
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => { if (CallingWheel.resting(id)) { face(id); } }, CallingWheel.rest);
    };
    return [facing, now, soon];
  }
  static resting(id: string): boolean {
    const row = document.querySelector(`.composed-rows [data-option="${id}"]`);
    return !!row && (row.matches(':hover') || (CallingWheel.keys && row === document.activeElement));
  }
  // Whether the keys moved last (a row they are on holds the wheel), or the hand (only a row under it does).
  static keys = false;
  static readonly rest = 160;
  static readonly dwell = 140;
}
