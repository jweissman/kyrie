import { useLayoutEffect, useRef } from 'react';
import type { CreationCard } from '../../../src/creation/creation-flow';
import { Typography } from '../../../src/presentation/typography';
import { CreationCards } from './creation-cards';
import { Identity } from '../../../src/presentation/identity';

// The encyclopedia's note on what is attended to (the owner, 2 December: "an editorial and intellectual accompaniment
// to the player's attention … That content should remain stable until the player directs their attention elsewhere.
// It should not flicker in and out because the pointer briefly leaves an element, an animation occurs or the
// underlying action list recomposes. The system should retain the last meaningful object of attention"): the entry of
// the card attended to, read from the engine's catalog as the book's page reads it (its statbox, its account, its
// ways), on the page's own paper: no leaf laid on it, no ground of its own. It follows attention alone: the card lit
// (the menu's lit row, the emblem the hand is on); a card the step no longer holds for a moment (the rows recomposed)
// leaves the last one shown, never nothing. Its running head says whose encyclopedia it is.
export class CallingNote {
  static View({ cards, lit, section }: { cards: CreationCard[]; lit: string; section: string }) {
    const card = CallingNote.useKept(cards.find(c => c.id === lit)), at = useRef<HTMLElement>(null);
    // Another calling attended to is read from its name, never from where the last one's account was left.
    useLayoutEffect(() => { CallingNote.headed(at.current); }, [card?.id]);
    if (!card) { return null; }
    const entry = card.entry;
    return <aside ref={at} className="calling-note" data-region="note" data-note={card.id} aria-live="polite"
      aria-label={`${card.name}, from the encyclopedia`}>
      <header className="note-running"><span>{Identity.books}</span><span>{section}</span></header>
      <div className="note-body" key={card.id}>
        <h2 className="note-title">{Typography.curl(card.name)}</h2>
        {/* Its six at a glance (the owner's playtest, 12 December, night, OR-8371), and its whole account beneath
            them (the owner, 13 December: "we used to have much more encyclopedia content show up as notes on the class
            selection page, I feel like that was helpful"): its levels and its ways are the encyclopedia's own page's
            (the book beside it), and the ways are chosen on their own step. */}
        {entry?.statbox ? <CreationCards.Statbox entry={entry} brief /> : entry && <CreationCards.Gives entry={entry} />}
        <CreationCards.Words entry={entry} text={card.text} />
      </div>
    </aside>;
  }
  // The note, its own scroller, read again from its head.
  static headed(note: HTMLElement | null): void { if (note) { note.scrollTop = 0; } }
  // The last card attended to that the step held: kept while none is found.
  static useKept(card?: CreationCard): CreationCard | undefined {
    const kept = useRef(card);
    if (card) { kept.current = card; }
    return kept.current;
  }
}
