import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ModuleParser, type VocabularyContext } from 'kyr-lang';
import { Counted } from '../counted';
import type { Origin, Plane } from './encyclopedia';
import type { Entry, Section } from './model';

// Where the peoples of Imbar come from, as the world holds it (data/imbar/origins.kyr, read by the Kyr parser, never by
// matching its text; the owner, 29 November: "everyone comes from somewhere"): each people's entry says the plane it
// came out of (or, for the catfolk, the time it fell from) and its own legend of its coming, framed as told; each
// plane's entry says the peoples that came out of it. What the world holds is that the legend is told: whether it is
// true is for whoever follows it up (legendPoints: where it leads).
export class EncyclopediaOrigins {
  static read(root: string, vocabulary: VocabularyContext): Origin[] {
    const m = ModuleParser.parseWithin(vocabulary.fork(), readFileSync(join(root, 'data/imbar/origins.kyr'), 'utf8'));
    const named = new Map(m.entities.map(e => [e.id, e.name]));
    const facts = m.initial.filter(c => c.kind === 'assert').map(c => c.call);
    const out = new Map<string, Origin>(), at = EncyclopediaOrigins.at;
    for (const f of facts) {
      if (f.name === 'cameFrom') { at(out, f.args[0]!).plane = f.args[1]!; }
      if (f.name === 'fellFrom') { at(out, f.args[0]!).when = named.get(f.args[1]!) ?? f.args[1]!; }
      if (f.name === 'legendOf') { at(out, f.args[1]!).legend = named.get(f.args[0]!); }
      if (f.name === 'loathes' || f.name === 'disregards') {
        const o = at(out, f.args[0]!);
        o[f.name] = [...o[f.name] ?? [], EncyclopediaOrigins.people(f.args[1]!)];
      }
    }
    return [...out.values()];
  }
  private static people(this: void, a: string): string { return a.replace(/^ancestry_/, ''); }
  // A people's origin as it is gathered, begun where it is first named.
  private static at(this: void, out: Map<string, Origin>, a: string): Origin {
    const id = EncyclopediaOrigins.people(a);
    return out.get(id) ?? out.set(id, { people: id }).get(id)!;
  }
  // Each origin with its people's name and entry, read from the peoples' own entries (an ancestry's, or a species'
  // that is a people: the yuan-ti, the satyrs, the dryads); a people the book has no entry for is left out.
  static named(origins: Origin[], peoples: Section[]): Origin[] {
    const entries = new Map(peoples.flatMap(s => s.entries ?? []).map(e => [e.id.replace(/^(ancestry|species):/, ''), e]));
    return origins.flatMap(o => {
      const e = entries.get(o.people);
      return e ? [{ ...o, name: e.title, ref: e.id }] : [];
    });
  }
  // A people's entries with where each came from, and its legend, after its description's other parts.
  static peoples(s: Section, origins: Origin[], planes: Plane[]): Section {
    const by = new Map(origins.map(o => [o.ref, o]));
    return { ...s, entries: (s.entries ?? []).map(e => {
      const o = by.get(e.id);
      if (!o) { return e; }
      const plane = planes.find(p => p.id === o.plane);
      const whence = o.plane === 'imbar' ? 'Born in Imbar itself, and nowhere else.'
        : plane ? `Out of ${plane.name}.` : o.when ? `From ${o.when}: a when, not a where.` : undefined;
      const parts: [string, string][] = [...whence ? [['Where they come from', whence] as [string, string]] : [],
        ...o.legend ? [['As they tell it', o.legend] as [string, string]] : [], ...EncyclopediaOrigins.feeling(o, origins)];
      return { ...e, parts: [...e.parts ?? [], ...parts],
        ...plane && o.plane !== 'imbar' ? { refs: [...e.refs ?? [], `plane:${plane.id}`] } : {} };
    }) };
  }
  // What a people holds against another, said as a fact and left unexplained (the fishfolk's hatred of the catfolk;
  // the catfolk's manners toward the fishfolk, as toward animals).
  private static feeling(o: Origin, origins: Origin[]): [string, string][] {
    const self = EncyclopediaOrigins.many(o.name ?? o.people);
    return [...(o.loathes ?? []).map((x): [string, string] => ['Whom they hate',
      `${self} hate the ${EncyclopediaOrigins.lower(x, origins)}, viciously. They have never said why.`]),
    ...(o.disregards ?? []).map((x): [string, string] => ['Whom they pass over',
      `${self} treat the ${EncyclopediaOrigins.lower(x, origins)} as they treat animals.`])];
  }
  // A plane's entry with the peoples that came out of it, each a link to its own.
  static planes(s: Section, origins: Origin[]): Section {
    return { ...s, entries: (s.entries ?? []).map((e: Entry) => {
      const from = origins.filter(o => `plane:${o.plane}` === e.id && o.name);
      if (!from.length) { return e; }
      const names = from.map(o => EncyclopediaOrigins.many(o.name!.toLowerCase()));
      const said = `${EncyclopediaOrigins.listed(names).replace(/^./, c => c.toUpperCase())} ${e.id === 'plane:imbar'
        ? 'were born here, and nowhere else' : 'came out of it, as they tell it'}.`;
      return { ...e, parts: [...e.parts ?? [], ['Its peoples', said]],
        refs: [...e.refs ?? [], ...from.map(o => o.ref!)] };
    }) };
  }
  // A people's name as many of them, in lower case, by its id.
  private static lower(id: string, origins: Origin[]): string {
    return EncyclopediaOrigins.many((origins.find(x => x.people === id)?.name ?? id).toLowerCase());
  }
  // A people's name as many of them: the folk, the fae and the kin are many already.
  static many(name: string): string { return /(folk|kin|fae)$/.test(name) ? name : Counted.plural(name); }
  private static listed(xs: string[]): string {
    return xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`;
  }
}
