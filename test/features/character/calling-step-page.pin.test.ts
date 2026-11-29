import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Creation } from '../../../web/engine/creation';
import { CreationEntries } from '../../../src/creation/creation-entries';
import { CallingPage } from '../../../src/handbook/calling-page';
import { Canon } from '../../../src/canon/canon';
import { CreationCards } from '../../../web/reader/creation/creation-cards';
import { ZxCreation } from '../../../web/reader/spectrum/zx-creation';
import { Typography } from '../../../src/presentation/typography';
import type { CreationCard } from '../../../src/creation/creation-flow';
import { ZxLeaf } from '../../../web/reader/spectrum/zx-leaf';

// Character › A calling chosen from its page (the owner, 29 November: "Class selection should be simple — no eyebrow
// text changing, the subtitle is fine though. Again there should be much more detail from the encyclopedia about the
// class. Let's make this page wonderful if we can"). The calling's step draws the encyclopedia's own page of it, one
// source (CallingPage, through the engine's entry): one word over it that never changes as the callings are browsed,
// its nine figures, how it plays, its own acts by name in italic, its levels at a glance; the Spectrum says the same
// acts.
describe('Character › A calling chosen from its page', () => {
  const catalog = Creation.catalog();
  const cards = catalog.callings.map(c => ({ id: c.id, name: c.name,
    entry: CreationEntries.calling(c) }) as CreationCard);
  const drawn = (card: CreationCard) => renderToStaticMarkup(createElement(CreationCards.Calling, { card }));
  it('keeps the one word over the page the same for every calling', () => {
    const kickers = cards.map(c => /data-region="kicker">([^<]*)</.exec(drawn(c))?.[1]);
    expect(new Set(kickers)).toEqual(new Set([CreationEntries.kicker]));
  });
  it('draws each calling\'s own acts from the encyclopedia\'s page, by name in italic, in both clients', () => {
    for (const card of cards) {
      const acts = CallingPage.acts(Canon.classes[card.id]!).map(a => a.name);
      expect([card.id, card.entry!.acts!.map(a => a.name)]).toEqual([card.id, acts]);
      const italic = [...drawn(card).matchAll(/<i class="act-name">([^<]*)<\/i>/g)].map(m => m[1]);
      expect([card.id, italic]).toEqual([card.id, acts.map(a => Typography.curl(a))]);
      expect(ZxCreation.arts(card)).toBe(acts.length ? ` Its arts: ${acts.join(', ')}.` : '');
    }
  });
  it('sets its nine figures over the page, and its levels to the tenth at a glance', () => {
    for (const card of cards.filter(c => c.id !== 'mystic')) {
      expect([card.id, card.entry!.plate!.length]).toEqual([card.id, 9]);
    }
    expect(Math.max(...cards.map(c => Math.max(...c.entry!.levels!.map(l => l.level))))).toBe(10);
  });
  it('sets the six as one line, never a block of their own', () => {
    for (const card of cards) {
      const html = renderToStaticMarkup(createElement(CreationCards.Statbox, { entry: card.entry! }));
      expect([card.id, html.includes('data-region="six"'), html.includes('<table class="book-scores"')])
        .toEqual([card.id, true, false]);
    }
  });
  // Its page an open book (the owner, 29 November: "Let's make this page wonderful if we can"): the engine says which
  // parts stand on which leaf, in their order; the painted page draws them so, and the Spectrum says the same parts in
  // the same order in its own dress (ZxLeaf); the figures, which only a painting shows, are the painted page's alone.
  it('sets its page as an open book, each leaf\'s parts as the engine says them, in both clients', () => {
    for (const card of cards) {
      const html = drawn(card), [left, right] = card.entry!.leaves!;
      const leaf = (side: string) => html.slice(html.indexOf(`data-leaf="${side}"`));
      const order = (at: string, parts: string[]) => parts.map(p => at.indexOf(`data-region="${p}"`));
      const l = order(leaf('left').slice(0, leaf('left').indexOf('data-leaf="right"')), left!);
      // A part with nothing to say is not drawn (the cleric's arts are its god's, chosen next).
      const g = card.entry!.glance!, has = (p: string) => p === 'acts' ? card.entry!.acts!.length > 0
        : p === 'glance' ? g.table.length + g.gains.length > 0 : true;
      const r = order(leaf('right'), right!.filter(has));
      expect([card.id, l.every((x, i) => x >= 0 && (i === 0 || x > l[i - 1]!))]).toEqual([card.id, true]);
      expect([card.id, r.every((x, i) => x >= 0 && (i === 0 || x > r[i - 1]!))]).toEqual([card.id, true]);
      const said = card.entry!.leaves!.flat().flatMap(p => ZxLeaf.lines(p, card.entry!).map(([h]) => h))
        .filter(Boolean);
      expect([card.id, said.indexOf('HIT DIE') < said.indexOf('WHO BECOMES ONE')]).toEqual([card.id, true]);
    }
  });
  it('says its hit die, saves and gear in a compact block, and its levels to the tenth at a glance', () => {
    for (const card of cards) {
      const e = card.entry!;
      expect([card.id, e.brief!.map(([k]) => k).filter(k => ['Hit die', 'Saves', 'Gear'].includes(k))])
        .toEqual([card.id, ['Hit die', 'Saves', 'Gear']]);
      expect([card.id, !!e.becomes]).toEqual([card.id, true]);
    }
    const mage = cards.find(c => c.id === 'mage')!.entry!.glance!;
    expect([mage.top, mage.table.length, mage.table[0]!.cells.length, mage.table[0]!.head]).toEqual([10, 5, 10, '1st']);
    expect(cards.find(c => c.id === 'warrior')!.entry!.glance!.gains.map(([n]) => n)).toEqual([3, 5, 7, 9, 10]);
  });
});
