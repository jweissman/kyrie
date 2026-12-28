import { expect, it } from 'bun:test';

// What the quality gate takes from the heap a walk keeps (OR-12538): a function newly called is counted as code, one
// called before is not counted again, and what the world keeps (here a list) is none of it. Read in a process of its
// own: beside five hundred specs the engine lets old code go between two counts, and the forty new functions had read
// as 1,064 fewer (main's push of 28 December); and the snapshot it takes would make every spec after it far slower
// (OR-12851).
it('the code compiled as it is first reached is counted apart from what a walk keeps', () => {
  const said = Bun.spawnSync([process.execPath, 'test/support/compiled-code-read.ts'],
    { cwd: `${import.meta.dir}/../..` }).stdout.toString();
  const { first, again, kept, mean } = JSON.parse(said) as { first: number; again: number; kept: number; mean: number };
  expect(first).toBeGreaterThanOrEqual(40);
  expect(again).toBeLessThan(10);
  expect(kept).toBe(80);
  expect([mean > 200, mean < 100_000]).toEqual([true, true]);
});
