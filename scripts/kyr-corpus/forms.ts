import type { Module } from 'kyr-lang';

// The corpus by form and by who writes it, and what of it is prose
// (packages/kyr-lang/doc/reviews/2026-12-01-corpus-anatomy.md, cuts 1 and 2). A declaration is where the parser says it
// begins (the module's sites), to where the next begins; its form the keyword it is written with there (Topic, Action,
// Rule…). Its prose is the bytes of its strings; its machinery every other byte but space and comments.
export interface Tally { decls: number; lines: number; prose: number; machinery: number }
export class Forms {
  readonly byForm = new Map<string, Tally>();
  readonly byOwner = new Map<string, Tally>();
  readonly byFamily = new Map<string, Tally>();
  add(into: Map<string, Tally>, key: string, t: Tally): void {
    const e = into.get(key) ?? { decls: 0, lines: 0, prose: 0, machinery: 0 };
    e.decls += t.decls; e.lines += t.lines; e.prose += t.prose; e.machinery += t.machinery;
    into.set(key, e);
  }
  // A module's declarations, each with its form and its tally.
  static declarations(module: Module, text: string): { form: string; line: number; tally: Tally }[] {
    const starts = [...new Set((module.sites?.spans ?? []).filter(s => !s.generator).map(s => s.at))]
      .sort((a, b) => a - b);
    const out: { form: string; line: number; tally: Tally }[] = [];
    const bounds = [0, ...starts.filter(s => s > 0), text.length];
    for (let i = 0; i < bounds.length - 1; i++) {
      const slice = text.slice(bounds[i], bounds[i + 1]), form = i === 0 && bounds[0] === 0 && starts[0] !== 0
        ? 'Module' : /^\s*([A-Z][A-Za-z]*)/.exec(slice)?.[1] ?? '?';
      out.push({ form, line: text.slice(0, bounds[i]).split('\n').length, tally: this.tally(slice) });
    }
    return out;
  }
  // A text's lines, the bytes of its strings and the bytes of everything else that is not space or a comment.
  static tally(slice: string): Tally {
    let prose = 0, machinery = 0, i = 0;
    while (i < slice.length) {
      const c = slice[i]!;
      if (c === '"') {
        let j = i + 1;
        while (j < slice.length && slice[j] !== '"') { j += slice[j] === '\\' ? 2 : 1; }
        prose += j - i - 1; i = j + 1; continue;
      }
      if (c === '/' && slice[i + 1] === '/') { while (i < slice.length && slice[i] !== '\n') { i++; } continue; }
      if (!/\s/.test(c)) { machinery++; }
      i++;
    }
    const lines = slice.replace(/\s+$/, '').split('\n').length;
    return { decls: 1, lines: slice.trim() ? lines : 0, prose, machinery };
  }
  take(module: Module, text: string, who: { owner: string; family: string }): void {
    for (const d of Forms.declarations(module, text)) {
      this.add(this.byForm, d.form, d.tally);
      this.add(this.byOwner, who.owner, d.tally);
      this.add(this.byFamily, who.family, d.tally);
    }
  }
  report(): Record<string, unknown> {
    const all: Tally = { decls: 0, lines: 0, prose: 0, machinery: 0 };
    for (const t of this.byFamily.values()) { this.add(new Map([['all', all]]), 'all', t); }
    return { all, byForm: Forms.sorted(this.byForm, 60), byFamily: Forms.sorted(this.byFamily, 30),
      topOwners: Forms.sorted(this.byOwner, 25), owners: this.byOwner.size };
  }
  private static sorted(m: Map<string, Tally>, n: number): Record<string, Tally> {
    return Object.fromEntries([...m].sort((a, b) => b[1].lines - a[1].lines).slice(0, n));
  }
}
