import { describe, expect, it } from 'bun:test';
import { createElement, Fragment } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Creation } from '../../../web/engine/creation';
import { EngineCreation } from '../../../web/engine/engine-creation';
import { StagesRail } from '../../../web/reader/stages-rail';
import { Typography } from '../../../src/presentation/typography';
import { HeroPage } from '../../../web/reader/hero-page';
import type { Setting } from '../../../src/creation/protocol';
import making from '../../../data/origins/making.json';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › Creation's stages and the life made (the
// owner's play, 28 November, evening: "we use/abuse the menu action items to tell the current state of the character,
// rather than displaying the information as an instrument on the left. They should only even show real actions … show
// a rail of stages/phases for complex actions like character creation … if the decision is set out or change
// something, let those be the two actions"; OR-2256). The engine says the making's stages (done, here, ahead; a done
// one reached back to), the life made whole as its own page will show it (Heroes, DR-377), and setting out's second
// act; the page draws the stages as a rail apart from the menu, over the life's own page.
const names = { human: { she: ['Wenna'], he: ['Odo'], they: ['Wren'] } };
const core: Setting = { title: 'Marshfen', generated: true, pitch: { heading: '', text: '' }, names,
  party: [Creation.protagonist('human', 'stages', names)],
  offers: { ancestries: making.ancestries, callings: making.callings, unasked: ['before', 'trade'] } };
const made = () => { const e = new EngineCreation(); e.begun(core, { campaign: 'generated', seed: 'stages' }); return e; };
describe('Interface › Creation\'s stages and the life made', () => {
  it('says the making\'s stages, setting out last, the done ones reached back to from the rail', () => {
    const e = made();
    e.choose('presenting', 'he'); e.choose('sign', 'sign_fox');
    const stages = e.state().stages;
    // Its phases (OR-2480): who one is, the calling, the name, the perk, and setting out last; each step asked in one
    // of them.
    expect(stages.map(s => s.id)).toEqual(['who', 'calling', 'name', 'perk', 'go']);
    expect(stages.flatMap(s => s.steps!.map(t => t.id))).toEqual([...e.state().steps.map(s => s.id), 'go']);
    expect(stages.map(s => [s.id, s.state, !!s.reach, s.to])).toEqual([['who', 'done', true, 'presenting'],
      ['calling', 'here', false, undefined], ['name', 'ahead', false, undefined], ['perk', 'ahead', false, undefined],
      ['go', 'ahead', false, undefined]]);
    // Back to a done stage from the way, and on from there as before (not straight back to setting out).
    e.choose('to', 'presenting');
    expect([e.state().at, e.state().on]).toEqual(['presenting', 'sign']);
    const html = renderToStaticMarkup(createElement(StagesRail.View, { stages, label: 'stages', go: () => undefined }));
    expect((html.match(/data-control="stage"/g) ?? []).length).toBe(1);
    expect(html).toContain('data-stage-id="presenting"');
    expect(html).toContain('aria-current="step"');
    // A page gone on at a press before the engine has answered draws the rail at the step it shows.
    const ahead = renderToStaticMarkup(createElement(StagesRail.View, { stages, at: 'name', label: 'stages',
      go: () => undefined }));
    expect(ahead).toContain('<li data-stage="here" data-phase="name" aria-current="step"><span class="stage-mark">');
  });
  it('shows the life made as its own page will, ready at the step before setting out, and offers two acts there', () => {
    const e = made();
    e.choose('calling', 'thief');
    expect(e.state().hero).toBeUndefined();
    for (let i = 0; e.state().on !== 'go' && i < 20; i++) { e.choose('onward', ''); }
    const before = e.state().hero!, s = e.choose('onward', ''), hero = s.hero!;
    expect(before).toEqual(hero);
    expect([s.at, hero.line, s.change.label]).toEqual(['go', 'Human thief, level 1', 'Change something']);
    expect(hero.bars.map(b => b.short)).toEqual(['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA']);
    expect(hero.figures.map(f => f.label)).toEqual(['Hit points', 'Armour class', 'In hand']);
    const parts = HeroPage.parts(hero);
    const html = renderToStaticMarkup(createElement(Fragment, {}, parts.background, parts.header, parts.narrative));
    expect(html.match(/class="hero-bar"/g)).toHaveLength(6);
    expect(html).toContain(`<h1 class="hero-name">${hero.name}</h1>`);
    // The six say what their best and their least are for, there whatever the hand is over (OR-13511).
    expect(html).toContain(`<p class="hero-said">${Typography.curl(hero.rests)}</p>`);
  });
});
