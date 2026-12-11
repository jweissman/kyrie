import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Creation } from '../../../web/engine/creation';
import { EngineCreation } from '../../../web/engine/engine-creation';
import { ComposedOptions } from '../../../web/reader/creation/composed-options';
import { ComposedCreation } from '../../../web/reader/creation/composed-creation';
import { CallingWheel } from '../../../web/reader/creation/calling-wheel';
import { CallingNote } from '../../../web/reader/creation/calling-note';
import { StagesRail } from '../../../web/reader/stages-rail';
import { CallingPage } from '../../../src/handbook/calling-page';
import { Canon } from '../../../src/canon/canon';
import { LifeCard } from '../../../web/reader/creation/life-card';
import type { Setting } from '../../../src/creation/protocol';
import making from '../../../data/origins/making.json';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Character › The calling as an instrument (the owner,
// 29 November: "the instrument for selecting them should be 'interesting' but then their subsequent use should be tiny
// icons, indicators in the rail where the person is being built"; and 2 December, OR-7190: "a rotating arrangement of
// class emblems can be an instrument … It should never allow the player to perform a gameplay action for which there
// is no corresponding authoritative action item"). The engine says the step's instrument is the owner's emblems, on
// the folio; the page sets the rows (the authority, their names alone) and the wheel of emblems in the same order, the
// same three operations on each; the encyclopedia's note follows attention and keeps the last; once taken, the calling
// stands as its tiny figure in the rail and in the life made, nowhere large.
const names = { human: { she: ['Wenna'], he: ['Odo'], they: ['Wren'] } };
const core: Setting = { title: 'Marshfen', generated: true, pitch: { heading: '', text: '' }, names,
  party: [Creation.protagonist('human', 'instrument', names)],
  offers: { ancestries: making.ancestries, callings: making.callings, perks: making.perks, unasked: ['before', 'trade'] } };
const made = () => { const e = new EngineCreation(); e.begun(core, { campaign: 'generated', seed: 'instrument' }); return e; };
const told = { look: () => undefined, read: () => undefined, choose: () => undefined };
describe('Character › The calling as an instrument', () => {
  it('hints the emblems as the calling\'s instrument, on the folio, every calling offered by its picture, all at once', () => {
    const step = made().state().steps.find(s => s.id === 'calling')!;
    expect(step.hints).toEqual({ instrument: 'emblems', theme: 'folio' });
    expect(step.all).toBe(true);
    expect(step.cards.map(c => c.art)).toEqual(step.cards.map(c => `emblems/${c.id}.webp`));
  });
  it('draws the rows as names alone and the wheel in their order, one card lit in both', () => {
    const step = made().state().steps.find(s => s.id === 'calling')!;
    const offer = ComposedOptions.of(step);
    const rows = renderToStaticMarkup(createElement(ComposedCreation.Options, { offer, page: step.page, list: true,
      turn: () => undefined, lit: 'ranger', consider: () => undefined, choose: () => undefined, read: () => undefined,
      press: step.press }));
    const wheel = renderToStaticMarkup(createElement(CallingWheel.View, { cards: step.cards, lit: 'ranger',
      facing: 'ranger', press: step.press, ...told }));
    const ids = (html: string, attr: string) => [...html.matchAll(new RegExp(`${attr}="([^"]+)"`, 'g'))].map(m => m[1]);
    expect(ids(wheel, 'data-emblem')).toEqual(ids(rows, 'data-option'));
    expect(rows).not.toMatch(/row-glyph|row-figure/);
    // The one attended to lit in each, the wheel facing it, its picture the owner's.
    expect(rows).toMatch(/data-option="ranger"[^>]*data-considered="true"/);
    expect(wheel).toMatch(/data-emblem="ranger"[^>]*data-front="true"[^>]*data-considered="true"/);
    expect(wheel).toContain('<img src="paintings/emblems/ranger.webp" alt="" draggable="false"/>');
    // Held as its row is held: the same press, the emblem out of the keys' way (the rows are theirs).
    expect(wheel).toMatch(/data-emblem="mage"[^>]*tabindex="-1"|tabindex="-1"[^>]*data-emblem="mage"/);
    expect(wheel.match(/data-press="hold"/g)?.length).toBe(step.cards.length);
  });
  it('turns the shorter way round', () => {
    const turns: number[] = [];
    const Probe = ({ at }: { at: number }) => { turns.push(CallingWheel.useTurn(at, 6)); return null; };
    const root = renderToStaticMarkup(createElement(Probe, { at: 5 }));
    expect(root).toBe('');
    expect(turns).toEqual([-5 / 6]);
  });
  it('notes the calling attended to, from the encyclopedia, and keeps the last where none is found', () => {
    const step = made().state().steps.find(s => s.id === 'calling')!;
    const note = renderToStaticMarkup(createElement(CallingNote.View, { cards: step.cards, lit: 'monk', section: 'Callings' }));
    expect(note).toMatch(/^<aside class="calling-note" data-region="note" data-note="monk"/);
    expect(note).toContain('<span>The Encyclopedia of Imbar</span><span>Callings</span>');
    expect(note).toContain('data-region="statbox"');
    // Its six alone, no lines nor levels (OR-8371), and its whole account without heads, as the encyclopedia tells it
    // (the owner, 13 December: "much more encyclopedia content … as notes on the class selection page").
    expect(note).toContain('class="book-scores"');
    expect(note).not.toContain('data-region="levels"');
    expect(note).not.toContain('book-lines');
    expect(note).not.toContain('run-in');
    expect(note.match(/class="book-(lede|para)"/g)).toHaveLength(1 + CallingPage.account(Canon.classes.monk!).length);
  });
  it('once taken, stands for the life tiny in the rail, and at its icon size in the life made', () => {
    const e = made();
    e.choose('presenting', 'he'); e.choose('sign', 'sign_fox'); e.choose('calling', 'monk');
    const s = e.state(), rail = renderToStaticMarkup(createElement(StagesRail.View, { stages: s.stages,
      label: 'stages', go: () => undefined }));
    // The design system's figure (FigureMark, OR-2512): tiny in the rail, 16 px, a quarter of its cell (the 12 to 16
    // asked); in the life made at its icon size, 32 px, half the cell (the owner, 29 November: "one tick higher").
    expect(rail).toContain('<svg class="calling-figure figure-tiny stage-figure" width="16" height="16" viewBox="0 0 64 64"');
    const life = renderToStaticMarkup(createElement(LifeCard.View, { portrait: s.portrait }));
    expect(life).toContain('<svg class="calling-figure figure-icon life-figure" width="32" height="32" viewBox="0 0 64 64"');
  });
});
