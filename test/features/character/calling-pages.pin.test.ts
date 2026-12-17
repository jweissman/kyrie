import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Creation } from '../../../web/engine/creation';
import { EngineCreation } from '../../../web/engine/engine-creation';
import { CreationCards } from '../../../web/reader/creation/creation-cards';
import { Typography } from '../../../src/presentation/typography';
import { CallingPage } from '../../../src/handbook/calling-page';
import { Canon } from '../../../src/canon/canon';
import { Advancement } from '../../../src/rules/advancement';
import { CanonVocabulary } from '../../../src/canon/canon-vocabulary';
import { CatalogContext } from '../../../src/item-catalog';
import { Handbooks } from '../../../src/handbook/handbooks';
import { Encyclopedia } from '../../../src/handbook/encyclopedia';
import { EncyclopediaHtml } from '../../../src/handbook/encyclopedia-html';
import type { Setting } from '../../../src/creation/protocol';
import making from '../../../data/origins/making.json';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Character › Each calling's page, a page deep (the
// owner, 29 November: "the encyclopedia entry for the class … should be deeper; it should resemble an SRD statbox and
// definition, which would easily be a page of content. It doesn't need to recap common abilities. We should write
// sociological commentary for the professions"; OR-2513). Every calling offered has its page, the same in creation's
// book (read from its figure) and in the encyclopedia's Callings chapter: its statbox from the catalog as the engine
// plays it (its six, its hit die, the quality it leans on, its saves, armour, weapons, what it carries and its coin),
// its levels from the first to the fifth (the mystic's three, as far as it is built), its definition, its place among
// folk under four heads, and its ways where it has them. What every calling has alike is not said on each.
const names = { human: { she: ['Wenna'], he: ['Odo'], they: ['Wren'] } };
const core: Setting = { title: 'Marshfen', generated: true, pitch: { heading: '', text: '' }, names,
  party: [Creation.protagonist('human', 'pages', names)],
  offers: { ancestries: making.ancestries, callings: making.callings, perks: making.perks, unasked: ['before', 'trade'] } };
// Its place among folk, one continuous account after its definition, never under heads (OR-8552).
const account = (id: string) => CallingPage.account(Canon.classes[id]!);
const lines = ['Hit die', 'Leans on', 'Saves', 'Armour', 'Weapons', 'Carries', 'Coin'];
const step = () => { const e = new EngineCreation(); e.begun(core, { campaign: 'generated', seed: 'pages' }); return e; };

describe('Character › Each calling\'s page, a page deep', () => {
  const cards = step().state().steps.find(s => s.id === 'calling')!.cards;
  it('gives every calling offered its statbox, levels, definition, place among folk and ways', () => {
    expect(cards.map(c => c.id).sort()).toEqual([...making.callings].sort());
    for (const card of cards) {
      const entry = card.entry!, c = Canon.classes[card.id]!;
      expect([card.id, entry.book]).toEqual([card.id, 'Callings']);
      expect([card.id, entry.statbox!.map(([k]) => k).filter(k => lines.includes(k))]).toEqual([card.id, lines]);
      expect(entry.statbox!.find(([k]) => k === 'Hit die')![1]).toBe(`d${c.hitDie}`);
      expect(entry.scores!.map(([k]) => k)).toEqual(['Str', 'Dex', 'Con', 'Int', 'Wis', 'Cha']);
      // To the twentieth level (OR-9720), or as far as it is built (the mystic's three, OR-2440), each by the
      // experience the rules' table reaches it at, and what is taken at it: a perk at every level after the first, a
      // feat at the fifths where the calling has one left.
      const top = card.id === 'mystic' ? 3 : 20;
      const levels = Array.from({ length: top }, (_, i) => i + 1);
      expect([card.id, entry.levels!.map(l => l.level)]).toEqual([card.id, levels]);
      expect([card.id, entry.levels!.map(l => l.experience)])
        .toEqual([card.id, levels.map(l => Advancement.threshold(l))]);
      expect([card.id, entry.levels!.slice(1).every(l => l.takes?.[0] === 'a perk')]).toEqual([card.id, true]);
      expect(entry.levels![0]!.gains[0]).toMatch(/^Begins knowing /);
      const feats = entry.levels!.flatMap(l => (l.takes ?? []).filter(t => t.startsWith('a feat')).map(() => l.level));
      expect([card.id, feats.every(l => l % 5 === 0 && l < 20)]).toEqual([card.id, true]);
      // Its definition, then its place among folk, one account, never under heads; each paragraph short.
      expect(entry.text![0]).toEqual({ text: c.defined! });
      expect([card.id, entry.text!.slice(1)]).toEqual([card.id, account(card.id).map(text => ({ text }))]);
      expect([card.id, account(card.id).length]).toEqual([card.id, 4]);
      for (const p of entry.text!) {
        expect([card.id, p.text.split(/\s+/).length <= 70]).toEqual([card.id, true]);
        expect(p.text).not.toMatch(/\b(someone|something)\b/i);
      }
      expect([card.id, entry.ways!.map(w => w.id)]).toEqual([card.id, c.specializations ?? []]);
      // Nothing every calling has alike: Defend is said nowhere on it.
      expect(JSON.stringify([entry.statbox, entry.levels])).not.toMatch(/Defend/);
    }
  });
  it('opens in creation\'s book as its page, read from its figure: statbox, levels, account and ways', () => {
    for (const card of cards) {
      const html = renderToStaticMarkup(createElement(CreationCards.Book, { card, section: 'Callings',
        back: () => undefined, before: card, after: card, page: () => undefined, out: 'All the callings' }));
      expect(html).toContain('data-region="statbox"');
      expect((html.match(/<tr data-level="\d+"/g) ?? []).length).toBe(card.entry!.levels!.length);
      expect(html).not.toContain('run-in');
      expect(html).toContain(`<p class="book-para">${Typography.curl(account(card.id)[0]!)}`);
      expect(html.includes('data-region="ways"')).toBe((card.entry!.ways ?? []).length > 0);
      expect(html).toContain('All the callings');
    }
  });
  it('is the Callings chapter of the encyclopedia, each a page: its statbox, its levels, its account', () => {
    const book = new Encyclopedia(new Handbooks(process.cwd(), CanonVocabulary.context(), CatalogContext.canon), []);
    const page = new EncyclopediaHtml(book).chapter(book.chapters.find(c => c.id === 'callings')!);
    expect(page).toContain('<div class="entries pages">');
    for (const id of making.callings) {
      const article = new RegExp(`<article class="item entry calling-page" id="class-${id}">[^]*?</article>`).exec(page)![0];
      expect(article).toContain('<div class="statblock">');
      expect(article).toContain('<table class="levels">');
      for (const line of lines) { expect([id, article.includes(`<b>${line}.</b>`)]).toEqual([id, true]); }
      expect([id, article.includes('run-in')]).toEqual([id, false]);
      expect(article).toContain(Canon.classes[id]!.defined!.slice(0, 30));
    }
  });
});
