import { expect, test } from 'bun:test';
import type { SlotName } from '../src/rules/charms';
import { HallLessons } from '../src/survival/hall-lessons';
import { Films } from './support/hall-films';

const places: readonly SlotName[] = ['primary', 'area'];
for (const charm of Object.keys(HallLessons.charms)) {
  test(`the films of a level differ for ${charm}, alone and on every spell, often, and by a timer`, () => {
    expect(Films.same(Films.charms.filter(([, offers]) => offers.charm === charm
      && places.includes(offers.slots![0]!.slot)))).toEqual([]);
  });
}
