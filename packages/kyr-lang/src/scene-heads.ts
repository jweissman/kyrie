import { Grammars } from './grammars';
import { SceneConditions } from './scene-conditions';
import { SceneNames } from './scene-names';
import type { Beat, Seam, ScenePage } from './scene-types';
import type { SceneGlossary } from './scene-glossary';

// A page's head, read with its file's front matter: who it is with, where it is (at a place, heard within a region),
// when it holds (a Kyr predicate, or `after <page>`), whether it is said once; and its sluglines (`INT. THE TAPROOM —
// NIGHT`: the place, and night as dark()). Every condition is Kyr, checked as a Predicate where it is written.
export interface Head { with?: string; at?: string; heard?: string; when: string[]; once: boolean;
  // [once only]: a topic never put again, whatever it did (Kyr's `once only`, OR-7828).
  only?: boolean;
  after: string[]; aspect?: string; sense?: string; id?: string;
  // [teaches <words>]: the fact an observation teaches (OR-8097: the hanging seen from the yard).
  teaches?: string;
  // [grave: <what cannot be undone>]: the page asks before the choice is taken, saying it (Kyr's Grave).
  grave?: string;
  // Conditions said as an author says them, read by the scene's condition phrases (SceneHeads.guard).
  said?: SaidCondition[] }
export interface SaidCondition { text: string; word: GuardWord; line: number }
export type GuardWord = 'when' | 'if' | 'unless';
export class SceneHeads {
  static read(page: ScenePage, front: Record<string, string>, at: { file: string; names: SceneNames;
    seams: Seam[] }): Head {
    const head: Head = { when: [], once: false, after: [] };
    // A person's or thing's name is words, never a guard: `THING bunk_leaf: a door with cold air under it, on …`
    // names no one it is with (OR-7833).
    let text = page.kind === 'PERSON' || page.kind === 'THING'
      ? page.head.replace(new RegExp(String.raw`^:\s*(?:${SceneNames.headName})\s*(?:,|$)`), '') : page.head;
    const when = /(?:^|\s)when\s+(.*)$/.exec(text);
    if (when) { text = text.slice(0, when.index); this.condition(when[1]!, head, at.file, page.line); }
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
    if (front.when && page.kind !== 'PERSON') { this.condition(front.when, head, at.file, page.line); }
    for (const b of page.beats.filter(x => x.kind === 'slug')) { this.slug(b, head, at); }
    return head;
  }
  // The glossary of the script being lowered, where it has one (SceneGlossary): its conditions are said in its words.
  static glossary?: SceneGlossary;
  // A condition: Kyr, or `after <page>` (that page played); in a script with a glossary, its words (OR-8097).
  static condition(text: string, head: Head, file: string, line: number): void {
    const after = /^after\s+([\w.-]+)$/.exec(text.trim());
    if (after) { head.after.push(after[1]!); return; }
    this.guard({ text, word: 'when', line }, head, file);
  }
  // A condition of the world's (Kyr) or one said in the condition phrases' words, after `when`, `if` or `unless` alike:
  // which of them took which had been learned one lint error at a time (The Bumping at Fendley's friction). What is
  // written with brackets is Kyr; `when` reads Kyr first, and what is neither is refused where it is read (conditions).
  static guard(given: SaidCondition, head: Pick<Head, 'when' | 'said'>, file: string): void {
    const { word, line } = given, text = given.text.trim();
    // The glossary's own words are read after any of the three.
    const called = text.includes('(') || !!this.glossary?.holds(text);
    if (word === 'when' ? this.glossary || called || this.reads(text) : called) {
      const kyr = word === 'when' || !text.includes('(') ? this.said(text, file, line) : this.checked(text, file, line);
      head.when.push(word === 'unless' ? `not (${kyr})` : kyr);
    } else { head.said = [...head.said ?? [], { text, word, line }]; }
  }
  static reads(text: string): boolean {
    try { SceneConditions.piece(text); return true; } catch { return false; }
  }
  // A condition as Kyr: the glossary's words read where the script has one, else Kyr checked as written.
  static said(text: string, file: string, line: number): string {
    return this.glossary ? this.glossary.condition(text.trim(), line) : this.checked(text, file, line).trim();
  }
  // Read as the parser reads a predicate, and kept (SceneConditions: an adventure says many alike, not
  // benighted(party)), for the line that joins it to be made of what it was read as (OR-8403).
  static checked(text: string, file: string, line: number): string {
    try { SceneConditions.piece(text); } catch {
      throw new Error(`${file}:${line}: [${text}] is not a Kyr condition: ${Grammars.why(text, 'Predicate')}`);
    }
    return text;
  }
  // A line's guards: `when …`, `once`, `once only`, `as <aspect>`, `by <sense>`, `high <word>`,
  // `low <word>`, `grave: <words>`, and `id <name>`
  // (what a choice is called where something else names it: another module, a spec).
  static guards(guards: readonly string[], head: Head, file: string, line: number): Head {
    const out: Head = { ...head, when: [...head.when], after: [...head.after] };
    for (const g of guards) {
      const m = /^(when|as|by|id|if|unless|teaches|high|low|grave:)\s+(.+)$/.exec(g.trim());
      if (m?.[1] === 'grave:') { out.grave = m[2]!.trim(); }
      else if (g.trim() === 'once') { out.once = true; } else if (g.trim() === 'once only') { out.once = true; out.only = true; }
      else if (m?.[1] === 'when') { this.condition(m[2]!, out, file, line); }
      else if (m?.[1] === 'if' || m?.[1] === 'unless') {
        this.guard({ text: m[2]!, word: m[1], line }, out, file);
      }
      // The hero's own line, for who they are (`[high verve]`, `[low cunning]`: care.kyr's isHigh and isLow).
      else if (m?.[1] === 'high' || m?.[1] === 'low') { out.when.push(`${m[1] === 'high' ? 'isHigh' : 'isLow'}(party, persona_${m[2]!.trim()})`); }
      else if (m?.[1] === 'as') { out.aspect = m[2]!.trim(); } else if (m?.[1] === 'by') { out.sense = m[2]!.trim(); }
      else if (m?.[1] === 'id' && /^\w+$/.test(m[2]!.trim())) { out.id = m[2]!.trim(); }
      else if (m?.[1] === 'teaches') { out.teaches = SceneNames.ident(m[2]!); }
      else { throw new Error(`${file}:${line}: [${g}] is no guard: [when …], [if …], [unless …], [once], [once only], [as <aspect>], [by <sense>], [high <word>], [low <word>], [grave: <what cannot be undone>], [id <name>]`); }
    }
    return out;
  }
  private static slug(b: Extract<Beat, { kind: 'slug' }>, head: Head, at: { file: string; names: SceneNames;
    seams: Seam[] }): void {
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
