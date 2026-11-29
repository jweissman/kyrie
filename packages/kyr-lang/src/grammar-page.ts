// The language's reference, written from its grammars (the product's manual, "a language reference generated from the
// grammar": doc/design/direction-2026-11-28-kyr-product.md): each form of declaration World Kyr reads, in the
// order and with the words its examples give it (examples/forms.kyr), its rules as the grammar writes them, the words
// it is written with, and its example; then the rules the forms share, and each other grammar's rules, base first.
// What it reads is given it (each grammar's text and the examples'), so the language touches no file system:
// `bin/kyrie kyr grammar --write` writes doc/authoring/kyr-grammar.md, and test/small/kyr-grammar holds it fresh.
import { GrammarForms, type FormExample, type GrammarRule, type GrammarText } from './grammar-forms';

export type GrammarSources = Record<'KyrCore' | 'KyrEffect' | 'Kyr' | 'Mercy' | 'forms', string>;
export class GrammarPage {
  static readonly page = 'doc/authoring/kyr-grammar.md';
  // The files it is written from, by the package's folder.
  static readonly files: Record<keyof GrammarSources, string> = { KyrCore: 'KyrCore.ohm', KyrEffect: 'KyrEffect.ohm',
    Kyr: 'Kyr.ohm', Mercy: 'Mercy.ohm', forms: 'examples/forms.kyr' };
  private static readonly width = 120;
  static readonly reading = [
    '## Reading the rules',
    '',
    'The rules are Ohm\'s ([ohmjs.org](https://ohmjs.org)), as the grammars write them:',
    '',
    '- `"Place"` is a word written as it is; a name is another rule;',
    '- `A?` may be left out, `A*` is written any number of times, `A+` at least once, and `A | B` is either;',
    '- `-- name` names one of a rule\'s choices;',
    '- `ListOf<A, ",">` is any number of `A`, with commas between, and `NonemptyListOf` at least one;',
    '- a rule named in lower case reads its characters with no space between them;',
    '  every other rule allows space and `//` comments between its parts.',
    ''];
  private static readonly start = /^ {2}(\w+)(?:<[^>]*>)?\s*(?:=|:=|\+=)/;
  // A grammar's text read as its rules, each with the comment above it and its lines as written.
  static read(text: string): GrammarText {
    const lines = text.split('\n'), head = lines.findIndex(l => /^\w+\s*(<:\s*\w+\s*)?\{/.test(l));
    const [, name, on] = /^(\w+)\s*(?:<:\s*(\w+)\s*)?\{/.exec(lines[head]!)!;
    const about = lines.slice(0, head).map(l => l.replace(/^\/\/ ?/, ''));
    const rules: GrammarRule[] = [];
    let comment: string[] = [];
    for (const line of lines.slice(head + 1)) {
      const rule = this.start.exec(line);
      if (rule) { rules.push({ name: rule[1]!, comment, lines: [line.slice(2)] }); comment = []; }
      else if (/^ {2}\/\//.test(line)) { comment.push(line.slice(2).replace(/^\/\/ ?/, '')); }
      else if (/^\s{3,}\S/.test(line) && rules.length) { rules.at(-1)!.lines.push(line.slice(2)); }
    }
    return { name: name!, ...on ? { on } : {}, about, rules };
  }
  static examples(text: string, forms: readonly string[]): FormExample[] { return GrammarForms.examples(text, forms); }
  static write(sources: GrammarSources): string {
    const kyr = this.read(sources.Kyr), forms = this.forms(kyr.rules);
    const kyrForms = new GrammarForms(kyr, GrammarForms.examples(sources.forms, forms));
    const grammars = [this.read(sources.KyrCore), this.read(sources.KyrEffect), kyr,
      this.read(sources.Mercy)];
    const rest = kyrForms.rest();
    return [
      '# The grammar of Kyr', '',
      ...this.prose(['Written by `bin/kyrie kyr grammar --write` from the grammars (`packages/kyr-lang/src/*.ohm`) and',
        'their examples (`packages/kyr-lang/src/examples/forms.kyr`); test/small/kyr-grammar fails while it is stale.',
        'Edit those, not this page. The tutorial is [kyr-tutorial.md](kyr-tutorial.md), and what an act, a rule and a',
        'query mean is [semantics.md](semantics.md).']),
      ...this.reading,
      '## The grammars', '', '| Grammar | Stands on | Rules |', '|---|---|---|',
      ...grammars.map(g => `| \`${g.name}\` | ${g.on ? `\`${g.on}\`` : '(none)'} | ${g.rules.length} |`), '',
      ...grammars.flatMap(g => this.prose(g.about, `**${g.name}.** `)),
      ...this.prose(['`KyrQuick` stands on `Kyr` and reads the same texts faster: it is how the parser reads, and not a',
        'language of its own.']),
      '## A module', '', ...this.block([kyrForms.byName.get('Module')!, kyrForms.byName.get('Declaration')!]), '',
      '## The declarations', '',
      ...kyrForms.order.flatMap(f => this.form(kyrForms, f)),
      '## Shared by the declarations', '',
      'Conditions, changes, values and the parts several forms are written with.', '',
      ...this.block(kyrForms.shared()), '',
      ...rest.length ? ['## The other rules of Kyr', '', ...this.block(rest), ''] : [],
      ...grammars.filter(g => g.name !== 'Kyr').flatMap(g => [`## ${g.name}`, '', ...this.block(g.rules), '']),
    ].join('\n').replace(/\n+$/, '\n');
  }
  // The forms of declaration, as the grammar's Declaration lists them.
  private static forms(rules: GrammarRule[]): string[] {
    const declaration = rules.find(r => r.name === 'Declaration')!;
    return declaration.lines.join(' ').replace(/^\w+\s*=\s*/, '').split('|').map(s => s.trim());
  }
  private static form(forms: GrammarForms, form: string): string[] {
    const rules = forms.owned(form), examples = forms.examples.filter(e => e.form === form);
    const words = this.words(rules), borrowed = forms.borrowed(form);
    return [`### ${GrammarForms.title(rules[0]!)}`, '', ...this.prose(examples.flatMap(e => e.about)),
      ...this.block(rules), '',
      ...this.prose([`Words: ${words.map(w => `\`${w}\``).join(', ')}.`]),
      ...borrowed.length ? this.prose([`Written also with ${borrowed.map(([r, f]) => `\`${r}\` (under ${f})`)
        .join(', ')}.`]) : [],
      '```kyr', ...examples.map(e => e.text), '```', ''];
  }
  // The words rules are written with: their quoted words that are words (not a stop or a brace).
  private static words(rules: GrammarRule[]): string[] {
    const all = rules.flatMap(r => [...r.lines.join('\n').replace(/\/\/.*$/gm, '').matchAll(/"((?:[^"\\]|\\.)*)"/g)]
      .map(m => m[1]!)).filter(w => /[A-Za-z]/.test(w));
    return [...new Set(all)];
  }
  // Words as a paragraph of lines no longer than the page's, after a lead; a line indented in a comment (an example
  // of what a grammar reads) as text set apart.
  private static prose(lines: string[], lead = ''): string[] {
    const out: string[] = [];
    let words: string[] = lead ? [lead.trim()] : [];
    for (let i = 0; i < lines.length; i++) {
      if (!/^\s/.test(lines[i]!)) { words.push(lines[i]!.trim()); continue; }
      out.push(...this.paragraph(words)); words = [];
      const set: string[] = [];
      for (; i < lines.length && /^\s/.test(lines[i]!); i++) { set.push(lines[i]!.trim()); }
      out.push('```text', ...set, '```', ''); i--;
    }
    return [...out, ...this.paragraph(words)];
  }
  private static paragraph(words: string[]): string[] {
    if (!words.length) { return []; }
    const out: string[] = [];
    for (const word of words.join(' ').split(/\s+/).filter(Boolean)) {
      const last = out.at(-1);
      if (last !== undefined && last.length + 1 + word.length <= this.width) { out[out.length - 1] = `${last} ${word}`; }
      else { out.push(word); }
    }
    return [...out, ''];
  }
  private static block(rules: GrammarRule[]): string[] {
    return ['```ohm', ...rules.flatMap(r => [...r.comment.map(c => `// ${c}`), ...r.lines]), '```'];
  }
}
