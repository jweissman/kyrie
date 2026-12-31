export type Tables = Record<string, { groups: Record<string, unknown> }>;
export type Templates = Record<string, Record<string, unknown>>;
// A template drawn in the working of a key of another.
interface Call { from: string; key: string; to: string }

// What a template keeps of the one it is drawn in (OR-13782). Deem hands a child all its parent has worked out so far,
// and a key of the child's that its parent has already is not worked out again, unless it is written ">key". It is how
// a theme is handed down, and how a wing in a wing took its parent's choice, and its parent's again, without end. So
// said here, before anything is drawn: of a template that may stand inside itself, any such key; and of any other, one
// for its own working ("_key") or its shape, which nobody hands down.
export class PlaceInheriting {
  private static readonly draws = /\b(?:gen|genList|mapGenList)\s*\(/;
  static wrong(tables: Tables, templates: Templates): string[] {
    const calls = this.calls(tables, templates), had = this.had(templates, calls);
    return Object.entries(templates).flatMap(([name, props]) => Object.entries(props).flatMap(([key, value]) => {
      const itself = this.within(name, calls).has(name);
      if (key.startsWith('>') || !this.worked(value) || !had.get(name)!.has(key)
        || !(itself || key.startsWith('_') || key === 'shape')) { return []; }
      return [`${name}: "${key}" keeps what ${itself ? `the ${name} it stands inside` : 'the template it is drawn in'}`
        + ` made of it, and is worked out anew only as ">${key}"`];
    }));
  }
  // The templates no other draws.
  static alone(tables: Tables, templates: Templates): string[] {
    const calls = this.calls(tables, templates);
    return Object.keys(templates).filter(t => !calls.some(c => c.to === t && c.from !== t));
  }
  private static worked(value: unknown): value is string { return typeof value === 'string' && value.startsWith('='); }
  private static bare(key: string): string { return key.replace(/^>/, ''); }
  // Which templates each key of each draws.
  private static calls(tables: Tables, templates: Templates): Call[] {
    return Object.entries(templates).flatMap(([from, props]) => Object.entries(props)
      .filter(([, v]) => this.worked(v) && this.draws.test(v)).flatMap(([key, value]) => {
        const said = this.said(value as string, props, tables);
        return Object.keys(templates).filter(n => said.has(n)).map(to => ({ from, key: this.bare(key), to }));
      }));
  }
  // The words an expression may name a template by: its own, those of its template's keys that it asks for, and those
  // held by the tables any of them reads. A group's name is no template's, though one be called the same.
  private static said(text: string, props: Record<string, unknown>, tables: Tables): Set<string> {
    const asked = new Set([text]), own = new Map(Object.entries(props).map(([k, v]) => [this.bare(k), v]));
    for (const one of asked) {
      for (const [, key] of one.matchAll(/#(\w+)/g)) {
        const value = own.get(key!);
        if (this.worked(value)) { asked.add(value); }
      }
    }
    const said = this.words([...asked].join(' ').replace(/#\w+/g, ' '));
    const read = [...said].filter(t => Object.hasOwn(tables, t)).map(t => tables[t]!.groups);
    for (const group of read.flatMap(Object.keys)) { said.delete(group); }
    return new Set([...said, ...read.flatMap(g => [...this.words(JSON.stringify(Object.values(g)))])]);
  }
  private static words(text: string): Set<string> { return new Set(text.match(/\w+/g) ?? []); }
  // The templates that may stand inside one.
  private static within(name: string, calls: readonly Call[]): Set<string> {
    const inside = new Set(calls.filter(c => c.from === name).map(c => c.to));
    for (const one of inside) { for (const c of calls) { if (c.from === one) { inside.add(c.to); } } }
    return inside;
  }
  // What each is handed, worked out already: all that whatever draws it has made before it does, and was handed itself.
  private static had(templates: Templates, calls: readonly Call[]): Map<string, Set<string>> {
    const had = new Map(Object.keys(templates).map(name => [name, new Set<string>()]));
    for (let more = true; more;) {
      more = false;
      for (const { from, key, to } of calls) {
        const keys = Object.entries(templates[from]!).map(([k, v]) => ({ k: this.bare(k), worked: this.worked(v) }));
        const worked = keys.slice(0, keys.findIndex(x => x.k === key)).filter(x => x.worked).map(x => x.k);
        const given = had.get(to)!, n = given.size;
        for (const k of [...worked, ...had.get(from)!]) { given.add(k); }
        more ||= given.size > n;
      }
    }
    return had;
  }
}
