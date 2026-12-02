import type { CSSProperties } from 'react';
import type { CreationCard, CreationStep } from '../../../src/creation/creation-flow';
import type { DrawnFace } from '../../../src/creation/card-draw';
import { Typography } from '../../../src/presentation/typography';
import { Presses } from '../../../src/presentation/press';
import { HeldPress } from '../held-press';
import { Shell } from '../shell';
import { Figures } from './figures';

// A step the engine hints as a draw (CreationPresent 'draw', CardDraw: the owner, 1 December, "it isn't clear you're
// picking cards, and what they do is muted"): the cards dealt, drawn large, side by side on a wide page and one after
// another across a phone's, the step's own cards in the menu's order (Set the cards aside is the menu's alone). A card
// the engine says is face down is drawn as its back and nothing else; a press turns it over, as its row's does (the
// making's choice 'face', the engine's to keep); turned, it is its face (a painting of the corpus cropped as the
// engine says, or a black card's figure), its numeral and its name, and its two lines as the engine labels them, as
// large as its name. Where the engine holds the choice, a hold on the card takes it, as a hold on its row does. The
// page invents nothing: no animation of a turn, no deck, no control of the card's own.
export class DrawSpread {
  static View({ step, lit, consider, turn, choose }: { step: CreationStep; lit: string;
    consider: (id: string) => void; turn: (id: string) => void; choose: (id: string) => void }) {
    const dealt = step.cards.filter(c => c.face);
    return <ul className="draw-spread" data-region="draw" data-dealt={dealt.length} aria-label="The cards dealt">
      {dealt.map(c => <li key={c.id}><DrawSpread.Card card={c} face={c.face!} lit={lit === c.id} consider={consider}
        turn={turn} choose={choose} step={step} /></li>)}
    </ul>;
  }
  static Card({ card: c, face, lit, consider, turn, choose, step }: { card: CreationCard; face: DrawnFace;
    lit: boolean; consider: (id: string) => void; turn: (id: string) => void; choose: (id: string) => void;
    step: CreationStep }) {
    const read = () => { if (face.down) { turn(c.id); } else { consider(c.id); } };
    const take = () => { if (Presses.held(step.press)) { choose(c.id); } else { read(); } };
    const pressed = HeldPress.use(step.press, { read, take });
    return <button type="button" className={`draw-card${face.down ? ' down' : ''}`} data-control="draw-card"
      data-card={c.id} data-considered={lit || undefined} {...face.down ? { 'data-down': true } : {}}
      {...step.chosen === c.id ? { 'aria-current': true } : {}}
      aria-label={face.down ? `${c.name}, face down: press to turn it over` : c.name}
      onMouseEnter={() => consider(c.id)} onFocus={() => consider(c.id)} {...pressed}>
      {face.down ? <span className="draw-back" aria-hidden="true"><i /></span> : <DrawSpread.Face card={c} face={face} />}
    </button>;
  }
  static Face({ card: c, face }: { card: CreationCard; face: DrawnFace }) {
    return <>
      <span className={`draw-picture${face.figure ? ' black' : ''}`} aria-hidden="true"
        {...face.painting ? { style: DrawSpread.crop(face) } : {}} {...face.placeholder ? { 'data-placeholder': true } : {}}>
        {face.figure && <Figures.View figure={face.figure} size="whole" className="draw-figure" />}</span>
      <span className="draw-title">{face.numeral && <span className="draw-numeral">{face.numeral}</span>}
        <b className="draw-name">{Typography.curl(c.name)}</b></span>
      <dl className="draw-lines">{face.lines.map(([k, v]) => <div key={k}><dt>{k}</dt>
        <dd>{Typography.curl(v)}</dd></div>)}</dl>
    </>;
  }
  // The painting as the card's face: covering the card, centred where the engine's crop of it is centred (its
  // fractions of the painting's width and height), so that a card drawn squarer on a phone keeps its proportions.
  static crop(face: DrawnFace): CSSProperties {
    const { x, y, w, h } = face.crop ?? { x: 0, y: 0, w: 1, h: 1 };
    return { backgroundImage: `url("${Shell.url(face.painting!)}")`, backgroundSize: 'cover',
      backgroundPosition: `${Math.round((x + w / 2) * 100)}% ${Math.round((y + h / 2) * 100)}%` };
  }
}
