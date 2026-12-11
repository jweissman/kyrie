import { describe, expect, it } from 'bun:test';
import { ModuleParser } from 'kyr-lang';
import { KyrPrice } from '../../scripts/kyr-price';
import { Ratchets } from '../../scripts/ratchet-ledger';

// An act's price, said once (OR-8483): `Action … for <n> gold` is the act that asks, after its own Requires, that the
// company can pay, and pays first of all on success: to the one it is with (`with`, OR-6503), or spent. The codemod
// (scripts/kyr-price.ts) says so where an act wrote both, each file proved to make what it made; the hand-written
// price guards counted, and the count may only fall.
const module = (act: string) => `Module t "T" {
  Place yard "the yard" is room at 0, 0 outdoors.
  Entity tess: person "Tess".
${act}
  Goal false.
}`;
const action = (text: string) => ModuleParser.parse(module(text)).actions.find(a => a.id.endsWith('ask'))!;
const sorted = (v: unknown): unknown => Array.isArray(v) ? v.map(sorted) : v && typeof v === 'object'
  ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, x]) => [k, sorted(x)])) : v;
describe('an act\'s price', () => {
  const paid = `  Action ask "Pay Tess" at yard {
    Requires at(tess, yard) and true and quantity(actor, gold) >= 12.
    Speaker tess.
    On success { Decrease quantity(actor, gold) by 12. Increase quantity(tess, gold) by 12. Assert paid(actor). }
  }`;
  it('is paid to the one the act is with', () => {
    const said = action('  Action ask "Pay Tess" at yard with tess for 12 gold {\n    Requires true.\n'
      + '    On success { Assert paid(actor). }\n  }');
    expect(sorted(said)).toEqual(sorted(action(paid)));
  });
  it('is spent where the act is with no one, its guard all it asks where it asks nothing else', () => {
    const spent = '  Action ask "Pay" at yard {\n    Requires quantity(actor, gold) >= 4.\n'
      + '    On success { Decrease quantity(actor, gold) by 4. }\n  }';
    expect(sorted(action('  Action ask "Pay" at yard for 4 gold {\n  }'))).toEqual(sorted(action(spent)));
  });
  it('is what the codemod writes where an act wrote it, and makes what it made', () => {
    const source = module(paid.replace(' {', ' with tess {').replace('at(tess, yard) and ', '')
      .replace('    Speaker tess.\n', '')), { text, acts } = KyrPrice.converted(source);
    expect(acts).toEqual(['ask']);
    expect(KyrPrice.made(text)).toBe(KyrPrice.made(source));
    expect(text).toContain('at yard with tess for 12 gold {');
    // Handed to someone the act is not with, the gold's way is not the form's: left as it was.
    expect(KyrPrice.converted(module(paid)).acts).toEqual([]);
  });
  it('holds the hand-written price guards to fall', () => {
    expect(KyrPrice.count()).toBeLessThanOrEqual(Ratchets.group('prices').handwritten!);
  });
});
