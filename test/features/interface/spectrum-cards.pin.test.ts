import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ZxCards } from '../../../web/reader/spectrum/zx-cards';
import type { ZxLine } from '../../../web/reader/spectrum/zx-screen';
import { ZxTemplates } from '../../../web/reader/spectrum/zx-templates';
import { CreationFlow } from '../../../src/creation/creation-flow';
import { Creation } from '../../../web/engine/creation';
import type { ReaderApp } from '../../../web/reader/reader-app';
import type { Setting } from '../../../src/creation/protocol';
import making from '../../../data/origins/making.json';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › The cards in the Spectrum (the owner, 29
// November: "integrate these cards in the spectrum game particularly"; register OR-2587;
// doc/design/arcana-2026-11-29.md (archived: docs-prune-2026-12-28)). The card table is a Spectrum template of its own
// (web/reader/spectrum/
// zx-cards.tsx), registered with the frame and drawn while the engine says the company is at a card table
// (Screen.engaged.table): her leader face up, two hands face down and the company's leader, a strip of the Spectrum's
// own pixels; the tricks as pips; the rows the engine's. Creation's draw lays the cards dealt out the same (CardDraw,
// OR-6087): face down until turned over, then a black card's cell or a Major Arcanum's painting as the engine crops it.
const app = (table?: object, view = 'here') => ({ state: { phase: 'play', view, frame: { screen: { running: true,
  engaged: { id: 'x', ...table ? { table } : {} } } } }, attention: { kind: 'place' }, menu: {} }) as unknown as ReaderApp;
describe('Interface › The cards in the Spectrum', () => {
  it('is a template of its own, drawn while the engine says the company sits at a card table', () => {
    expect(ZxTemplates.ids()).toContain('cards');
    expect(ZxTemplates.for(app({ mine: 0, hers: 0, carried: [] }))?.id).toBe('cards');
    expect(ZxTemplates.for(app())).toBeUndefined();
  });
  it('gives way to a page opened from the table, and comes back under it (OR-6160)', () => {
    // "Your character" taken at the table had drawn the table again, and the book came up once the hand was walked
    // out on, in place of the landing gone to.
    expect(ZxTemplates.for(app({ mine: 0, hers: 0, carried: [] }, 'company'))).toBeUndefined();
  });
  it('lays out her leader painted, the hands face down and the company\'s black card, with the tricks as pips', () => {
    const table = { mine: 1, hers: 0, theirs: 'magician', yours: 'masked_heart', carried: ['masked_heart'] };
    expect(ZxCards.table(table).map(c => c.face.kind)).toEqual(['painted', 'back', 'back', 'black']);
    expect(ZxCards.table(table).at(-1)).toEqual({ face: { kind: 'black', at: 0, sheet: 'cards' }, bright: true });
    expect(ZxCards.face('winter')).toEqual({ kind: 'black', at: 0, sheet: 'winter' });
    expect(ZxCards.tricks(table)).toBe('YOU ■□   HER □□');
    expect(ZxCards.leaders(table)).toBe('Her leader: the Magician. Yours: the Masked Heart.');
    expect(ZxCards.leaders({ mine: 0, hers: 0, carried: [] })).toBe('You have no leader to lay.');
    // The dealer's words are shown, not how the cards lie, which the table draws; until something is said, the place's
    // last line (OR-11572).
    const said = (...ls: ZxLine[]) => ZxCards.said(ls).map(l => l.text), fire = { text: 'A fire burns.' };
    const dealt = { text: 'Two hands lie dealt.', kind: 'change' };
    expect(said(fire, { text: 'I cheat.', kind: 'telling', now: true }, { ...dealt, now: true })).toEqual(['I cheat.']);
    expect(said(fire, { ...dealt, now: true })).toEqual(['Two hands lie dealt.']);
    expect(said(fire, dealt)).toEqual(['Two hands lie dealt.']);
    const html = renderToStaticMarkup(createElement(ZxCards.Spread, { cards: ZxCards.table(table), label: 'the table' }));
    expect(html).toContain('data-region="cards"');
    expect(html).toContain('data-cards="4"');
    expect(html).toMatch(/image-rendering:\s*pixelated/);
  });
  it('lays out creation\'s draw as the engine deals it: face down, then turned over, and the hold only on a face', () => {
    const setting: Setting = { title: 'Marshfen', generated: true, pitch: { heading: '', text: '' },
      names: { human: { she: ['Wenna'] } }, party: [{ name: 'Wenna', raceId: 'human', classId: 'mage', pronouns: 'she',
        traits: ['necromancer'] }],
      offers: { ancestries: making.ancestries, callings: making.callings, cards: making.cards } };
    const flow = new CreationFlow(setting, Creation.catalog()), step = () => flow.steps().find(s => s.id === 'card')!;
    expect(step().cards.slice(0, 3).map(c => ZxCards.drawn(c.face)?.kind)).toEqual(['back', 'back', 'back']);
    for (const c of step().cards.slice(0, 3)) { flow.choose('face', c.id); }
    const kinds = step().cards.slice(0, 3).map(c => ZxCards.drawn(c.face)?.kind);
    expect(kinds.filter(k => k === 'painted')).toHaveLength(2);
    expect(kinds.filter(k => k === 'black')).toHaveLength(1);
    const html = renderToStaticMarkup(createElement(ZxCards.Faces, { step: step() }));
    expect(html).toContain('data-cards="3"');
    expect(html).toContain('aria-label="the cards dealt"');
  });
});
