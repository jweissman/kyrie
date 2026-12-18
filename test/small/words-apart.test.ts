import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CreationCards } from '../../web/reader/creation/creation-cards';
import { FightStage } from '../../web/reader/stage/fight-stage';
import type { ReaderApp } from '../../web/reader/reader-app';

// The page's words as they are read when the text is taken, as a screen reader takes it and the blind harness reads
// the page (OR-10162, the careful reader's fourth cold run): the fight's aftermath read "WHAT IT COSTGytha unhurt", its
// label set off by a margin alone; a calling's lede "Awarrior fights for a living", the space after its floated
// initial beginning the line, and dropped from the text (creation.css: .book-lede::first-letter).
const text = (html: string) => html.replace(/<[^>]+>/g, '').replace(/&#x27;/g, '\'');
describe('the page\'s words, read as text', () => {
  it('keep a label a word apart from what it labels', () => {
    const app = { state: { frame: { combat: { allies: [{ id: 'g', name: 'Gytha', hp: 12, maxHp: 12 }], cost: ['Gytha unhurt'] },
      screen: { objectives: [], aims: [] } }, fight: { began: {} } } } as unknown as ReaderApp;
    expect(text(renderToStaticMarkup(createElement(FightStage.Aftermath, { app })))).toContain('What it cost Gytha unhurt');
  });
  it('hold a lede\'s initial of one letter to the word after it', () => {
    const one = text(renderToStaticMarkup(createElement(CreationCards.Words, { text: 'A warrior fights for a living.', one: true })));
    const all = text(renderToStaticMarkup(createElement(CreationCards.Words, { text: 'A ranger knows the woods.' })));
    expect([one, all]).toEqual(['A warrior fights for a living.', 'A ranger knows the woods.']);
    expect(CreationCards.lede('Rangers know the woods.')).toBe('Rangers know the woods.');
  });
});
