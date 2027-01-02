import { expect, test } from 'bun:test';
import { Films } from './support/hall-films';

for (const charm of ['linger', 'widen'] as const) {
  test(`the third charm shows in its film where it is ${charm}, after every two others, on every spell in every place`, () => {
    expect(Films.same(Films.thirds.filter(([, offers]) => offers.charm === charm))).toEqual([]);
  });
}
