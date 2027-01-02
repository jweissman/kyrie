import { afterAll, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { HallBudget, type Spread } from '../../scripts/survival/hall-budget';
import { HallRats } from '../../web/arenas/hall/hall-rats';

// What a frame of the hall takes goes down and not up (DR-744, OR-14393): each part is held to the least it has taken.
const folder = await mkdtemp(join(tmpdir(), 'hall-budget-')), kept = join(folder, 'kept.json');
afterAll(() => rm(folder, { recursive: true, force: true }));
const spread = (middle: number, ninth: number): Spread =>
  ({ middle, '9 in 10': ninth, '99 in 100': ninth, worst: ninth });
const told = async (held: object, page: number, lowers = false): Promise<string | undefined> => {
  await Bun.write(kept, JSON.stringify(held));
  const budget = new HallBudget(kept);
  budget.takes(16, { script: spread(page, 11), card: 6, rules: spread(2, 5) });
  return budget.told(lowers);
};

test('a part that has been made dearer than it is held to is told by its name, and no other is', async () => {
  const dearer = await told({ 16: { 'page, middle': 6, 'page, 9 in 10': 11, card: 6 } }, 7.5);
  expect(dearer).toContain('page, middle at level 16');
  expect(dearer).not.toContain('card');
});
test('within what two measures of the same differ by, nothing is told', async () => {
  expect(await told({ 16: { 'page, middle': 7 } }, 7.5)).toBeUndefined();
});
test('what is held is lowered, and is never raised', async () => {
  await told({ 16: { 'page, middle': 7, card: 9 } }, 7.5, true);
  expect(await Bun.file(kept).json()).toMatchObject({ 16: { 'page, middle': 7, 'page, 9 in 10': 11, card: 6 } });
});
test('whoever stands still is at the very same place in every frame, so that what is so of it is kept', () => {
  const rats = new HallRats();
  rats.told(new Float32Array([1, 4, 5, 0, 0]));
  rats.on(50);
  const [rat] = rats.all.values(), at = HallRats.seen(rat!);
  rats.on(16);
  expect(HallRats.seen(rat!)).toBe(at);
});
