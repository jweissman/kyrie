import bestiary from '../../data/paintings/bestiary.json';
import type { Entry, Section } from './model';

// The bestiary's nine orders, by the owner's emblems (data/paintings/bestiary.json; the owner, 29 November): beasts and
// true monsters go in these nine. A sentient species that can carry a calling is a people, and stands with the peoples
// under Planes (everyone comes from somewhere): the yuan-ti, the satyrs and the dryads, each a page of its own there;
// the Fey order names its peoples with a link to each. Giants are a variant of other creatures (a size over them), not
// an order: the behemoth is a beast, the colossus a construct and the titan a celestial. Each species' order here is
// one line, easy to move.
export class BestiaryOrders {
  // The species that are peoples, read with the peoples.
  static readonly peoples = ['yuanti', 'satyr', 'dryad'];
  // Where a species stands that its catalog type does not put in an order of its own.
  static readonly moved: Readonly<Record<string, string>> = { behemoth: 'beast', colossus: 'construct', titan: 'celestial',
    wisp: 'spirit' };
  // The order each catalog type is (its section, species-<type>), the undead and the spirits as one.
  static readonly types: Readonly<Record<string, string>> = { undead: 'spirit', spirit: 'spirit' };
  static readonly lines: Readonly<Record<string, string>> = {
    aberration: 'Things that should not be: minds and bodies from outside the order of the world.',
    beast: 'The animals of Imbar, wild and kept, and the great beasts of its wastes.',
    celestial: 'The servants of the gods above, and the titans.',
    construct: 'What was made and made to move: golems, automata and the colossi.',
    demon: 'The fiends of the lower planes.',
    dragon: 'The dragons and their lesser kin.',
    elemental: 'The inner planes given a body.',
    fey: 'The small and strange folk of Arcadia.',
    spirit: 'The dead who walk, and the spirits that never lived.' };
  // The creatures' sections in the nine orders, each by its emblem and what it holds, the peoples left out.
  static order(species: Section): Section {
    const all = (species.sections ?? []).flatMap(s => (s.entries ?? [])
      .map(e => [s.id.replace(/^species-/, ''), e] as const));
    const of = BestiaryOrders.of;
    const kept = all.filter(([, e]) => !BestiaryOrders.peoples.includes(e.id.replace(/^species:/, '')));
    const sections = bestiary.groups.map(g => ({ id: `species-${g.id}`, title: g.title, emblem: g.file,
      intro: [BestiaryOrders.lines[g.id] ?? '', ...g.id === 'fey' ? [BestiaryOrders.feyPeoples] : []].filter(Boolean),
      entries: kept.filter(x => of(x) === g.id).map(([, e]) => e)
        .map(e => e.id === 'species:pixie' ? { ...e, refs: [...e.refs ?? [], 'species:satyr', 'species:dryad'] } : e) }))
      .filter(s => s.entries.length);
    const strays = kept.filter(x => !bestiary.groups.some(g => g.id === of(x)));
    if (strays.length) { throw new Error(`Creatures in no order: ${strays.map(([, e]) => e.id).join(', ')}`); }
    return { ...species, sections };
  }
  // The order a species stands in: where it was moved, else its type's.
  static of(this: void, [type, e]: readonly [string, Entry]): string {
    return BestiaryOrders.moved[e.id.replace(/^species:/, '')] ?? BestiaryOrders.types[type] ?? type;
  }
  static readonly feyPeoples = 'The satyrs and the dryads, who can take up a calling, are peoples: their pages are with '
    + 'the peoples, under the planes.';
  // The species that are peoples, as a section of the peoples.
  static people(species: Section): Section {
    const entries = (species.sections ?? []).flatMap(s => s.entries ?? [])
      .filter(e => BestiaryOrders.peoples.includes(e.id.replace(/^species:/, '')));
    return { id: 'peoples-met', title: 'Peoples met, not born to', intro: ['Peoples a life is not begun among, but who '
      + 'can take up a calling as any other folk can: each comes from somewhere, as the others do.'], entries };
  }
}
