import { describe, expect, it } from 'bun:test';
import { FightPace } from '../../src/presentation/fight-pace';
import { PageRunner } from '../../scripts/cold-play/page-runner';
import { SpectrumRunner } from '../../scripts/cold-play/spectrum-runner';

// What the blind player reads of a page (OR-2967): its lines as drawn, a line repeated at once said once, never every
// repeat on the page. Cold round D1 (the Spectrum, 29 November) had read three zombies with the third's gauge missing:
// the runner had kept each distinct line once, so the third foe's bar, the same as the first's, was dropped.
describe('the page runner', () => {
  it('keeps a line said again further down, and says a line repeated at once once', () => {
    const fight = ['The first zombie', '6/6', '████████', 'The second zombie', '7/7', '████████', '', 'The third zombie',
      '6/6', '████████', 'Go on', 'Go on'].join('\n');
    expect(PageRunner.lines(fight)).toEqual(['The first zombie', '6/6', '████████', 'The second zombie', '7/7',
      '████████', 'The third zombie', '6/6', '████████', 'Go on']);
  });
  it('withholds a led find’s look only while the page draws its act (OR-1850)', () => {
    const look = { id: 'stone#look', label: 'Look at the stone' }, act = { id: 'listen', label: 'Listen' };
    const asked = [{ ...look, drawnAs: act.id }], other = { id: 'bell#look', label: look.label };
    expect(PageRunner.rest([look, other], [act], asked)).toEqual([other]);
    expect(PageRunner.rest([look, other], [], asked)).toEqual([look, other]);
  });
  // What it offers is the page's own rows and ways, no fewer and no more (OR-14107, OR-14104).
  it('says the mark in the corner is the way out of a talk', () => {
    const away = { id: 'page:away', label: 'Leave Simkin (the × in the corner, or Escape)' };
    const offer = PageRunner.offer({ choices: [] }, { rows: [{ id: 'topic:ask', label: 'Ask' }], away, threshold: false });
    expect(offer.rest).toEqual([away]);
  });
  it('offers the ending\'s own rows over a life that is ended, and no door of the room it ended in', () => {
    const ended = [{ id: 'again', label: 'Begin again in this country' }, { id: 'new', label: 'Back to the title' }];
    const door = { id: 'exit:crypt', label: 'To the crypt', disabled: 'Not possible from here right now.' };
    expect(PageRunner.offer({ choices: [door] }, { rows: [], threshold: false, ended }))
      .toEqual({ primary: ended, rest: [] });
  });
  it('presses the corner only for the mark drawn there, and for none where it is only looked at', () => {
    const away = { id: 'place:back', label: 'Back (the × in the corner, or Escape)' };
    expect([PageRunner.leaves('place:back', away), PageRunner.leaves('place:back', undefined)]).toEqual([true, false]);
    expect([PageRunner.leaves(undefined, away), PageRunner.leaves(undefined, undefined)]).toEqual([false, false]);
  });
  it('waits out a fight shown at its own pace, whose one row is to pause it (OR-14178)', () => {
    const [pause, flee] = [FightPace.hold, 'ability:flee'].map(id => ({ id, label: id }));
    expect([[pause!], [pause!, flee!], [flee!], []].map(rows => PageRunner.showing(rows)))
      .toEqual([true, false, false, false]);
  });
  it('lists no choice of a place that none of its pages holds', () => {
    const [bell, wand, road, cook, stone] = ['bell#look', 'wand#look', 'travel:mill', 'cook#talk', 'stone#look']
      .map(id => ({ id, label: id }));
    const s = { choices: [bell!, wand!, road!, cook!, stone!], asked: [bell!], elsewhere: [stone!] };
    const ids = PageRunner.offer(s, { rows: [bell!], threshold: false }).rest.map(r => r.id);
    expect(ids).toEqual(['stone#look', 'travel:mill', 'cook#talk']);
  });
  it('offers at a fight’s threshold the rows drawn there and nothing behind them', () => {
    const rows = [{ id: 'hand:engage', label: 'Engage' }, { id: 'ability:flee', label: 'Flee' }];
    const choices = [{ id: 'ability:flee', label: 'Flee' }, { id: 'ability:second_wind', label: 'Second Wind' }];
    expect(PageRunner.offer({ choices }, { rows, threshold: true })).toEqual({ primary: rows, rest: [] });
    expect(PageRunner.offer({ choices }, { rows, threshold: false }).rest.map(r => r.id)).toEqual(['ability:second_wind']);
  });
  // A judge had failed the game for the runner's old number beside the page's own "near death" (OR-14269).
  it('says of the company in a fight what the fight has of them, and what the world has once it is over', () => {
    const party = [{ name: 'Thurstan', hp: 6 }], fought = { ours: true, actorName: 'Thurstan', foes: [] };
    const fight = (outcome: string | null, allies = [{ name: 'Thurstan', hp: 1 }]) => ({ party, combat: { ...fought, outcome, allies } });
    expect([PageRunner.you({ party }), PageRunner.you(fight(null)), PageRunner.you(fight('won'))].map(y => y.you))
      .toEqual(['Thurstan 6 HP', 'Thurstan 1 HP', 'Thurstan 6 HP']);
    expect(PageRunner.you({ party, combat: { ...fought, outcome: null } })).toEqual({});
  });
  it('reads the Spectrum when the address asks for it by either name, and the painted page otherwise', () => {
    expect(SpectrumRunner.asked('?client=spec')).toBe(true);
    expect(SpectrumRunner.asked('?render=spectrum&world=s0')).toBe(true);
    expect(SpectrumRunner.asked('?client=mono')).toBe(false);
    expect(SpectrumRunner.asked('?client=spec&render=painted')).toBe(false);
    expect(SpectrumRunner.asked('')).toBe(false);
  });
});
