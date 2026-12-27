import { expect, it } from 'bun:test';
import { CompiledCode } from '../../scripts/quality/compiled-code';

// What the quality gate takes from the heap a walk keeps (OR-12538): a function newly called is counted as code, one
// called before is not counted again, and what the world keeps (here a list) is none of it.
it('the code compiled as it is first reached is counted apart from what a walk keeps', () => {
  // The bodies big enough that nothing folds them into their caller, each its own.
  const made = Array.from({ length: 40 }, (_, i) => new Function('x',
    `let n = ${i}; for (let i = 0; i < x; i++) { n = (n * 31 + i) % 9973; } return String(n) + "${'-'.repeat(i)}";`) as
    (x: number) => string);
  const said = (): string[] => made.map(f => f(50));
  CompiledCode.count();
  const before = CompiledCode.count(), kept = said(), after = CompiledCode.count();
  expect(after - before).toBeGreaterThanOrEqual(40);
  kept.push(...said());
  expect(CompiledCode.count() - after).toBeLessThan(10);
  expect(kept.length).toBe(80);
  // In a process of its own: the snapshot it takes would make every spec after this one far slower (OR-12851).
  const mean = Number(Bun.spawnSync([process.execPath, '--eval', 'const { CompiledCode } = await import('
    + '"./scripts/quality/compiled-code"); console.log(CompiledCode.mean());'], { cwd: `${import.meta.dir}/../..` })
    .stdout.toString());
  expect([mean > 200, mean < 100_000]).toEqual([true, true]);
});
