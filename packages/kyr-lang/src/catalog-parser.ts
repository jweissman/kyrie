import type * as ohm from 'ohm-js';
import { ModuleGrammar } from './module-grammar';
import { type KindsMade, type LocalCallingSpec, type LocalKindSpec, type LocalPeopleSpec, type LocalSpeciesSpec,
  type VocabularyContext } from './vocabulary';
import type { Entity, Module } from './module';

type Node = ohm.Node;
type Field = { field: string; value: unknown };
// A module's own kinds of thing and of creature:
//   Kind dreg_ox "a little ox of dreg" is treasure worth 2 weighing 1.
//   Kind bone_knife "a bone knife" like dagger worth 1.
//   Kind oath_tablet "an oath-tablet" like old_glossary granting oath.
//   Kind day_tonic "a day tonic" is consumable worth 3 using "Heal (2d4) health to ally.".
//   Species hall_dog "the hall dog" like cave_hound tame living in hall.
//   People android "Android" playable { Raise intelligence by 1. Grant humanoid. Take up commoner. }
//   Calling engineer "Engineer" like commoner playable { Raise intelligence by 1. At level 2 Teach second_wind. }
// Read before anything else the module declares, so its items and people may be of them wherever they are written.
export class CatalogParser {
  static LocalKind(_k: Node, id: Node, name: Node, body: Node): Field {
    return { field: 'localkind', value: { id: id.sourceString, name: ModuleGrammar.ast(name) as string,
      ...ModuleGrammar.ast(body) as object } as LocalKindSpec };
  }
  static KindBody(base: Node, parts: Node, _dot: Node) {
    return Object.assign({ base: ModuleGrammar.ast(base) as LocalKindSpec['base'] },
      ...parts.children.map(part => ModuleGrammar.ast(part) as object)) as Partial<LocalKindSpec>;
  }
  static KindIs(_is: Node, category: Node) { return { category: category.sourceString }; }
  static KindLike(_like: Node, kind: Node) { return { like: kind.sourceString }; }
  static Worth(_w: Node, n: Node) { return { worth: Number(n.sourceString) }; }
  static Weighing(_w: Node, n: Node) { return { mass: Number(n.sourceString) }; }
  static Described(_d: Node, text: Node) { return { description: ModuleGrammar.ast(text) as string }; }
  static Granting(_g: Node, skill: Node) { return { grants: skill.sourceString }; }
  // What reading one teaches (`Kind playbill "a playbill" is document teaching bill_read`): an item read where it is
  // carried, not an action offered everywhere (Quittance's pm 10, QTC-A26).
  static Teaching(_t: Node, fact: Node) { return { teaches: fact.sourceString }; }
  // Where it is worn (`Kind dirge_bell "a dirge bell" like holy_symbol worn as charm`): a thing of the module's own an
  // author would have put on, and what it grants granted while it is (see PartyCapabilities).
  static Worn(_w: Node, _as: Node, slot: Node) { return { slot: slot.sourceString }; }
  // What using one does, in the effect language (`Kind day_tonic "a day tonic" is consumable using "Heal (2d4) health
  // to ally."`): used up on whoever it is used on, by the shared rules' use_item (OB-07).
  static Using(_u: Node, effect: Node) { return { use: ModuleGrammar.ast(effect) as string }; }
  static LocalSpecies(_s: Node, id: Node, name: Node, body: Node): Field {
    return { field: 'localspecies', value: { id: id.sourceString, name: ModuleGrammar.ast(name) as string,
      ...ModuleGrammar.ast(body) as object } as LocalSpeciesSpec };
  }
  static SpeciesBody(_like: Node, like: Node, parts: Node, _dot: Node) {
    return Object.assign({ like: like.sourceString },
      ...parts.children.map(part => ModuleGrammar.ast(part) as object)) as Partial<LocalSpeciesSpec>;
  }
  static Tame(_t: Node) { return { temperament: 'tame' }; }
  static Temperament(_t: Node, id: Node) { return { temperament: id.sourceString }; }
  static Living(_l: Node, _in: Node, list: Node) {
    return { habitats: list.asIteration().children.map(c => c.sourceString) };
  }
  // A people of its own (OR-8713): its head, then each statement of its body joined into one record.
  static LocalPeople(_p: Node, id: Node, name: Node, body: Node): Field {
    return { field: 'localpeople', value: { id: id.sourceString, name: ModuleGrammar.ast(name) as string,
      ...ModuleGrammar.ast(body) as object } as LocalPeopleSpec };
  }
  static PeopleBody(heads: Node, _o: Node, parts: Node, _c: Node) {
    const spec: Omit<LocalPeopleSpec, 'id' | 'name'> = { qualities: {}, grants: [], teaches: [], callings: [], never: [] };
    for (const h of heads.children) { Object.assign(spec, ModuleGrammar.ast(h)); }
    for (const part of parts.children) {
      const alt = part.children[0]!, kind = alt.ctorName.replace('PeoplePart_', ''), list = CatalogParser.ids(alt);
      if (kind === 'quality') {
        const by = Number(alt.children[3]!.sourceString) * (alt.children[0]!.sourceString === 'Lower' ? -1 : 1);
        for (const q of list) { spec.qualities[q] = (spec.qualities[q] ?? 0) + by; }
      } else {
        spec[({ grant: 'grants', teach: 'teaches', take: 'callings', never: 'never' } as const)[kind]!].push(...list);
      }
    }
    return spec;
  }
  // A calling of its own (OR-8713): the one it is like and its head, then each statement of its body.
  static LocalCalling(_c: Node, id: Node, name: Node, body: Node): Field {
    return { field: 'localcalling', value: { id: id.sourceString, name: ModuleGrammar.ast(name) as string,
      ...ModuleGrammar.ast(body) as object } as LocalCallingSpec };
  }
  static CallingBody(like: Node, heads: Node, parts: Node) {
    const spec: Omit<LocalCallingSpec, 'id' | 'name'> = { like: like.children[1]!.sourceString, qualities: {},
      teaches: [], levels: [] };
    for (const h of heads.children) { Object.assign(spec, ModuleGrammar.ast(h)); }
    for (const part of parts.children[1]!.children) {
      const alt = part.children[0]!, kind = alt.ctorName.replace('CallingPart_', ''), list = CatalogParser.ids(alt);
      if (kind === 'quality') {
        const by = Number(alt.children[3]!.sourceString) * (alt.children[0]!.sourceString === 'Lower' ? -1 : 1);
        for (const q of list) { spec.qualities[q] = (spec.qualities[q] ?? 0) + by; }
      } else if (kind === 'at') {
        spec.levels.push({ level: Number(alt.children[2]!.sourceString), teaches: list });
      } else { spec.teaches.push(...list); }
    }
    return spec;
  }
  static Playable(_p: Node) { return { playable: true }; }
  static From(_f: Node, id: Node) { return { homeland: id.sourceString }; }
  static Named(_n: Node, _a: Node, id: Node) { return { nameGroup: id.sourceString }; }
  private static ids(alt: Node): string[] {
    const list = alt.children.find(c => c.ctorName === 'NonemptyListOf')!;
    return list.asIteration().children.map(c => c.sourceString);
  }
  static readonly actions = {
    LocalKind: CatalogParser.LocalKind, KindBody: CatalogParser.KindBody, SpeciesBody: CatalogParser.SpeciesBody,
    KindBase_is: CatalogParser.KindIs, KindBase_like: CatalogParser.KindLike,
    KindPart_worth: CatalogParser.Worth, KindPart_weighing: CatalogParser.Weighing,
    KindPart_described: CatalogParser.Described, KindPart_granting: CatalogParser.Granting,
    KindPart_teaching: CatalogParser.Teaching, KindPart_worn: CatalogParser.Worn, KindPart_using: CatalogParser.Using,
    LocalSpecies: CatalogParser.LocalSpecies,
    SpeciesPart_tame: CatalogParser.Tame, SpeciesPart_temperament: CatalogParser.Temperament,
    SpeciesPart_described: CatalogParser.Described, SpeciesPart_living: CatalogParser.Living,
    LocalPeople: CatalogParser.LocalPeople, PeopleBody: CatalogParser.PeopleBody,
    PeopleHead_playable: CatalogParser.Playable, PeopleHead_from: CatalogParser.From,
    PeopleHead_named: CatalogParser.Named, PeopleHead_described: CatalogParser.Described,
    LocalCalling: CatalogParser.LocalCalling, CallingBody: CatalogParser.CallingBody,
    CallingHead_playable: CatalogParser.Playable, CallingHead_described: CatalogParser.Described,
  };
  // Whether a declaration's field is one of the module's own kinds (a Kind, a Species, a People, a Calling), declared
  // before the rest.
  static own(field: string): boolean {
    return ['localkind', 'localspecies', 'localpeople', 'localcalling'].includes(field);
  }
  // The module's own kinds, made and joined to the catalogs, from the declarations that make them.
  static declare(context: VocabularyContext, module: Module, fields: Field[],
    located: (i: number, run: () => void) => void) {
    const catalog: KindsMade = {}, taught: [string, string][] = [];
    const capabilities = new Set(fields.filter(f => f.field === 'entity' && (f.value as Entity).type === 'capability')
      .map(f => (f.value as Entity).id));
    fields.forEach(({ field, value }, i) => located(i, () => {
      if (field === 'localkind') {
        const spec = value as LocalKindSpec;
        (catalog.items ??= {})[spec.id] = context.item(module.id, spec, capabilities);
        if (spec.teaches) { taught.push([spec.id, spec.teaches]); }
      } else if (field === 'localspecies') {
        const spec = value as LocalSpeciesSpec;
        (catalog.species ??= {})[spec.id] = context.species(module.id, spec);
      } else if (field === 'localpeople') {
        const spec = value as LocalPeopleSpec;
        (catalog.peoples ??= {})[spec.id] = context.people(module.id, spec);
      } else if (field === 'localcalling') {
        const spec = value as LocalCallingSpec;
        (catalog.callings ??= {})[spec.id] = context.calling(module.id, spec);
      }
    }));
    if (!catalog.items && !catalog.species && !catalog.peoples && !catalog.callings) { return; }
    context.install(catalog);
    module.catalog = catalog;
    // A kind declared here is a kind of thing in this world whether or not any of it is placed yet; what it weighs
    // is a fact of the world, for rules to read (see belongings.kyr).
    for (const [id, item] of Object.entries(catalog.items ?? {})) {
      if (!module.entities.some(e => e.id === id)) { module.entities.push({ id, type: 'itemkind', name: item.name }); }
      if (item.mass !== undefined) {
        module.initial.push({ kind: 'set', call: { kind: 'call', name: 'mass', args: [id] },
          value: { kind: 'number', value: item.mass } });
      }
    }
    for (const [kind, fact] of taught) {
      module.initial.push({ kind: 'assert', call: { kind: 'call', name: 'kindTeaches', args: [kind, fact] } });
    }
  }
}
