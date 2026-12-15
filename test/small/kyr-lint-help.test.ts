import { describe, expect, it } from 'bun:test';
import { KyrLint } from '../../src/cli/kyr-lint';

// `kyrie lint --help` says how lint is asked and runs nothing (OR-8708: it had begun the whole repository's lint, over
// two minutes, for an author who only asked how to lint one file).
describe('kyrie lint --help', () => {
  it('prints its usage and lints nothing', async () => {
    const said: string[] = [], log = console.log;
    console.log = (...a: unknown[]) => { said.push(a.join(' ')); };
    const began = performance.now();
    try { expect(await KyrLint.main(['--help'])).toBe(0); } finally { console.log = log; }
    expect(said.join('\n')).toContain('kyrie lint [<file>...]');
    expect(performance.now() - began).toBeLessThan(1000);
  });
});
