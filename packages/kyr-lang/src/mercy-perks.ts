import * as ohm from 'ohm-js';
import mercy from './Mercy.recipe.json';

// Mercy's perks (OR-6090; the Perk form of Mercy.ohm): what a character may take that changes what they can do, each
// declared once with its tier, its kind, its glyph, the conditions it is offered on and its effects. Read here into
// declarations; a perk written `for each` a catalog domain is expanded by the caller, which knows the catalog
// (MercyPerks.expand, given the domain's elements). Nothing here knows a skill, a weapon or a colour: what each effect
// touches is the setting's to name, and its colour the rules' to infer (PerkForms).
type Node = ohm.Node;
export type PerkKind = 'boost' | 'trade-off' | 'rule' | 'grant' | 'lens';
// A tier is a budget, not a strength (the perk design, perkdesign-1201 §1): a major and above has a glyph.
export type PerkTier = 'micro' | 'minor' | 'major' | 'legendary' | 'legend';
export type PerkVerb = 'teach' | 'prove' | 'grant' | 'reroll' | 'initiative' | 'search' | 'hits' | 'guard' | 'checks'
  | 'saves' | 'quality' | 'harm' | 'threat' | 'armour' | 'unseen' | 'penetration' | 'carry';
// One effect: what it does (its verb), what it touches (a skill, a save, a quality, a kind of weapon or armour, an
// ability granted, a thing carried from the start: its kind, with what varies it, as plate/plus1), and by how much,
// signed (Lower is negative). A natural 1 thrown again touches nothing named.
export interface PerkEffect { verb: PerkVerb; target?: string; by?: number }
export interface PerkCondition {
  kind: 'level' | 'calling' | 'profession' | 'terrain' | 'holding' | 'knowing' | 'quality';
  values: string[]; compare?: '>=' | '<='; n?: number;
}
export interface PerkDeclaration {
  id: string; name: string; tier: PerkTier; kind: PerkKind; glyph?: string; says?: string;
  each?: { domain: string; variable: string };
  // At creation (a life's first perk; by lot, one of them drawn for the life, never the whole list), or when every
  // condition holds (at a level gained); none, never offered.
  offered?: 'creation' | 'lot' | PerkCondition[];
  effects: PerkEffect[]; line: number;
}
export class MercyPerks {
  static readonly kinds: readonly PerkKind[] = ['boost', 'trade-off', 'rule', 'grant', 'lens'];
  static readonly tiers: readonly PerkTier[] = ['micro', 'minor', 'major', 'legendary', 'legend'];
  // Whether a tier wants a glyph of its own, unique among the perks.
  static glyphed(tier: PerkTier): boolean { return this.tiers.indexOf(tier) >= this.tiers.indexOf('major'); }
  private static made?: { grammar: ohm.Grammar; semantics: ohm.Semantics };
  private static get mercy() {
    if (this.made) { return this.made; }
    const grammar = (ohm as unknown as { makeRecipe(recipe: unknown): ohm.Grammar }).makeRecipe(mercy);
    const semantics = grammar.createSemantics().addOperation<unknown>('value', {
      PerkText: MercyPerks.all, PerkDefinition: MercyPerks.definition });
    return this.made = { grammar, semantics };
  }
  // The perks a text declares, in its order; a text that is not perks, or a perk of an unknown kind, says where.
  static read(text: string, file: string): PerkDeclaration[] {
    const { grammar, semantics } = this.mercy, match = grammar.match(text, 'PerkText');
    if (match.failed()) { throw new Error(`${file}: ${match.message ?? 'not Mercy perks'}`); }
    const read = (semantics(match) as unknown as { value(): PerkDeclaration[] }).value();
    for (const p of read) {
      if (!this.kinds.includes(p.kind)) { throw new Error(`${file}:${p.line}: perk ${p.id} has no kind ${p.kind}`); }
      if (!this.tiers.includes(p.tier)) { throw new Error(`${file}:${p.line}: perk ${p.id} has no tier ${p.tier}`); }
    }
    return read;
  }
  // Each perk written `for each` a domain, written once for every element the domain has (its variable replaced in its
  // id, its name, capitalised, and its effects); the rest as they are. A domain the caller does not know says so.
  static expand(perks: PerkDeclaration[], domains: Readonly<Record<string, readonly string[]>>): PerkDeclaration[] {
    return perks.flatMap(p => {
      if (!p.each) { return [p]; }
      const elements = domains[p.each.domain], v = p.each.variable;
      if (!elements) { throw new Error(`perk ${p.id}: no domain ${p.each.domain}`); }
      return elements.map(e => {
        const said = e.replace(/_/g, ' '), id = p.id.replaceAll(v, e);
        const name = p.name.replaceAll(v, said).replace(/^./, c => c.toUpperCase()), rest = { ...p };
        delete rest.each;
        return { ...rest, id, name,
          ...Array.isArray(p.offered) ? { offered: p.offered.map(c => ({ ...c,
            values: c.values.map(value => value.replaceAll(v, e)) })) } : {},
          ...p.says ? { says: p.says.replaceAll(v, said) } : {},
          effects: p.effects.map(f => f.target === v ? { ...f, target: e } : f) };
      });
    });
  }
  private static all(this: void, d: Node): unknown[] {
    return d.children.map(c => (c as Node & { value(): unknown }).value());
  }
  private static definition(this: void, word: Node, head: Node, rest: Node): PerkDeclaration {
    const [name, title, sheet] = head.children as [Node, Node, Node];
    const [each, offer, says, effects] = rest.children as [Node, Node, Node, Node];
    const [tier, kind, glyph] = sheet.children as Node[];
    const e = each.children[0]?.children;
    return { id: name.sourceString, name: JSON.parse(title.sourceString) as string,
      tier: tier!.sourceString as PerkTier,
      kind: kind!.sourceString as PerkKind, line: word.source.getLineAndColumn().lineNum,
      ...glyph!.numChildren ? { glyph: glyph!.children[0]!.children[1]!.sourceString } : {},
      ...e ? { each: { domain: e[2]!.sourceString, variable: e[3]!.sourceString } } : {},
      ...offer.numChildren ? { offered: MercyPerks.offer(offer.children[0]!) } : {},
      ...says.numChildren ? { says: JSON.parse(says.children[0]!.children[1]!.sourceString) as string } : {},
      effects: effects.children[1]!.children.map(MercyPerks.effect) };
  }
  private static offer(offer: Node): 'creation' | 'lot' | PerkCondition[] {
    const alt = offer.children[0]!;
    if (alt.ctorName === 'PerkOffer_creation') { return 'creation'; }
    if (alt.ctorName === 'PerkOffer_lot') { return 'lot'; }
    return alt.children[2]!.asIteration().children.map(c => MercyPerks.condition(c.children[0]!));
  }
  private static condition(c: Node): PerkCondition {
    const kind = c.ctorName.replace('PerkCondition_', '') as PerkCondition['kind'], parts = c.children;
    if (kind === 'level') { return { kind, values: [], compare: parts[1]!.sourceString as '>=', n: Number(parts[2]!.sourceString) }; }
    if (kind === 'quality') {
      return { kind, values: [parts[0]!.sourceString], compare: parts[1]!.sourceString as '>=', n: Number(parts[2]!.sourceString) };
    }
    if (kind === 'holding' || kind === 'knowing') { return { kind, values: [parts[1]!.sourceString] }; }
    return { kind, values: parts[1]!.asIteration().children.map(x => x.sourceString) };
  }
  private static effect(this: void, node: Node): PerkEffect {
    const alt = node.children[0]!, verb = alt.ctorName.replace('PerkEffect_', '') as PerkVerb, parts = alt.children;
    if (verb === 'reroll' || verb === 'unseen') { return { verb }; }
    if (['teach', 'prove', 'grant', 'carry'].includes(verb)) { return { verb, target: parts[1]!.sourceString }; }
    const sign = parts[0]!.sourceString === 'Lower' ? -1 : 1;
    const by = sign * Number(parts.find(p => p.ctorName === 'integer')!.sourceString);
    if (['initiative', 'search', 'armour', 'penetration'].includes(verb)) { return { verb, by }; }
    const target = parts.find((p, i) => i > 0 && p.ctorName === 'term')!.sourceString;
    return { verb, target, by };
  }
}
