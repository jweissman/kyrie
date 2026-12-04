import { describe, expect, it, spyOn } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { AimMeans } from '../../src/presentation/aim-means';
import { Shut } from '../../src/presentation/shut';
import { KnownWays } from '../../src/presentation/known-ways';
import { Tiny } from '../support/tiny';

// The acts that open an aim's shut place are looked for only where something bars a way now and wants what someone
// the company has met knows where to find (OR-4881): where nothing does, no place is shut so, and the known ways are
// not searched from where a leg comes to find it (two searches at every leg where something was said). A yard, the
// Close beyond its gate and the gaol past the Close, the aim's place; the gaol door shut by its hours, which is no
// thing on the way that a key or a bar would change.
const close = `
  Place field "Field" is wilderness.
  Place yard "the yard" is room within field at 0, 0. Place close "the Close" is room within field at 1, 0.
  Place gaol "the gaol" is room within field at 2, 0.
  Passage gate "the Close gate" is door between yard and close.
  Passage gaol_door "the gaol door" is door between close and gaol opening when false "Visitors between ten and four.".
  Company party "You" of 1 at yard.`;

describe('an aim\'s shut place, opened', () => {
  it('is not looked for along the ways where nothing barring one wants what can be told', async () => {
    const t = await Tiny.start(close, { horizon: [] }), c = t.campaign;
    const def = { id: 't__visit', when: { kind: 'boolean' as const, value: false }, text: 'Visit {t__gaol}.',
      toward: ['t__gaol'] };
    const searched = spyOn(KnownWays, 'tree');
    try {
      expect(Shut.told(c)).toBe(false);
      expect([...AimMeans.opening(c, 't__yard', def, new Set(['t__gaol']))]).toEqual([]);
      expect(searched).not.toHaveBeenCalled();
      expect(AimMeans.shutFrom(c, 't__yard', 't__gaol')).toBeUndefined();
      expect(c.world.test(ModuleWriter.call('at', 'party', 't__yard'))).toBe(true);
      // Where something did bar a way, the ways would be searched to find whether it bars this one.
      const told = spyOn(Shut, 'told').mockReturnValue(true), barring = spyOn(Shut, 'barring').mockReturnValue(true);
      try {
        expect(AimMeans.shutFrom(c, 't__yard', 't__gaol')).toBeUndefined();
        expect(searched).toHaveBeenCalled();
      } finally { told.mockRestore(); barring.mockRestore(); }
    } finally { searched.mockRestore(); }
  });
});
