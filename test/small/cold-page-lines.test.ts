import { describe, expect, it } from 'bun:test';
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
  it('reads the Spectrum when the address asks for it by either name, and the painted page otherwise', () => {
    expect(SpectrumRunner.asked('?client=spec')).toBe(true);
    expect(SpectrumRunner.asked('?render=spectrum&world=s0')).toBe(true);
    expect(SpectrumRunner.asked('?client=mono')).toBe(false);
    expect(SpectrumRunner.asked('?client=spec&render=painted')).toBe(false);
    expect(SpectrumRunner.asked('')).toBe(false);
  });
});
