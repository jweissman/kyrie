import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Creation } from '../../../web/engine/creation';
import { EngineCreation } from '../../../web/engine/engine-creation';
import { ComposedOptions } from '../../../web/reader/creation/composed-options';
import { ComposedCreation } from '../../../web/reader/creation/composed-creation';
import { ZxCreation } from '../../../web/reader/spectrum/zx-creation';
import type { ReaderApp } from '../../../web/reader/reader-app';
import type { Setting } from '../../../src/creation/protocol';
import making from '../../../data/origins/making.json';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Character › A standing chosen at the start (the
// owner, 29 November, evening: "selecting your 'standing' or status (commoner, hero, aristocrat, prince) — these should
// play as increasing difficulty levels … having a phase of creation dedicated to picking this"; doc/design/
// direction-2026-11-29-standing.md; the feature map's standing-start). The engine asks it as a step of its own, in a
// phase of its own, after who one is: four cards from the easiest, each by what it holds and owes in a line and the
// reference's facts of it, taken by a hold. Unchosen, the life is a hero, today's start. The commoner sets out with a
// dagger, not the calling's arms, and the life made says so. Both clients draw the step as they draw every step: nothing
// of it is the page's.
const names = { human: { she: ['Wenna'], he: ['Odo'], they: ['Wren'] } };
const core: Setting = { title: 'Marshfen', generated: true, pitch: { heading: '', text: '' }, names,
  party: [Creation.protagonist('human', 'standing', names)],
  offers: { ancestries: making.ancestries, callings: making.callings, unasked: ['before', 'trade'],
    standings: making.standings } };
const made = (setting = core) => {
  const e = new EngineCreation(); e.begun(setting, { campaign: 'generated', seed: 'standing' }); return e;
};
const step = (e: EngineCreation) => e.state().steps.find(s => s.id === 'standing')!;
describe('Character › A standing chosen at the start', () => {
  it('asks the standing in a phase of its own, its four by what each holds and owes, taken by a hold', () => {
    const e = made(), s = step(e);
    expect(e.state().stages.map(x => [x.id, x.steps!.map(t => t.id)])).toEqual([['who', ['presenting', 'sign']],
      ['standing', ['standing']], ['calling', ['calling']], ['name', ['name']], ['perk', ['perk']],
      ['go', ['go']]]);
    expect([s.ask, s.present, s.press]).toEqual(['Choose your standing', 'rows',
      { kind: 'hold', ms: expect.any(Number), take: 'Be born to this' }]);
    // Each line says the wealth chart's purse (OR-7451): a commoner none, an aristocrat ten thousand, a prince's not
    // counted.
    expect(s.cards.map(c => [c.name, c.line])).toEqual([['Commoner', 'No coin, a dagger, and a living to make.'],
      ['Hero', 'Your calling\'s kit, a little coin, and the road.'],
      ['Aristocrat', 'Ten thousand coin, most of it owed, and a known name.'], ['Prince', 'A seat, a claim, and a rival.']]);
    // What each holds and owes, as the reference says it beside the card.
    expect(s.cards[0]!.entry!.facts.map(([h]) => h)).toEqual(['Purse', 'Calling', 'Carries', 'Known to', 'Owes', 'Reaches',
      'Rises']);
    expect(s.cards[2]!.entry!.facts).toContainEqual(['Owes',
      '9,000 coin to the house\'s creditor, called on the fifth day. Unmet, the house\'s name is lost']);
    // Unchosen, a hero: drawn, never shown as chosen.
    expect([s.chosen, s.drawn]).toEqual([undefined, 'hero']);
    // A setting that names no standings asks none (an authored campaign, a spec's own).
    expect(step(made({ ...core, offers: { ...core.offers!, standings: undefined } }))).toBeUndefined();
  });
  it('sets out with the standing chosen, the commoner with a dagger and the life made saying so', () => {
    const e = made();
    e.choose('presenting', 'she'); e.choose('sign', 'sign_fox'); e.choose('standing', 'commoner');
    const s = e.state();
    // Only a hero takes a heroic calling (OR-8850; the owner, 19 December: "Only heroes should choose heroic classes"):
    // the commoner's is the commoner's, its calling's step not asked, as the aristocrat's noble.
    expect([s.at, s.member.standing, step(e).chosen, s.member.classId, s.steps.some(x => x.id === 'calling')])
      .toEqual(['name', 'commoner', 'commoner', 'commoner', false]);
    expect(e.starting().party[0]).toMatchObject({ standing: 'commoner', classId: 'commoner' });
    const after = e.choose('drawn', s.member.name!);
    // The life made as its own page will show it (EngineHero, DR-377), once setting out is next.
    expect(after.hero!.line).toBe('Human commoner, level 1');
    expect(after.life.at(-1)).toBe('A dagger in hand.');
    expect(after.review.find(r => r.step === 'standing')).toEqual({ step: 'standing', head: 'Standing', name: 'Commoner' });
    expect(e.starting().party[0]!.standing).toBe('commoner');
    // A hero carries the calling's weapon, as today.
    const hero = made();
    hero.choose('standing', 'hero'); hero.choose('calling', 'warrior');
    expect(hero.state().life.at(-1)).toMatch(/^An? \w+ in hand\.$/);
    expect(hero.state().life.at(-1)).not.toBe('A dagger in hand.');
  });
  // The aristocrat takes no heroic calling (the owner, 30 November: "An aristocrat has no heroic callings, but a
  // different starting situation"): born to a house, a noble, its calling's step not asked; another standing chosen
  // after, a heroic calling again, and the noble never among them.
  it('makes an aristocrat a noble, not asked a heroic calling, and a hero a hero again', () => {
    const e = made();
    e.choose('presenting', 'she'); e.choose('sign', 'sign_fox'); e.choose('standing', 'aristocrat');
    const s = e.state();
    expect([s.member.classId, s.steps.some(x => x.id === 'calling'), s.at]).toEqual(['noble', false, 'name']);
    expect(e.starting().party[0]).toMatchObject({ standing: 'aristocrat', classId: 'noble' });
    e.choose('to', 'standing'); e.choose('standing', 'hero');
    const hero = e.state(), calling = hero.steps.find(x => x.id === 'calling')!;
    expect(hero.member.classId).not.toBe('noble');
    expect(calling.cards.map(c => c.id).sort()).toEqual([...making.callings].sort());
    // And a commoner chosen after, the commoner's own, never a heroic one (OR-8850).
    e.choose('to', 'standing'); e.choose('standing', 'commoner');
    expect([e.state().member.classId, e.state().steps.some(x => x.id === 'calling')]).toEqual(['commoner', false]);
  });
  it('is drawn by the mono page and by the Spectrum as every step is, its four rows and the way out', () => {
    const s = step(made()), offer = ComposedOptions.of(s);
    const mono = renderToStaticMarkup(createElement(ComposedCreation.Options, { offer, page: s.page,
      turn: () => undefined, lit: '', consider: () => undefined, choose: () => undefined, read: () => undefined,
      press: s.press }));
    for (const id of making.standings) { expect(mono).toContain(`data-option="${id}"`); }
    const none = () => undefined;
    const opening = { roll: none, begin: none, choose: none, drawn: none, move: none, title: none, edit: none };
    const app = { state: { waiting: false, creation: { back: true, portrait: {} } }, opening } as unknown as ReaderApp;
    // Its ways out the console line's marks since OR-8548: no page of the Spectrum's over four rows.
    const zx = ZxCreation.step(app, s);
    expect(zx.rows.map(r => r.label)).toEqual(['Commoner', 'Hero', 'Aristocrat', 'Prince']);
    expect(zx.rail!.map(m => m.label)).toEqual(['Set out now', 'Back']);
  });
});
