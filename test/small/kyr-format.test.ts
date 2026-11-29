import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { Glob } from 'bun';
import { Grammars, KyrCommand, KyrFormat, ModuleParser } from 'kyr-lang';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';

// Kyr's formatter (`bin/kyrie kyr fmt`; OR-2221, the product's tools): a module written in its one layout, its words
// untouched, so that it reads as the same module and is its own format. Over the whole corpus it is proved by
// scripts/kyr-format.ts (each module parsed both ways among its folder's kinds, positions set aside); here, over the
// package's examples, texts made to be untidy, and the five smallest modules of the corpus not yet in the layout.
const pos = /"(?:line|column|col|offset|start|end|from|to|at)":\d+,?/g;
const made = (text: string, within = false) => {
  try {
    return JSON.stringify(within ? ModuleParser.parseWithin(CanonVocabulary.context(), text) : ModuleParser.parse(text))
      .replace(pos, '');
  } catch { return 'refused'; }
};
const same = (a: string, b: string, within = false) => made(a, within) === made(b, within);
describe("Kyr's formatter", () => {
  it('sets each line in by its braces, a declaration carried on one step further, and nothing else', () => {
    const text = ['Module m "m" {', '      Place a "A" is room.   ', '', '', '',
      'Place b "B" is room.', '  Passage w "the way" is path between a', '        and b.',
      '    Promise p "to come" to a', '  kept when true "Kept." { }', '      broken when false "Broken." { }.',
      '  Rule r when true {', 'Assert done(a).', '      }', '', '}', '', ''].join('\n');
    expect(KyrFormat.text(text)).toBe(['Module m "m" {', '  Place a "A" is room.', '', '  Place b "B" is room.',
      '  Passage w "the way" is path between a', '    and b.', '  Promise p "to come" to a',
      '    kept when true "Kept." { }', '    broken when false "Broken." { }.', '  Rule r when true {',
      '    Assert done(a).', '  }', '}', ''].join('\n'));
  });
  it('counts no brace in a string or a comment', () => {
    const text = 'Module m "m" {\n  Place a "A {room}" is room. // {\n      Place b "B" is room.\n}\n';
    expect(KyrFormat.text(text)).toBe('Module m "m" {\n  Place a "A {room}" is room. // {\n  Place b "B" is room.\n}\n');
  });
  it('writes each of the package\'s examples as the same module, and is its own format', () => {
    for (const f of ['door', 'lamps', 'cell']) {
      const text = readFileSync(`packages/kyr-lang/src/examples/${f}.kyr`, 'utf8'), made = KyrFormat.text(text);
      expect([f, same(text, made), KyrFormat.text(made) === made]).toEqual([f, true, true]);
    }
  });
  it('formats only what Kyr reads, by the command line', () => {
    const read = (t: string) => () => t;
    expect(KyrCommand.main(['fmt', 'a.kyr'], read('Module m "m" {\n    Goal false.\n}\n')))
      .toEqual({ lines: ['Module m "m" {', '  Goal false.', '}'], status: 0 });
    expect(KyrCommand.main(['fmt', 'a.kyr'], read('Module m "m" {\n  Goal.\n}\n')).status).toBe(1);
  });
  it('writes the corpus\'s smallest modules not yet in its layout as the same modules, and is its own format', () => {
    const untidy = [...new Glob('data/**/*.kyr').scanSync('.')].sort().flatMap(f => {
      const text = readFileSync(f, 'utf8'), formatted = KyrFormat.text(text);
      return formatted !== text && Grammars.quick.match(text).succeeded() ? [{ f, text, formatted }] : [];
    }).sort((a, b) => a.text.length - b.text.length).slice(0, 5);
    expect([untidy.length, untidy.filter(u => made(u.text, true) === 'refused').map(u => u.f)]).toEqual([5, []]);
    expect(untidy.filter(u => KyrFormat.text(u.formatted) !== u.formatted || !same(u.text, u.formatted, true))
      .map(u => u.f)).toEqual([]);
  });
});
