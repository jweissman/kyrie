import { describe, expect, it } from 'bun:test';
import { ModuleParser, type Module } from 'kyr-lang';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import { KyrLint } from '../../src/cli/kyr-lint';
import { EffectStringLint } from '../../src/cli/effect-string-lint';

// Effect Kyr in World's act slots (OR-2231; the three Kyrs, "embed by production, never by string"): a hazard's
// `means { … }` and a kind's `using { … }` are read by Effect's own Program in place, as the module is read, and make
// what the string made; a sentence that is not Effect Kyr is refused where it is written in the module; and
// `bin/kyrie lint` refuses an effect written as a string in a .kyr, of which the corpus has none.
const read = (text: string): Module => ModuleParser.parseWithin(CanonVocabulary.context(), text);
const pos = new Set(['at', 'from', 'to', 'start', 'end', 'offset', 'line', 'col', 'column']);
const strip = (x: unknown): unknown => Array.isArray(x) ? x.map(strip) : x && typeof x === 'object'
  ? Object.fromEntries(Object.entries(x).filter(([k, v]) => !(pos.has(k) && typeof v === 'number'))
    .map(([k, v]) => [k, strip(v)])) : x;
const pit = (means: string) => `Module t "t" {
  Place yard "the yard" is room at 0, 0 outdoors.
  Hazard pit "the pit" means ${means}
  Kind bait_kind "bread and cheese" like ale worth 0 using ${means.replace(/\.$/, '')}.
  Goal false.
}`;
const sentence = 'Deal (1d4) physical damage to ally unless dexterity save against (11).';
describe('Effect Kyr in a hazard\'s means and an item\'s use', () => {
  it('makes what the string made', () => {
    const quoted = read(pit(`${JSON.stringify(sentence)}.`)), written = read(pit(`{ ${sentence} }`));
    expect(strip(written)).toEqual(strip(quoted));
    expect(written.entities.find(e => e.id === 'pit')!.effect).toBe(sentence);
  });
  it('refuses a sentence that is not Effect Kyr, where it is written in the module', () => {
    expect(() => read(pit('{ Deal physical damage. }').replace(/\n.*Kind.*\n/, '\n')))
      .toThrow(/^Line 3, col 3: Hazard pit: .*No declared verb matches Deal physical damage/);
    expect(() => read(pit(`{ ${sentence} }`).replace(/using \{[^}]*\}/, 'using { Deal physical damage. }')))
      .toThrow(/^Line 4, col 3: Kind bait_kind .* which the effect language does not read/);
  });
  it('is refused by the lint as a string in a .kyr, and the corpus writes none', () => {
    const lines = (t: string) => EffectStringLint.quoted.some(re => re.test(t));
    expect(lines(`  Hazard pit "the pit" means "${sentence}".`)).toBe(true);
    expect(lines(`  Kind k "k" like ale using "${sentence}".`)).toBe(true);
    expect(lines(`  Hazard pit "the pit" means { ${sentence} }`)).toBe(false);
    expect(EffectStringLint.run(KyrLint.files(), KyrLint.root)).toEqual([]);
  });
});
