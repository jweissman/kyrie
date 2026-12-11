import type { ReactNode } from 'react';
import type { ReaderApp } from '../reader-app';
import type { CreationStep } from '../../../src/creation/creation-flow';
import { Presses } from '../../../src/presentation/press';
import { Typography } from '../../../src/presentation/typography';
import type { PageParts } from '../page-frame';
import { StagesRail } from '../stages-rail';
import { CallingWheel } from './calling-wheel';
import { CallingNote } from './calling-note';
import { ReadTwice } from './read-twice';

// What the menu's rows are given by the page: what attending to a row does, what reading one does, and what stands
// under them.
export interface Rowed { consider: (id: string) => void; read: (id: string) => void; after: ReactNode }

// A step whose instrument is the callings' emblems (PageHints.instrument 'emblems': the owner, 2 December, "this gives
// us a concrete opportunity to prove that the four constituent layers can coexist coherently"), its four layers each
// in its own place on the one paper (the folio, the engine's theme for it): no narration beyond the question; the menu,
// the engine's rows, the one authority, in the frame's column, close together, the row that takes the one attended to
// under them; the instrument, the wheel (CallingWheel), the rest of the page; and the encyclopedia's note on what is
// attended to (CallingNote) under the rows, stable while attention stays. On a phone the wheel stands under the question
// and the rows and the note under it, the note scrolling within itself, all within the screen.
// Attention, reading and taking are one each: attending to a row or to an emblem lights the card and shows its note
// (consider); the wheel turns to a row the hand or the keys rest on; a press on either reads it (the wheel turned to it
// at once, and on a phone the note brought into view); a hold on either, or on the row that takes it, takes it (choose).
export class CallingStep {
  // The step's header and menu, for the one page frame the making draws at every step (FM-01: drawn as a component of
  // its own, its page had been a frame of its own, made again on coming to the callings and on leaving them). A hook,
  // asked at every step so that the making's hooks stay one list; its parts read only where the step is the callings'.
  static useParts({ app, step, lit, consider, choose, narrow, rows }: { app: ReaderApp; step?: CreationStep;
    lit: string; consider: (id: string) => void; choose: (id: string) => void; narrow: boolean;
    rows: (told: Rowed) => ReactNode }): () => Pick<PageParts, 'header' | 'menu'> {
    const [facing, face, soon] = CallingWheel.useFacing(step?.id, lit);
    const read = (id: string) => { consider(id); face(id); if (narrow) { CallingStep.reveal(); } };
    // Pressed again where it is already read, a held calling is taken (ReadTwice), on its emblem or its row alike.
    const reads = ReadTwice.use(step?.id, !!step && Presses.held(step.press), read, choose);
    return () => {
      const card = step!.cards.find(c => c.id === lit);
      return { header: <>{app.state.creation && <StagesRail.View stages={app.state.creation.stages} at={step!.id}
        label="The making's stages" go={id => app.opening.to(id as never)} />}
        <h1 className="ask">{Typography.curl(step!.ask)}</h1>
        <CallingWheel.View cards={step!.cards} lit={lit} facing={facing} taken={app.state.waiting}
          look={CallingStep.look(consider)} read={reads} choose={choose} press={step!.press} /></>,
      menu: rows({ consider: id => { consider(id); soon(id); }, read: reads,
        after: <><CallingNote.View cards={step!.cards} lit={lit} section={card?.entry?.book ?? 'Callings'} /></> }) };
    };
  }
  // The hand come to an emblem attends to it alone: the keys' focus let go of the row it was on, so that one card is
  // lit (as the hand coming to a row takes the keys' focus with it), and the wheel not turned under the hand.
  static look(consider: (id: string) => void): (id: string) => void {
    return id => {
      const at = document.activeElement;
      if (at instanceof HTMLElement && at.closest('.composed-rows')) { at.blur(); }
      consider(id);
    };
  }
  // On a phone, the note of the one read brought into view under the rows, once it is drawn.
  static reveal() {
    requestAnimationFrame(() => document.querySelector('.calling-note')?.scrollIntoView({ block: 'nearest',
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));
  }
}
