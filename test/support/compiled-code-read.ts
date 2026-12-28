import { CompiledCode } from '../../scripts/quality/compiled-code';

// The compiled code counted in a process of its own (test/small/compiled-code): how many functions are new once forty
// are called, how many more when they are called again, how much they say, and the mean size of one.
class CompiledCodeRead {
  // The bodies big enough that nothing folds them into their caller, each its own.
  static made(): ((x: number) => string)[] {
    return Array.from({ length: 40 }, (_, i) => new Function('x',
      `let n = ${i}; for (let i = 0; i < x; i++) { n = (n * 31 + i) % 9973; } return String(n) + "${'-'.repeat(i)}";`) as
      (x: number) => string);
  }
  static read(): { first: number; again: number; kept: number; mean: number } {
    const made = this.made(), said = (): string[] => made.map(f => f(50));
    CompiledCode.count();
    const before = CompiledCode.count(), kept = said(), after = CompiledCode.count();
    kept.push(...said());
    return { first: after - before, again: CompiledCode.count() - after, kept: kept.length, mean: CompiledCode.mean() };
  }
}
if (import.meta.main) { console.log(JSON.stringify(CompiledCodeRead.read())); }
