import { describe, expect, it } from 'bun:test';
import { ModuleParser } from 'kyr-lang';
import { KyrWith } from '../../scripts/kyr-with';
import { Ratchets } from '../../scripts/ratchet-ledger';

// An act done with someone (OR-6503): `Action … at <place> with <someone>` is the act that writes them there by hand
// and is spoken with them, said once; the parser lowers it to their presence after the company's and to its Speaker.
// The codemod (scripts/kyr-with.ts) says so where an act wrote both, each file proved to make what it made; the
// hand-written presences counted, and the count may only fall.
const module = (act: string) => `Module t "T" {
  Place yard "the yard" is room at 0, 0 outdoors.
  Entity tess: person "Tess".
  Entity owen: person "Owen".
${act}
  Goal false.
}`;
const action = (text: string) => ModuleParser.parse(module(text)).actions.find(a => a.id.endsWith('ask'))!;
const sorted = (v: unknown): unknown => Array.isArray(v) ? v.map(sorted) : v && typeof v === 'object'
  ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, x]) => [k, sorted(x)])) : v;
describe('an act done with someone', () => {
  const hand = `  Action ask "Ask Tess" at yard {
    Requires at(tess, yard) and true.
    Speaker tess.
    Result "ok".
  }`;
  it('is the act that writes them there and is spoken with them', () => {
    const said = action('  Action ask "Ask Tess" at yard with tess {\n    Requires true.\n    Result "ok".\n  }');
    expect(sorted(said)).toEqual(sorted(action(hand)));
    expect(said.speaker).toBe('tess');
    const alone = action('  Action ask "Ask Tess" at yard with tess {\n    Result "ok".\n  }');
    expect(sorted(alone)).toEqual(sorted(action(hand.replace(' and true', ''))));
  });
  it('is refused with no place, or spoken with someone else', () => {
    expect(() => ModuleParser.parse(module('  Action ask "Ask Tess" with tess {\n    Result "ok".\n  }'))).toThrow();
    expect(() => action('  Action ask "Ask" at yard with tess {\n    Speaker owen.\n    Result "ok".\n  }'))
      .toThrow('is with tess, and spoken with owen');
  });
  it('is what the codemod writes where an act wrote both, and makes what it made', () => {
    const text = module(hand), { text: after, acts } = KyrWith.converted(text);
    expect(acts).toEqual(['ask']);
    expect(after).toContain('Action ask "Ask Tess" at yard with tess {');
    expect(after).not.toContain('Speaker tess.');
    expect(KyrWith.made(after)).toBe(KyrWith.made(text));
    // One spoken with someone else, or writing someone else there, is left as it was.
    expect(KyrWith.converted(module(hand.replace('Speaker tess', 'Speaker owen'))).acts).toEqual([]);
  });
  it('holds the hand-written presences to fall', () => {
    expect(KyrWith.count()).toBeLessThanOrEqual(Ratchets.group('presences').handwritten!);
  });
});
