import { describe, expect, it } from 'bun:test';
import { Booted } from '../../scripts/booted';
import { ImportGraph } from '../../scripts/import-graph';

// The game is booted by the script that asks of it, and by no other (OR-13843). One that asked unbooted would throw at
// some ports and at others be given the plain answer of a world with nothing installed, and say nothing.
describe('a script that asks anything of the game', () => {
  it('imports the boot before all else', () => { expect(Booted.unbooted()).toEqual([]); });
  it('boots it before it brings in later what asks', () => { expect(Booted.later()).toEqual([]); });
  it('is not booted by the install before the files a boot reads are made', () => {
    expect(ImportGraph.deps('scripts/build-bundles.ts')).toContain(Booted.boot);
    expect(Booted.tooSoon()).toEqual([]);
  });
  it('is not the haystack, the layers, the typecheck, the lint nor the choice of specs, which start at once', () => {
    const everyday = ['haystack', 'features', 'layers', 'cycles', 'typecheck', 'check-fast', 'lint-changed', 'test-for',
      'test-ultrafast', 'small-lane'].map(name => `scripts/${name}.ts`);
    expect(everyday.filter(script => Booted.asks(script))).toEqual([]);
  });
});
