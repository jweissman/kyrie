import { PartyNames } from './party-names';
import type { LoweredScene } from './scene-lowering';
import type { PersonaWritten } from './scene-types';
import type { SymbolReference, SymbolTable } from './symbol-table';

// Every name a person's own file (.persona, OR-7445) writes binds to one identity, or is an error at its line (the
// binding the Action and Topic slice of OR-700/1370/1371 starts from, done for what a persona declares and names, and
// no more). Read off the installation's symbol table (SymbolTable), built of the parses of the module's files with the
// persona lowered among them, never of their text: each reference the persona's Kyr makes to a relation, measure or
// query, an entity (a place, a person, a discovery, a persona word) or an act, that the module, the shared rules and
// the language leave unbound or bound twice, said at the persona's line and column that wrote it. What lies above the
// language (the runtime's capabilities, the paintings, the peoples and callings) the host gives.
export interface PersonaHost {
  // The runtime's own calls (Resolve check(…), combat): declared by the host, not in any module.
  functions?: ReadonlySet<string>;
  // The closed sets a front key names: a likeness (a painting's id), a people, a calling.
  likeness?: ReadonlySet<string>; people?: ReadonlySet<string>; calling?: ReadonlySet<string>;
  // The skills a check may ask, said where one names none of them (`survival against the sow's temper 13`).
  skills?: readonly string[];
}
export interface PersonaBinds {
  table: SymbolTable; unit: string; lowered: LoweredScene; text: string;
  written: readonly PersonaWritten[]; host?: PersonaHost;
}
export interface Unbound { file: string; line: number; column: number; name: string; message: string }
export class PersonaBinding {
  private static readonly sought = new Set(['function', 'entity', 'act']);
  private static readonly what: Record<string, string> = { function: 'relation, measure or query', entity:
    'place, person, thing or fact', act: 'act' };
  static unbound(b: PersonaBinds): Unbound[] {
    const out = new Map<string, Unbound>();
    for (const r of b.table.references(b.unit)) {
      if (r.file !== b.lowered.file || !this.sought.has(r.sought) || r.role === 'type') { continue; }
      if (r.binding.status === 'unresolved' && !(r.sought === 'function' && b.host?.functions?.has(r.name))
        && !this.member(b, r)) {
        this.add(out, this.checked(b, this.said(b, r, `binds to nothing: no ${this.what[r.sought]!} of the module, the `
          + 'shared rules or the language is called that')));
      } else if (r.binding.status === 'ambiguous') {
        this.add(out, this.said(b, r, `binds to ${r.binding.candidates.length} declarations (${r.binding.candidates
          .map(c => `${c.namespace} in ${c.file}`).join(', ')}): name one`));
      }
    }
    for (const w of b.written) {
      const known = w.key === 'likeness' ? b.host?.likeness : w.key === 'people' ? b.host?.people
        : w.key === 'calling' ? b.host?.calling : undefined;
      if (known && !known.has(w.name)) {
        this.add(out, { file: b.lowered.file, line: w.line, column: w.column, name: w.name,
          message: `${w.key}: ${w.name} binds to nothing: no ${w.key === 'likeness' ? 'painting' : w.key} is called that` });
      }
    }
    // The protagonist and the sidekick, and their members, bound by the well-known names (PartyNames).
    for (const u of PartyNames.unbound(b.text, b.table)) { this.add(out, { file: b.lowered.file, ...u }); }
    return [...out.values()].sort((x, y) => x.line - y.line || x.column - y.column);
  }
  // The entity the runtime mints for a person of the module as a member of a company (`member_saro_person`: the cast
  // makes one for each, src/campaign/cast.ts), named by a script as Kyr names it (patient-star's tamaun).
  private static member(b: PersonaBinds, r: SymbolReference): boolean {
    const who = r.sought === 'entity' ? /^member_(\w+)_person$/.exec(r.name)?.[1] : undefined;
    return !!who && b.table.resolve(b.unit, who, 'entity').status === 'bound';
  }
  // A name written as a check's skill (`<skill> against …`): the skills there are, which no author could find listed
  // (What the Bear Left's friction: `survival` and `ranged` bound to nothing, and the rules were searched for what does).
  private static checked(b: PersonaBinds, u: Unbound): Unbound {
    const after = b.text.split('\n')[u.line - 1]?.slice(u.column - 1 + u.name.length) ?? '';
    return !b.host?.skills || !/^\s+against\s/.test(after) ? u : { ...u,
      message: `${u.name} is no skill a check can ask: ${b.host.skills.join(', ')}` };
  }
  private static add(out: Map<string, Unbound>, u: Unbound): void { out.set(`${u.line}:${u.column}:${u.name}`, u); }
  // Said where the persona wrote it: a front entry's own column; else the first line of its declaration's page (from
  // the line the declaration was lowered from) that names it, else that line.
  private static said(b: PersonaBinds, r: SymbolReference, words: string): Unbound {
    const written = b.written.find(w => w.name === r.name), rows = b.text.split('\n');
    if (written) {
      const name = written.key === 'persona' ? r.name.replace(/^persona_/, '') : r.name;
      const what = written.key === 'persona' ? 'binds to nothing: no persona word (core.kyr\'s personaword) is called that'
        : words;
      return { file: b.lowered.file, line: written.line, column: written.column, name: r.name,
        message: `${written.key}: ${name} ${what}` };
    }
    const from = r.authored?.line ?? 1, word = new RegExp(`\\b${r.name}\\b`);
    for (let at = from; at <= rows.length; at++) {
      if (at > from && /^---/.test(rows[at - 1]!)) { break; }
      const found = word.exec(rows[at - 1]!);
      if (found) { return { file: b.lowered.file, line: at, column: found.index + 1, name: r.name, message: `${r.name} ${words}` }; }
    }
    return { file: b.lowered.file, line: from, column: 1, name: r.name, message: `${r.name} ${words}` };
  }
}
