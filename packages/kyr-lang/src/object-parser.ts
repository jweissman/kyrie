import type * as ohm from 'ohm-js';
import { ModuleGrammar } from './module-grammar';
import type { ThingSpec } from './world-constructs';
import type { Predicate } from './module';

type Node = ohm.Node;
type Field = { field: string; value: unknown };
// The object declarations of the Kyr grammar: an item or thing at a place, on a passage or inside a container,
// perhaps hidden until something is known; a receptacle; a discovery found by searching a place.
export class ObjectParser {
  // ItemDecl = "Item" ident string? "is" ident ItemPlace Concealed? ItemOwner? ItemEnd
  static item(id: Node, name: Node, kind: Node, where: Record<'place' | 'concealed' | 'owner' | 'end', Node>): Field {
    const { place, concealed, owner, end } = where;
    const site = ModuleGrammar.ast(place) as { anchor: string; id: string } | undefined;
    const parts = end.sourceString === '.' ? undefined : ModuleGrammar.ast(end) as Pick<ThingSpec, 'states' | 'changes'>;
    return { field: 'item', value: { id: id.sourceString, kind: kind.sourceString, ...site ? { place: site.id } : {},
      ...parts, ...(site?.anchor === 'inside' ? { inside: true } : {}),
      ...(concealed.children.length ? { hidden: ModuleGrammar.ast(concealed.children[0]!) } : {}),
      ...(owner.children.length ? { owner: ModuleGrammar.ast(owner.children[0]!) } : {}),
      ...(name.children.length ? { name: ModuleGrammar.ast(name.children[0]!) } : {}) } };
  }
  // An item's own states and changes, as a thing's (QTC-A23: a lantern whose little door opens, carried).
  static ItemParts(_open: Node, parts: Node, _close: Node): Pick<ThingSpec, 'states' | 'changes'> {
    const spec = { id: '', name: '', type: 'item', states: [], changes: [] } as ThingSpec;
    for (const part of parts.children) { ObjectParser.thingPart(spec, ModuleGrammar.ast(part) as Field); }
    return { states: spec.states, changes: spec.changes };
  }
  static At(_at: Node, id: Node) { return { anchor: 'at', id: id.sourceString }; }
  // The word an optional clause of a keyword and one word says (`with tess`, `for 12 gold`), if it is there.
  static word(clause: Node): string | undefined { return clause.children[0]?.children[1]?.sourceString; }
  // Who an act is with (its payee) or before (present, OR-8662: `with` but spoken with no one, neither its Speaker nor
  // the one its price is paid to), and its price.
  static along(along: Node, price: Node): { payee?: string; present?: string; gold?: string } {
    const who = this.word(along), before = along.children[0]?.children[0]?.sourceString === 'before';
    return { ...before ? { present: who } : { payee: who }, gold: this.word(price) };
  }
  // A part of a view from up high (ObservationView).
  static View(_view: Node, part: Node) { return ModuleGrammar.ast(part); }
  static view(view: Node) { return view.children.length ? { view: ModuleGrammar.ast(view.children[0]!) } : {}; }
  static ViewSight(_part: Node, bearing: Node, reach: Node, seen: Node) {
    return { part: 'sight', bearing: bearing.sourceString, reach: reach.sourceString, seen: ModuleGrammar.ast(seen) };
  }
  static ViewKnown(_part: Node, name: Node) { return { part: 'known', name: ModuleGrammar.ast(name) }; }
  static ViewWay(_part: Node, way: Node) { return { part: 'way', way: ModuleGrammar.ast(way) }; }
  static ViewBeyond(_part: Node, beyond: Node) { return { part: 'beyond', beyond: ModuleGrammar.ast(beyond) }; }
  static In(_in: Node, id: Node) { return { anchor: 'inside', id: id.sourceString }; }
  // Nowhere: lying in no place, nor inside anything, until something puts it somewhere (a rule, an act, a gift), as a
  // person nowhere is (M19-95: seven adventures had each declared a place of their own called nowhere or offstage).
  static Nowhere(_nowhere: Node): undefined { return undefined; }
  static Concealed(_hidden: Node, _until: Node, fact: Node) { return fact.sourceString; }
  static thing(id: Node, name: Node, where: { site: Node; kind: Node; concealed: Node }, parts: Node): Field {
    const { site, kind, concealed } = where;
    const spec: ThingSpec = { id: id.sourceString, name: ModuleGrammar.ast(name) as string,
      type: kind.children.length ? ModuleGrammar.ast(kind.children[0]!) as string : 'thing',
      site: ModuleGrammar.ast(site) as ThingSpec['site'], states: [], changes: [],
      ...(concealed.children.length ? { hidden: ModuleGrammar.ast(concealed.children[0]!) as string } : {}) };
    for (const part of parts.children) { ObjectParser.thingPart(spec, ModuleGrammar.ast(part) as Field); }
    return { field: 'thing', value: spec };
  }
  // One part of a thing (or of a person, who has states and changes too), joined to it.
  static thingPart(spec: ThingSpec, part: Field) {
    if (part.field === 'state') { spec.states.push(part.value as ThingSpec['states'][number]); }
    else if (part.field === 'change') { spec.changes.push(part.value as ThingSpec['changes'][number]); }
    else if (part.field === 'hurts') { spec.hurts = part.value as ThingSpec['hurts']; }
    else if (part.field === 'guards') { (spec.guards ??= []).push(part.value as string); }
    else if (part.field === 'holds') { spec.holds = true; }
    else if (part.field === 'marvel') { spec.marvel = true; }
    else if (part.field === 'wonder') { spec.wonder = part.value as ThingSpec['wonder']; }
    else if (part.field === 'tries') { spec.tries = [...spec.tries ?? [], ...part.value as string[]]; }
    else if (part.field === 'roles') {
      const { role, when } = part.value as { role: string; when: Predicate };
      (spec.known ??= []).push({ name: role, when });
    }
  }
  // ChangeWhen = "when" Predicate string?: made only while that holds, and what is said of it while it does not.
  static withheld(when: Node): { when: Predicate; why?: string } {
    const [, condition, why] = when.children as [Node, Node, Node];
    return { when: ModuleGrammar.ast(condition) as Predicate,
      ...why.children.length ? { why: ModuleGrammar.ast(why.children[0]!) as string } : {} };
  }
  static HoldsPart(_holds: Node, _dot: Node): Field { return { field: 'holds', value: true }; }
  static MarvelPart(_marvel: Node, _dot: Node): Field { return { field: 'marvel', value: true }; }
  // WonderPart = "Wonder" WonderKind string ".": whence, how rare and what for (WonderKind), and what meeting it tells.
  static WonderPart(_wonder: Node, kind: Node, text: Node, _dot: Node): Field {
    return { field: 'wonder', value: { ...ModuleGrammar.ast(kind) as object, text: ModuleGrammar.ast(text) as string } };
  }
  static WonderKind(from: Node, rarity: Node, why: Node) {
    return { from: from.sourceString, rarity: rarity.sourceString, for: ModuleGrammar.ast(why) as string[] };
  }
  static WonderFor(_for: Node, first: Node, _commas: Node, rest: Node): string[] {
    return [first.sourceString, ...rest.children.map(c => c.sourceString)];
  }
  // FoundBy = "Found" "by" "searching" ident FoundWith? string? "."
  static found(place: Node, skill: Node, text: Node): Field {
    return { field: 'found', value: { place: place.sourceString,
      ...(skill.children.length ? { with: ModuleGrammar.ast(skill.children[0]!) as string } : {}),
      ...(text.children.length ? { text: ModuleGrammar.ast(text.children[0]!) as string } : {}) } };
  }
  static FoundWith(_with: Node, skill: Node) { return skill.sourceString; }
  // A thing on a way, or a line beside it, and the end of the way it is told from, if only one (GTR-08, TTN-18).
  static SiteOn(_on: Node, id: Node, end: Node) {
    return { anchor: 'on', id: id.sourceString, ...end.children.length ? { from: ModuleGrammar.ast(end.children[0]!) } : {} };
  }
  static Beside(_beside: Node, id: Node, end: Node) {
    return { kind: 'beside', id: id.sourceString, ...end.children.length ? { from: ModuleGrammar.ast(end.children[0]!) } : {} };
  }
  static WayEnd(_from: Node, id: Node) { return id.sourceString; }
}
