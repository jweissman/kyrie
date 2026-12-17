import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { StepPage } from '../../src/session/step-page';

// A step's page is its own step's, whenever it is read (OR-9510). A journey that keeps its pages builds each as the
// step is taken, so one read after later steps still tells that step; one that reads its pages only as they are told
// builds a page when it is read, and never from a world a later step has moved: read then, it says it was not kept.
// Into the chapel and out again: the first step's page tells the chapel (the company came there); built after the
// second, from the yard again, it would not.
const yard = `
  Place yard "the churchyard" is room at 0, 0 outdoors.
  Place chapel "the chapel" is room at 1, 0.
  Passage porch "the porch door" is door between yard and chapel.
  Company party "You" of 1 at yard.
  Observe c at chapel when true "Candles gutter before a painted saint.".
  Goal false.`;
const start = (pages: 'kept' | 'read') => Tiny.start(yard, { pages: true, horizon: [] }).then(t => {
  t.journey.pagesAre(pages); return t;
});

describe('a step\'s page, owed until it is read', () => {
  it('is its own step\'s when read after the next, kept as it was taken', async () => {
    const t = await start('kept');
    await t.play('>chapel', '>yard');
    expect(t.journey.taken[0]!.page).toContain('Candles gutter');
    const read = await start('read');
    await read.play('>chapel');
    // Read before the next step: the same page as the step kept.
    expect(read.journey.taken[0]!.page).toBe(t.journey.taken[0]!.page);
  });
  it('is never built of a later step\'s world: read after it, it says it was not kept', async () => {
    const t = await start('read');
    await t.play('>chapel', '>yard');
    expect(() => t.journey.taken[0]!.page).toThrow(/was not kept/);
    // The last step's is still its own, read before anything moves the world.
    expect(t.journey.taken[1]!.page).not.toContain('Candles gutter');
  });
  it('is kept by a checkpoint as it stood: built where it was read, unkept where it was not', async () => {
    const t = await start('read');
    await t.play('>chapel');
    const page = t.journey.taken[0]!.page;
    await t.play('>yard');
    const again = StepPage.restored(structuredClone(StepPage.stored(t.journey.taken)));
    expect(again[0]!.page).toBe(page);
    expect(() => again[1]!.page).toThrow(/was not kept/);
  });
});
