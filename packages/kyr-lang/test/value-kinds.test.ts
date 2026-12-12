import { describe, expect, it } from 'bun:test';
import { ModuleParser, ModuleSource, VocabularyContext, type Declared, type Vocabulary } from 'kyr-lang';

// A module's own kind made as a value by a generator (OR-8067: a country's own `Kind …` lines, 52 on s0, the last
// family a country wrote as text) is declared with the text's own kinds, before anything else the module declares,
// and in the order their lines were: so an item of it may stand before it in the file, and the module's catalog,
// entities and facts are those its Kyr makes, in the same order (ModuleMade.own, DeclaredValues.kinds).
const head = 'Module k "K" {';
const kinds = ['  Kind bell "a bell" is treasure worth 3 weighing 1 described "A small bell.".',
  '  Kind ladle "a ladle" is treasure worth 5 weighing 1 described "A silver ladle.".',
  '  Kind seal "a seal" is treasure worth 7 weighing 0 described "A lead seal.".'];
const rest = ['  Kind place. Entity yard: place "the yard".', '  Item the_ladle "a ladle" is ladle at yard.', '  Goal false.'];
const ladle: Declared = { field: { field: 'localkind', value: { id: 'ladle', name: 'a ladle',
  base: { category: 'treasure' }, worth: 5, mass: 1, description: 'A silver ladle.' } }, kyr: kinds[1]!,
provenance: { generator: 'test', construct: 'Kind' } };
class Parsed {
  // A vocabulary that knows the kinds a module installs, each by its name, worth and mass: this class itself.
  static readonly id = 'test';
  private static readonly installed = new Map<string, { name: string }>();
  private static known(): VocabularyContext {
    Parsed.installed.clear();
    return new VocabularyContext(Parsed as unknown as Vocabulary);
  }
  static fork() { return Parsed; }
  static fingerprint() { return ''; }
  static species() { return undefined; }
  static signature() { return undefined; }
  static ability() { return undefined; }
  static item(_m: string, spec: { name: string; worth?: number; mass?: number }) {
    return { name: spec.name, worth: spec.worth, mass: spec.mass };
  }
  static install(c: { items?: Record<string, { name: string }> }) {
    for (const [id, k] of Object.entries(c.items ?? {})) { Parsed.installed.set(id, k); }
  }
  static kind(id: string) { return Parsed.installed.get(id); }
  static text() {
    return ModuleParser.parseWithin(Parsed.known(), [head, rest[1]!, ...kinds, rest[0]!, rest[2]!, '}'].join('\n'));
  }
  // The middle kind as a value, where its line was.
  static values() {
    const { text, source } = ModuleSource.parted('k', [rest[1]!, kinds[0]!, ModuleSource.value(ladle), kinds[2]!,
      rest[0]!, rest[2]!], head.length + 1);
    return ModuleParser.parseWithin(Parsed.known(), [head, ...text, '}'].join('\n'), source.declared);
  }
}
describe('a module\'s own kind made as a value', () => {
  it('is declared with the text\'s kinds, first and in their order, as its Kyr is', () => {
    const [a, b] = [Parsed.text(), Parsed.values()];
    expect(Object.keys(b.catalog?.items ?? {})).toEqual(['bell', 'ladle', 'seal']);
    expect(JSON.stringify(b.catalog)).toBe(JSON.stringify(a.catalog));
    expect(b.entities).toEqual(a.entities);
    expect(b.initial).toEqual(a.initial);
  });
  it('is no line of the text', () => {
    const { text } = ModuleSource.parted('k', [ModuleSource.value(ladle)], 0);
    expect(text.join('').trim()).toBe('');
  });
});
