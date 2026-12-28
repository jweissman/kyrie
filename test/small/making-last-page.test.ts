import { describe, expect, it } from 'bun:test';
import { createElement, Fragment } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Creation } from '../../web/engine/creation';
import { EngineCreation } from '../../web/engine/engine-creation';
import { ComposedGo } from '../../web/reader/creation/composed-go';
import type { ReaderApp } from '../../web/reader/reader-app';
import type { Setting } from '../../src/creation/protocol';
import { CompanyPortraits } from '../../src/paintings/company-portraits';

// The making's last page, as the painted page draws it, holds the whole life: its scores, its hit points, its armour
// and its weapon. Of a life that comes home to a family it had held the name alone (OR-12907): the engine told it by
// the family's name, and the page, asking for the given one, took that for another life's telling.
class LastPage {
  static readonly names = { human: { she: ['Wenna'], he: ['Odo'], they: ['Wren'] } };
  static made(family?: string) {
    const setting: Setting = { title: 'Marshfen', generated: true, pitch: { heading: '', text: '' }, names: this.names,
      origins: [{ id: 'kin', title: 'Coming home', choice: 'Your father did not come home', ...family ? { family } : {} }],
      party: [Creation.protagonist('human', 'last-page', this.names)] };
    const e = new EngineCreation();
    e.begun(setting, { campaign: 'generated', seed: 'last-page' });
    for (const [step, value] of [['presenting', 'she'], ['calling', 'warrior'], ['name', 'Wenna']] as const) { e.choose(step, value); }
    for (let i = 0; e.state().at !== 'go' && i < 20; i++) { e.choose('onward', ''); }
    return { e, setting, state: e.state() };
  }
  // The page's own parts, over what the client holds: the engine's last answer, and the name it was asked for.
  static drawn({ setting, state }: ReturnType<typeof LastPage.made>): string {
    const app = { state: { creation: state, setting, party: [state.member] }, opening: {} } as unknown as ReaderApp;
    const page = ComposedGo.parts({ app, frame: {}, changing: false, change: ComposedGo.none });
    return renderToStaticMarkup(createElement(Fragment, {}, page.header, page.narrative));
  }
}
describe('the making\'s last page', () => {
  it('holds the scores, hit points, armour and weapon of a life that comes home to its family, as of any other', () => {
    for (const family of [undefined, 's2:drover']) {
      const made = LastPage.made(family), hero = made.state.hero!, html = LastPage.drawn(made);
      expect(hero.name).toMatch(family ? /^Wenna [A-Z][a-z]+$/ : /^Wenna$/);
      expect(html).toContain(`<h1 class="hero-name">${hero.name}</h1>`);
      expect(html).toContain('Human warrior, level 1');
      expect(hero.bars.map(b => b.mod.trim())).not.toContain('');
      for (const b of hero.bars) { expect(html).toContain(b.mod); }
      expect(hero.figures.map(f => f.label)).toEqual(['Hit points', 'Armour class', 'In hand']);
      for (const f of hero.figures) { expect(f.value.trim()).not.toBe(''); expect(html).toContain(f.value); }
      expect(html).not.toContain('\u00a0');
    }
  });
  it('sets a life that comes home out with the face it showed', () => {
    const { e, state } = LastPage.made('s2:drover'), member = e.starting().party[0]!;
    expect(CompanyPortraits.sat(member.likeness!).medium).toBe(state.hero!.likeness!.src);
  });
});
