import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Tiny } from '../support/tiny';
import { SceneSurface } from '../../web/reader/stage/scene-surface';
import { SkySense } from '../../web/reader/stage/sky-sense';
import { SkyOpen } from '../../web/reader/stage/sky-open';

// The page draws the sky instrument the engine opens (OR-9700): lying back to watch the sky opens it for the next frame
// (Instrument.open, Fun Friday, 24 December), and the terminal said it whatever its mode while the page drew nothing.
// Now the page draws it where the engine's frame says it is open, and nowhere else: Imbar's sky as the scene's surface
// in place of the painting, the moon by the engine's age of it (Instrument.phase), and its reading over what is told,
// the sign's emblem only for one who reads the stars; put away by the next act. A field on the fifth of Haysel at dusk.
const field = `
  Place field "the stubble field" is room outdoors.
  Company party "You" of 1 at field.`;
const at = (calling: string) => Tiny.start(field, { horizon: ['probing'],
  party: [{ name: 'Wat', raceId: 'human', classId: calling }], calendar: { year: 1312, month: 6, day: 5 } });
const drawn = (t: Tiny) => ({
  surface: renderToStaticMarkup(createElement(SceneSurface.View,
    { screen: t.screen, instruments: t.leaf.instruments })),
  sense: [true, false].map(open => renderToStaticMarkup(
    createElement(SkySense.View, { instruments: t.leaf.instruments, open }))).join('') });
const sky = (t: Tiny) => t.leaf.instruments?.find(i => i.id === 'sky');

describe('the sky instrument, opened', () => {
  it('is drawn where the engine opens it, by its own reading, and put away by the next act', async () => {
    const mage = await at('mage'), warrior = await at('warrior');
    for (const t of [mage, warrior]) {
      await t.play('Wait until dark');
      // Dark, and not yet watched: the painting, no sky drawn open.
      expect(sky(t)?.open).toBeUndefined();
      expect(drawn(t).surface).not.toContain('data-open');
      await t.play('Lie back and watch the sky');
      const open = sky(t)!, { surface, sense } = drawn(t);
      expect([open.open, typeof open.phase]).toEqual([true, 'number']);
      // The sky the surface, in place of the painting, the moon by the engine's age of it.
      expect(surface).toContain('class="sky-open"');
      expect(surface).toContain(`data-phase="${open.phase}"`);
      expect(surface).toContain(`d="${SkyOpen.lit(open.phase!)}"`);
      expect(surface).not.toContain('scene-view');
      // Its reading in the head, as the engine says it.
      expect(sense).toContain(`>${open.said}</span>`);
    }
    // The sign's emblem only for one who reads the stars.
    expect(drawn(mage).sense).toContain('sky-sense-emblem');
    expect(drawn(warrior).sense).not.toContain('sky-sense-emblem');
    // The next act puts it away.
    await mage.play('Wait a while');
    expect(sky(mage)?.open).toBeUndefined();
    expect(drawn(mage).surface).toContain('scene-view');
    expect(drawn(mage).surface).not.toContain('sky-open');
  });
  it("draws the moon's lit part by its age: none new, the right half at the first quarter, the whole full", () => {
    expect(SkyOpen.lit(0)).toBe('M0,-1A1,1 0 0 1 0,1A1.0000,1 0 0 0 0,-1Z');
    expect(SkyOpen.lit(.25)).toMatch(/^M0,-1A1,1 0 0 1 0,1A0\.0000,1 0 0 [01] 0,-1Z$/);
    expect(SkyOpen.lit(.5)).toBe('M0,-1A1,1 0 0 0 0,1A1.0000,1 0 0 0 0,-1Z');
    expect(SkyOpen.lit(.875)).toMatch(/A1,1 0 0 0 0,1A0\.7071,1 0 0 1 0,-1Z$/);
  });
});
