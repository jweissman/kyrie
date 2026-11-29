import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Creation } from '../../../web/engine/creation';
import { EngineCreation } from '../../../web/engine/engine-creation';
import { StagesRail } from '../../../web/reader/stages-rail';
import { LifeCard } from '../../../web/reader/creation/life-card';
import type { Setting } from '../../../src/creation/protocol';
import making from '../../../data/origins/making.json';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › Creation's stages and the life made (the
// owner's play, 28 November, evening: "we use/abuse the menu action items to tell the current state of the character,
// rather than displaying the information as an instrument on the left. They should only even show real actions … show
// a rail of stages/phases for complex actions like character creation … if the decision is set out or change
// something, let those be the two actions"; OR-2256). The engine says the making's stages (done, here, ahead; a done
// one reached back to), the life made as an instrument's facts, and setting out's second act; the page draws the
// stages as a rail apart from the menu and the life as a card beside it.
const names = { human: { she: ['Wenna'], he: ['Odo'], they: ['Wren'] } };
const core: Setting = { title: 'Marshfen', generated: true, pitch: { heading: '', text: '' }, names,
  party: [Creation.protagonist('human', 'stages', names)],
  offers: { ancestries: making.ancestries, callings: making.callings, perks: making.perks, unasked: ['before', 'trade'] } };
const made = () => { const e = new EngineCreation(); e.begun(core, { campaign: 'generated', seed: 'stages' }); return e; };
describe('Interface › Creation\'s stages and the life made', () => {
  it('says the making\'s stages, setting out last, the done ones reached back to from the rail', () => {
    const e = made();
    e.choose('presenting', 'he'); e.choose('sign', 'sign_fox');
    const stages = e.state().stages;
    // Its phases (OR-2480): who one is, the calling, the name, and setting out last; each step asked in one of them.
    expect(stages.map(s => s.id)).toEqual(['who', 'calling', 'name', 'go']);
    expect(stages.flatMap(s => s.steps!.map(t => t.id))).toEqual([...e.state().steps.map(s => s.id), 'go']);
    expect(stages.map(s => [s.id, s.state, !!s.reach, s.to])).toEqual([['who', 'done', true, 'presenting'],
      ['calling', 'here', false, undefined], ['name', 'ahead', false, undefined], ['go', 'ahead', false, undefined]]);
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
  it('draws the life made as an instrument, the calling by its figure, and offers two acts at its end', () => {
    const e = made();
    e.choose('calling', 'thief');
    const s = e.state();
    expect(s.portrait.facts.map(f => f.head)).toEqual(['Calling', 'Born under', 'Before this', 'Carries']
      .filter(h => s.portrait.facts.some(f => f.head === h)));
    expect(s.portrait.facts[0]).toMatchObject({ head: 'Calling', value: 'Human thief', figure: { sheet: 'callings', at: 1 } });
    expect(s.change.label).toBe('Change something');
    const html = renderToStaticMarkup(createElement(LifeCard.View, { portrait: s.portrait }));
    expect(html).toContain('data-region="life"');
    expect(html).toContain('<dt>Calling</dt>');
  });
});
