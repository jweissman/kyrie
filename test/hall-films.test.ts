import { describe, expect, test } from 'bun:test';
import { HallChoices } from '../src/survival/hall-choices';
import { HallFraming } from '../src/survival/hall-framing';
import { Films } from './support/hall-films';

describe('the films of what a level offers', () => {
  test('are looked at from no further than they need, with whoever plays and what comes of it in the picture', () => {
    const framing = new HallFraming(20, 5 / 8);
    framing.sees([{ tick: 1, kind: 'falls', who: 'a', at: [9, 4] },
      { tick: 1, kind: 'falls', who: 'b', at: [19, 4] }], [3, 4]);
    const { across, off: [x] } = framing.view;
    expect(across).toBeCloseTo(8.2);
    expect(x - across / 2).toBeLessThan(-1);
    expect(x + across / 2).toBeGreaterThan(7);
  });
  for (const part of [0, 1, 2]) {
    test(`have whoever plays and somebody else in the picture from the first of it, ${part + 1} of 3`, () => {
      expect(Films.empty((_, n) => n % 3 === part)).toEqual([]);
    });
  }
  test('differ for every spell, in every place it can go to', () => { expect(Films.same(Films.spells)).toEqual([]); });
  test('are shown on a page that can be laid, whatever is offered', () => {
    const { spells, arts, charms, signature, masteries } = Films;
    for (const [, offers] of [...spells, ...arts, ...charms, ...signature, ...masteries]) {
      expect(HallChoices.told(offers).flatMap(c => [c.name, c.says]).every(Boolean)).toBe(true);
    }
  });
  test('differ for every art, and for each learned again', () => { expect(Films.same(Films.arts)).toEqual([]); });
  test('differ for every way of the signature, and for every mastery', () => {
    expect(Films.same([...Films.signature, ...Films.masteries])).toEqual([]);
  });
});
