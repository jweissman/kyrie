import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { GrammarPage, Grammars, KyrCommand, type GrammarSources } from 'kyr-lang';

// The language's reference (doc/authoring/kyr-grammar.md; OR-2221, Kyr 0.1's manual): written from the grammars
// (packages/kyr-lang/src/*.ohm) and their examples (src/examples/forms.kyr) by `bin/kyrie kyr grammar --write`, never
// by hand. It is what they write now; every form of declaration World Kyr reads has its example, and each example is
// read by Kyr as written as the form it stands for.
const dir = 'packages/kyr-lang/src', read = (file: string) => readFileSync(file, 'utf8');
const sources = () => Object.fromEntries(Object.entries(GrammarPage.files)
  .map(([k, f]) => [k, read(`${dir}/${f}`)])) as GrammarSources;
describe('the grammar of Kyr, its reference', () => {
  it('is what the grammars and their examples write now', () => {
    const { lines, status } = KyrCommand.main(['grammar', dir], read);
    expect(status).toBe(0);
    expect(`${lines.join('\n')}\n`).toBe(read(GrammarPage.page));
  });
  it('has an example of every form, each read as its form, the examples a module Kyr reads', () => {
    const s = sources(), forms = /^ {2}Declaration = (.*)$/m.exec(s.Kyr)![1]!.split('|').map(f => f.trim());
    expect(Grammars.kyr.match(s.forms).succeeded()).toBe(true);
    const examples = GrammarPage.examples(s.forms, forms);
    expect(forms.filter(f => !examples.some(e => e.form === f))).toEqual([]);
    expect(examples.filter(e => !Grammars.kyr.match(e.text, e.form).succeeded())).toEqual([]);
  });
  it('refuses examples that leave a form out, or a declaration Kyr does not read', () => {
    const s = sources();
    expect(() => GrammarPage.write({ ...s, forms: s.forms.replace(/^ {2}Budget 10\.$/m, '') })).toThrow(/no example of Budget/);
    expect(() => GrammarPage.write({ ...s, forms: s.forms.replace(/^ {2}Budget 10\.$/m, '  Budget ten.') }))
      .toThrow(/Budget ten/);
  });
});
