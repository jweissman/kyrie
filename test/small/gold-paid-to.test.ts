import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { Glob } from 'bun';

// Gold paid to someone is one act, "pay Widow Arkle 6 gold" (scene.mercy's payTo, OR-6504): taken from whoever pays
// and given to them by the phrase, so that the gold's way to where it goes is the form's, never an author's second
// line (the trust contract: the gold stays continuous to its destination). Nineteen scripts had paid with "(pay N
// gold)" and given the gold by hand beside it, "(Increase quantity(arkle, gold) by N.)"; none may again.
describe('gold paid in a scene script', () => {
  it('goes to whoever it is paid to by the phrase, never by a hand-written line beside it', () => {
    const beside = /\(pay \d+ gold\) \(Increase quantity\([a-z_]+, gold\) by \d+\.\)/;
    const found = [...new Glob('data/**/*.scene').scanSync('.')].sort()
      .filter(f => beside.test(readFileSync(f, 'utf8')));
    expect(found).toEqual([]);
  });
});
