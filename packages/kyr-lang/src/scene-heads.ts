import { Grammars } from './grammars';
import type { MercyPhrases } from './mercy-phrases';
import { SceneConditions, type ConditionWhere } from './scene-conditions';
import { SceneNames } from './scene-names';
import type { Beat, Seam, ScenePage } from './scene-types';

// A page's head, read with its file's front matter: who it is with, where it is (at a place, heard within a region),
// when it holds (a Kyr predicate, or `after <page>`), whether it is said once; and its sluglines (`INT. THE TAPROOM —
// NIGHT`: the place, and night as dark()). Every condition is Kyr, or Mercy's conditions lowered to it
// (SceneConditions), checked as a Predicate where it is written.
// guards: each script line that carries a condition, and whether Kyr is still written in it (the measure of OR-5980).
export interface HeadWhere { file: string; names: SceneNames; seams: Seam[]; phrases: MercyPhrases;
  counts: { guards: Record<string, boolean> }; with?: string }
export type GuardWhere = HeadWhere & ConditionWhere & { line: number };
export interface Head { with?: string; at?: string; heard?: string; when: string[]; once: boolean;
  after: string[]; aspect?: string; sense?: string; id?: string }
export class SceneHeads {
  static read(page: ScenePage, front: Record<string, string>, at: HeadWhere): Head {
    const head: Head = { when: [], once: false, after: [] };
    let text = page.head;
    const when = /(?:^|\s)when\s+(.*)$/.exec(text);
    if (when) { text = text.slice(0, when.index); }
    if (/\bonce\b/.test(text)) { head.once = true; }
    const withWho = /\bwith\s+([\w-]+)/.exec(text)?.[1];
    if (withWho) {
      head.with = at.names.person(withWho);
      if (!head.with) { throw new Error(`${at.file}:${page.line}: with ${withWho}: no one the cast names`); }
    }
    const heard = /\bheard\s+(at|within)\s+(\w+)/.exec(text);
    if (heard) { head.heard = `heard ${heard[1]} ${heard[2]}`; }
    const place = /(?:^|\s)at\s+(\w+)/.exec(text.replace(/\bheard\s+(at|within)\s+\w+/, ''))?.[1];
    head.at = place ?? (front.where ? at.names.place(front.where) : undefined);
    if (!head.heard && front.heard) { head.heard = `heard ${front.heard}`; }
    for (const b of page.beats.filter(x => x.kind === 'slug')) { this.slug(b, head, at); }
    const where: GuardWhere = { ...at, who: 'party', here: head.at, with: head.with ?? (page.kind === 'PERSON'
      ? page.id : undefined), line: page.line };
    if (when) { this.condition(when[1]!, head, where); }
    if (front.when && page.kind !== 'PERSON') { this.condition(front.when, head, where); }
    return head;
  }
  // A condition: Kyr, Mercy's conditions (SceneConditions), or `after <page>` (that page played).
  static condition(text: string, head: Head, at: GuardWhere): void {
    const after = /^after\s+([\w.-]+)$/.exec(text.trim());
    if (after) { head.after.push(after[1]!); return; }
    const read = SceneConditions.read(text, at), key = `${at.file}:${at.line}`;
    at.counts.guards[key] = (at.counts.guards[key] ?? false) || read.written > 0;
    // A part that reads as neither is said as it was written, with where its Kyr stops.
    const wrong = read.parts.find(part => Grammars.kyr.match(part, 'Predicate').failed());
    this.checked(wrong ?? read.kyr, at.file, at.line);
    head.when.push(read.kyr);
  }
  static checked(text: string, file: string, line: number): string {
    if (Grammars.kyr.match(text, 'Predicate').failed()) {
      throw new Error(`${file}:${line}: [${text}] is not a Kyr condition (nor one Mercy reads: bin/kyrie scene `
        + `conditions): ${Grammars.why(text, 'Predicate')}`);
    }
    return text;
  }
  // A line's guards: `when …`, `once`, `always` (a line told on its own whenever its page holds), `as <aspect>`,
  // `by <sense>`, and `id <name>` (what a choice is called where something else names it: another module, a spec).
  static guards(guards: readonly string[], head: Head, at: GuardWhere): Head {
    const out: Head = { ...head, when: [...head.when], after: [...head.after] }, { file, line } = at;
    for (const g of guards) {
      const m = /^(when|as|by|id)\s+(.+)$/s.exec(g.trim());
      if (g.trim() === 'once') { out.once = true; } else if (g.trim() === 'always') { continue; }
      else if (m?.[1] === 'when') { this.condition(m[2]!, out, at); }
      else if (m?.[1] === 'as') { out.aspect = m[2]!.trim(); } else if (m?.[1] === 'by') { out.sense = m[2]!.trim(); }
      else if (m?.[1] === 'id' && /^\w+$/.test(m[2]!.trim())) { out.id = m[2]!.trim(); }
      else {
        throw new Error(`${file}:${line}: [${g}] is no guard: [when <condition>], [once], [always], [as <aspect>], `
          + '[by <sense>], [id <name>]');
      }
    }
    return out;
  }
  private static slug(b: Extract<Beat, { kind: 'slug' }>, head: Head, at: HeadWhere): void {
    const [where = '', ...times] = b.text.replace(/^(INT\.\/EXT\.|INT\.|EXT\.)\s*/, '').split(/\s+[—–-]\s+/);
    const place = at.names.place(where.split(',')[0]!) ?? at.names.place(SceneNames.ident(where));
    if (!place) { throw new Error(`${at.file}:${b.line}: ${where}: no place the sets name`); }
    head.at = place;
    for (const time of times.map(t => t.trim().toUpperCase())) {
      if (time === 'NIGHT') { head.when.push('dark()'); } else if (time === 'DAY') { head.when.push('not dark()'); }
      else if (time !== 'CONTINUOUS') {
        at.seams.push({ file: at.file, line: b.line, kind: 'time', text: b.text,
          wants: `a time or weather the page can hold (${time}: only DAY and NIGHT are read)` });
      }
    }
  }
}
