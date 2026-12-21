import { PersonFields } from './person-fields';
import type { Beat, PersonaParts, PersonaWritten, SceneFile, ScenePage } from './scene-types';

// A person's own file (.persona, OR-7445; doc/design/persona-form.md (archived: docs-prune-2026-12-28)): one file for
// everything an author writes about
// one person, read as the scene script it is, so that it lowers as any script does (SceneLowering) and there is no
// second runtime. Its front matter says who they are; it becomes their PERSON page, at the line of `person:`, each
// part of their Kyr at the line its key is written on, and what is written before the first page is what they say on
// meeting (AGAIN:, FAREWELL:…). Its pages are the module's like any other; one with neither `with` nor `at` is with
// them. Each name the front matter writes is kept with its line and column, for binding to say (PersonaBinding).
//   ---
//   person: ysmay
//   name: Ysmay Dreel
//   at: deck
//   role: who pilots the Mild Intention
//   persona: wit 6, demeanor 2
//   ---
//   YSMAY. Passengers pay.
//   ---
//   SCENE ysmay-pan
//   > [once] Ask Ysmay how she reads the Pan
type Entry = PersonaParts['entries'][number];
export class PersonaScript {
  // Each key, and the part of a Person it is (as Kyr writes it), in the order the file gives them.
  static readonly keys = ['person', 'name', 'at', 'role', 'people', 'calling', 'pronouns', 'manner', 'peaceable',
    'likeness', 'persona', 'module', 'title'];
  // What a person is that Kyr cannot yet say of a Person (wanted: OR-7446).
  static readonly wanted: Record<string, string> = { standing: 'a standing is not yet a part of a Person (OR-7446)' };
  static is(path: string): boolean { return path.endsWith('.persona'); }
  static read(parts: PersonaParts, file: string): SceneFile {
    const by = this.entries(parts.entries, file), person = by.get('person'), name = by.get('name');
    if (!person || !/^[a-z]\w*$/.test(person.value)) {
      throw new Error(`${file}:${person?.line ?? 1}: a persona says whose it is (person: <id>, in lower case)`);
    }
    if (!name) { throw new Error(`${file}:${person.line}: ${person.value}: a persona says their name (name: …)`); }
    const at = by.get('at'), where = !at || at.value === 'nowhere' ? 'nowhere' : `at ${at.value}`;
    if (at && !/^[a-z]\w*$/.test(at.value)) { throw new Error(`${file}:${at.line}: at: ${at.value}: a place's id, or nowhere`); }
    const written: PersonaWritten[] = at && at.value !== 'nowhere' ? [this.written(at, at.value)] : [];
    const kyr = parts.entries.flatMap(e => this.part(e, file, written));
    const page: ScenePage = { kind: 'PERSON', id: person.value, head: `: ${name.value}, ${where}`, line: person.line,
      beats: [...kyr, ...parts.lines] };
    const pages = parts.pages.map(p => this.theirs(p, person.value));
    const module = by.get('module')?.value, title = by.get('title')?.value;
    return { file, front: { ...module ? { id: module } : {}, ...title ? { title } : {} }, lead: [],
      pages: [page, ...pages], persona: { id: person.value, written } };
  }
  private static entries(entries: readonly Entry[], file: string): Map<string, Entry> {
    const by = new Map<string, Entry>();
    for (const e of entries) {
      if (this.wanted[e.key]) { throw new Error(`${file}:${e.line}: ${e.key}: ${this.wanted[e.key]}`); }
      if (!this.keys.includes(e.key)) {
        throw new Error(`${file}:${e.line}: ${e.key}: no part of a persona (${this.keys.join(', ')})`);
      }
      if (by.has(e.key)) { throw new Error(`${file}:${e.line}: ${e.key}: said twice (first at line ${by.get(e.key)!.line})`); }
      by.set(e.key, e);
    }
    return by;
  }
  // A key's part of the Person, as Kyr writes it, at the key's line; the names it writes kept.
  private static part(e: Entry, file: string, written: PersonaWritten[]): Beat[] {
    switch (e.key) {
      case 'role': return this.quoted(e, 'Role', PersonFields.role(this.unquoted(e)));
      case 'people': written.push(this.written(e, e.value)); return this.word(e, file, 'Ancestry', PersonFields.race);
      case 'calling': written.push(this.written(e, e.value)); return this.word(e, file, 'Calling', PersonFields.calling);
      case 'pronouns': return this.word(e, file, 'Pronouns', PersonFields.pronouns);
      case 'manner': return this.word(e, file, 'Manner', PersonFields.manner);
      case 'likeness': written.push(this.written(e, e.value));
        return this.quoted(e, 'Likeness', PersonFields.words('Likeness', this.unquoted(e)));
      case 'peaceable':
        if (!['yes', 'no'].includes(e.value)) { throw new Error(`${file}:${e.line}: peaceable: ${e.value}: yes or no`); }
        return e.value === 'yes' ? this.plain(e, 'Peaceable.', PersonFields.peaceable()) : [];
      case 'persona': {
        const grades = this.grades(e, file, written);
        return this.plain(e, `Persona ${grades}.`, PersonFields.persona(grades.split(', ').map(g => {
          const [word, grade] = g.split(' ');
          return [word!, Number(grade)] as [string, number];
        })));
      }
      default: return [];
    }
  }
  // Each line as Kyr writes it, and what the parser makes of it (PersonFields: OR-8413).
  private static plain(e: Entry, text: string, made: { field: string; value: unknown }): Beat[] {
    return [{ kind: 'plain', text, guards: [], line: e.line, made }];
  }
  private static unquoted(e: Entry): string { return e.value.replace(/^"(.*)"$/, '$1'); }
  private static quoted(e: Entry, kyr: string, made: { field: string; value: unknown }): Beat[] {
    return this.plain(e, `${kyr} ${JSON.stringify(this.unquoted(e))}.`, made);
  }
  private static word(e: Entry, file: string, kyr: string, made: (id: string) => { field: string; value: unknown })
    : Beat[] {
    if (!/^[a-z][\w-]*$/.test(e.value)) { throw new Error(`${file}:${e.line}: ${e.key}: ${e.value}: one word`); }
    return this.plain(e, `${kyr} ${e.value}.`, made(e.value));
  }
  // `wit 6, demeanor 2`: each word kept as the personaword it names (persona_wit), at its own column.
  private static grades(e: Entry, file: string, written: PersonaWritten[]): string {
    const grades = e.value.split(',').map(g => g.trim());
    for (const g of grades) {
      const m = /^([a-z]+) ([1-6])$/.exec(g);
      if (!m) { throw new Error(`${file}:${e.line}: persona: ${g}: a word and its grade, 1 to 6 (wit 6)`); }
      written.push({ name: `persona_${m[1]!}`, line: e.line, column: e.column + e.value.indexOf(g), key: e.key });
    }
    return grades.join(', ');
  }
  private static written(e: Entry, name: string): PersonaWritten {
    return { name, line: e.line, column: e.column + Math.max(0, e.value.indexOf(name)), key: e.key };
  }
  // A SCENE or SITUATION that says neither who it is with nor where is with them.
  private static theirs(page: ScenePage, id: string): ScenePage {
    const when = /(?:^|\s)when\s/.exec(page.head), before = when ? page.head.slice(0, when.index) : page.head;
    if (!['SCENE', 'SITUATION'].includes(page.kind) || /(?:^|\s)(with|at)\s+\w/.test(before)) { return page; }
    return { ...page, head: `${before} with ${id}${when ? page.head.slice(when.index) : ''}` };
  }
}
