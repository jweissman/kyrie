import { Grammars } from './grammars';

// World Kyr's forms of declaration among its grammar's rules (GrammarPage, the language's reference): which rules each
// form is written with, and which of them are shown with it; and the examples of each.
export interface GrammarRule { name: string; comment: string[]; lines: string[] }
export interface GrammarText { name: string; on?: string; about: string[]; rules: GrammarRule[] }
export interface FormExample { form: string; about: string[]; text: string }
export class GrammarForms {
  // How many forms a rule may be written with and still be shown with the first of them.
  static readonly few = 3;
  readonly byName: Map<string, GrammarRule>;
  readonly forms: string[];
  // The forms in the examples' order: each with the rules it is written with, not going back through a declaration
  // (a During's).
  readonly order: string[];
  private readonly reach: Map<string, Set<string>>;
  constructor(readonly kyr: GrammarText, readonly examples: FormExample[]) {
    this.byName = new Map(kyr.rules.map(r => [r.name, r]));
    this.forms = this.byName.get('Declaration')!.lines.join(' ').replace(/^\w+\s*=\s*/, '').split('|').map(s => s.trim());
    this.order = [...new Set(examples.map(e => e.form))];
    const missing = this.forms.filter(f => !this.order.includes(f));
    if (missing.length) { throw new Error(`examples/forms.kyr has no example of ${missing.join(', ')}`); }
    this.reach = new Map(this.forms.map(f => [f, this.reaching(f)]));
  }
  // Read from the examples' module: each declaration with the comment above it, and the form Kyr as written reads it
  // as.
  static examples(text: string, forms: readonly string[]): FormExample[] {
    const out: FormExample[] = [], body = text.slice(text.indexOf('{') + 1, text.lastIndexOf('}')).split('\n');
    let about: string[] = [], at: string[] = [], depth = 0;
    for (const line of [...body, '']) {
      const starts = depth === 0 && /^ {2}[A-Z]/.test(line);
      if (depth === 0 && at.length && (starts || !line.trim())) {
        out.push(this.example(at, about, forms)); about = []; at = [];
      }
      if (depth === 0 && !at.length && /^\s*\/\//.test(line)) { about.push(line.trim().replace(/^\/\/ ?/, '')); }
      else if (starts || (depth > 0 || at.length) && line.trim()) { at.push(line); depth += this.depth(line); }
    }
    return out;
  }
  private static example(at: string[], about: string[], forms: readonly string[]): FormExample {
    const text = at.map(l => l.slice(2)).join('\n'), form = forms.find(f => Grammars.kyr.match(text, f).succeeded());
    if (!form) { throw new Error(`${text.split('\n')[0]}: Kyr reads it as no form of declaration`); }
    return { form, about, text };
  }
  // How far a line opens braces, outside its strings and its comment.
  private static depth(line: string): number {
    let d = 0, quoted = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (quoted && c === '\\') { i++; continue; }
      if (c === '"') { quoted = !quoted; }
      else if (!quoted && c === '/' && line[i + 1] === '/') { break; }
      else if (!quoted && c === '{') { d++; }
      else if (!quoted && c === '}') { d--; }
    }
    return d;
  }
  // The names of the grammar's own rules a rule's lines name.
  named(name: string): string[] {
    const rule = this.byName.get(name)!;
    const text = rule.lines.join('\n').replace(/"(?:[^"\\]|\\.)*"/g, '').replace(/--\s*\w+/g, '')
      .replace(/\/\/.*$/gm, '');
    return [...new Set(text.match(/\b[A-Za-z_]\w*\b/g) ?? [])].filter(n => this.byName.has(n) && n !== name);
  }
  private reaching(form: string): Set<string> {
    const seen = new Set<string>([form]);
    for (const todo = [form]; todo.length;) {
      const next = this.named(todo.pop()!).filter(n => n !== 'Declaration' && !seen.has(n));
      next.forEach(n => seen.add(n));
      todo.push(...next);
    }
    return seen;
  }
  reached(name: string): string[] { return this.order.filter(f => this.reach.get(f)!.has(name)); }
  // One that many forms are written with (a condition, a change, a value) is shown with the rules they share.
  general(name: string): boolean { return this.reached(name).length > GrammarForms.few; }
  // A rule is shown with the first form, in the examples' order, that is written with it.
  home(name: string): string | undefined { return this.general(name) ? undefined : this.reached(name)[0]; }
  // A form's rule and those shown with it.
  owned(form: string): GrammarRule[] {
    return [this.byName.get(form)!, ...this.kyr.rules.filter(r => r.name !== form && !this.forms.includes(r.name)
      && this.home(r.name) === form)];
  }
  // The rules shown with another form that a form's own rules name, each with the word of the form it is shown with.
  borrowed(form: string): [string, string][] {
    const named = [...new Set(this.owned(form).flatMap(r => this.named(r.name)))];
    return named.filter(n => !this.forms.includes(n) && this.home(n) && this.home(n) !== form)
      .map(n => [n, GrammarForms.word(this.byName.get(this.home(n)!)!)]);
  }
  shared(): GrammarRule[] { return this.kyr.rules.filter(r => this.general(r.name) && !this.forms.includes(r.name)); }
  rest(): GrammarRule[] {
    return this.kyr.rules.filter(r => !this.reached(r.name).length && r.name !== 'Module' && r.name !== 'Declaration');
  }
  // The word a form begins with.
  static word(rule: GrammarRule): string { return /^\w+\s*=\s*"(\w+)"/.exec(rule.lines[0]!)?.[1] ?? rule.name; }
  // Its heading: the word, and its rule's name where two begin with one word (Kind, LocalKind).
  static title(rule: GrammarRule): string {
    const word = this.word(rule);
    return word === rule.name ? word : `${word} (${rule.name})`;
  }
}
