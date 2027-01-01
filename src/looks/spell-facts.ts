import type { Ability } from '../rules/catalog-schema';

// What is known of a spell before it is drawn (DR-714): the book's own entry (data/sources/srd35), and what the
// catalogue says that it does. Nothing here is its name but key and name themselves, which the rule never reads.
export interface BookSpell { name: string; school: string; subschool?: string; descriptors: readonly string[];
  levels: Readonly<Record<string, number>>; range: string; targets: string; duration: string; save: string;
  attack?: string; damage?: { type: string }; heal?: object }

// telling: the catalogue's own account of it, where the book has none. harms: the kinds of harm it does; and booked,
// that the first of them is the book's own. does: what it lays on anybody, or does to them, in the catalogue's words.
// whom. area: the shape the catalogue gives it. level: from 0 to 9.
export interface SpellFacts { key: string; name: string; level: number; school: string; subschool: string;
  descriptors: readonly string[]; range: string; targets: string; duration: string; save: string; attack: string;
  harms: readonly string[]; booked: boolean; heals: boolean; telling: string; does: readonly string[];
  falls: readonly string[]; area: string }

interface Said { kind: string; status?: string; damageType?: string; target?: string }

export class SpellFactsOf {
  // A spell of the book, with what the catalogue's own makes of it where it has one; or the catalogue's alone.
  static all(key: string, book?: BookSpell, own?: Ability): SpellFacts {
    const effects = own?.effects ?? [], spell = own?.spell;
    const said = effects as unknown as readonly Said[], { damage } = book ?? {};
    // The book gives dice of no kind to some that harm nobody, as those of how high one flies.
    const booked = !!damage && !(damage.type === 'untyped' && /harmless|^$/i.test(book!.save));
    return { key, name: book?.name ?? own?.name ?? key, school: book?.school ?? spell?.school ?? '',
      level: spell?.level ?? own?.level ?? Object.values(book?.levels ?? {}).reduce((a, b) => Math.min(a, b), 9),
      subschool: book?.subschool ?? spell?.subschool ?? '',
      descriptors: [...book?.descriptors ?? [], ...spell?.descriptors ?? []],
      range: book?.range ?? '', targets: book?.targets ?? '', duration: book?.duration ?? '', save: book?.save ?? '',
      attack: book?.attack ?? '', area: typeof own?.area === 'string' ? own.area : '',
      harms: [...booked ? [damage.type] : [], ...said.flatMap(e => e.damageType ?? [])],
      telling: book ? '' : (own?.description ?? '').toLowerCase(),
      booked, heals: !!book?.heal || said.some(e => e.kind === 'heal' || e.kind === 'revive'),
      does: said.flatMap(e => e.status ? [e.status] : ['damage', 'heal', 'apply'].includes(e.kind) ? [] : [e.kind]),
      falls: said.flatMap(e => e.target ?? []) };
  }
}
