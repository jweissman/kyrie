import type { SymbolTable } from './symbol-table';

// The two people a script may name without declaring them (the owner, 5 December): an adventure defines no company; it
// binds to whoever plays (the protagonist) and their one sidekick. A script says them two ways: the protagonist as a
// speaker (`PROTAGONIST. Well, it's not like it was hard.`), and either as a well-known object whose members it reads
// in interpolation (`{{Protagonist.nickname}}`, `{{Sidekick.name}}`). The members are a typed, closed set; a name that
// is neither, or a member that is none of them, is an error at its line and column (PersonaBinding reports it).
export type PartyName = 'protagonist' | 'sidekick';
export type PartyMemberType = 'text' | 'pronoun' | 'calling' | 'people' | 'grade';
export interface PartyUse { line: number; column: number; name: string; member?: string; text: string }
export interface PartyUnbound { line: number; column: number; name: string; message: string }
export class PartyNames {
  static readonly names: Readonly<Record<string, PartyName>> = { protagonist: 'protagonist', sidekick: 'sidekick' };
  // Who they are, as their life was formed: the closed set besides the persona words (each graded 1 to 6).
  static readonly members: Readonly<Record<string, PartyMemberType>> = {
    name: 'text', nickname: 'text', lastName: 'text', calling: 'calling', people: 'people', pronouns: 'pronoun',
    // Formation facts: what the life was formed as (its background, its standing, the company's formation).
    background: 'text', standing: 'text', formation: 'text',
  };
  static readonly speakers: Readonly<Record<string, PartyName>> = { PROTAGONIST: 'protagonist', YOU: 'protagonist' };
  static readonly pattern = /\{\{\s*([A-Za-z_]\w*)(?:\.(\w+))?\s*\}\}/g;
  // Each interpolation a script writes, at its line and column.
  static uses(text: string): PartyUse[] {
    return text.split('\n').flatMap((row, i) => [...row.matchAll(this.pattern)].map(m => ({ line: i + 1,
      column: m.index + 1, name: m[1]!, ...m[2] ? { member: m[2] } : {}, text: m[0] })));
  }
  // The member's type, or undefined where it is no member: a persona word is one where the table declares it.
  static member(member: string, table?: SymbolTable): PartyMemberType | undefined {
    if (Object.hasOwn(this.members, member)) { return this.members[member]; }
    const word = table?.lookup(`persona_${member}`, 'shared', ['entity']).some(d => d.type === 'personaword');
    return word ? 'grade' : undefined;
  }
  static unbound(text: string, table?: SymbolTable): PartyUnbound[] {
    return this.uses(text).flatMap(u => {
      const who = this.names[u.name.toLowerCase()];
      if (!who) {
        return [{ line: u.line, column: u.column, name: u.name, message: `${u.text}: ${u.name} binds to nothing: a script `
          + 'names only Protagonist and Sidekick without declaring them' }];
      }
      if (u.member === undefined || this.member(u.member, table)) { return []; }
      return [{ line: u.line, column: u.column, name: u.member, message: `${u.text}: ${u.member} is no member of the `
        + `${who} (${Object.keys(this.members).join(', ')}, or a persona word)` }];
    });
  }
}
