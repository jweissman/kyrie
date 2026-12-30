import { CharacterFacts } from './character-facts';
import { Identities } from './identities';
import { Traits } from '../ports/traits';
import { Callings } from '../ports/callings';
import { Conditions } from '../ports/conditions';
import type { ItemCatalog } from '../item-catalog';
import type { Creature } from '../creature';
import type { PerkContext } from './perks';
import { Searching } from './searching';

// What one companion brings (see PartyCapabilities.bearing). up: living and acting; skills: brought standing, by
// training, calling, a condition or a thing worn or to hand; aids: what an ordinary thing to hand helps at; unheld:
// what a condition brings though its holder has fallen.
export interface Bearing {
  up: boolean; skills: ReadonlySet<string>; aids: ReadonlySet<string>; unheld: ReadonlySet<string>;
}
// Who in a company can bring a skill to bear: a living, acting member whose background, class or equipped item
// grants it. Each grant is declared on the granting entry in the catalog.
export class PartyCapabilities {
  // Work that requires fine manipulation even for a trained companion.
  private static readonly manual = ['lockwork', 'trapwork', 'mending', 'cooking'];
  static canAttempt(c: Creature, id: string): boolean {
    return !this.manual.includes(id) || !Conditions.breed(c.state.conditions);
  }
  // A member with an eye for searching (Orsino's check taken at 10) finds what would otherwise need a skill.
  static readonly keen = 'perception';
  // How keenly the company watches (Searching.watch).
  static watch(catalog: ItemCatalog, members: readonly Creature[]): number { return Searching.watch(catalog, members); }
  static has(catalog: ItemCatalog, id: string, creatures: Creature[], at: PerkContext = {}): boolean {
    return this.providers(catalog, id, creatures, at).length > 0;
  }
  // Whether this one companion brings the skill: by background, class, an equipped item, a condition or a perk held, or
  // an ordinary thing carried whose use it is (a shovel digs, whoever holds it).
  static brings(catalog: ItemCatalog, id: string, c: Creature, at: PerkContext = {}): boolean {
    return this.skilled(catalog, id, c, at) || (this.up(c) && !!this.aid(catalog, id, c));
  }
  // Whether they bring it as one who knows how: by training, calling, a condition or a magic thing, and not by an
  // ordinary thing in their hands (the owner, 7 November: tools enable tasks; they don't grant expertise).
  static skilled(catalog: ItemCatalog, id: string, c: Creature, at: PerkContext = {}): boolean {
    if (!this.up(c)) { return this.unheld(id, c); }
    if (!this.canAttempt(c, id)) { return false; }
    return this.knows(id, c)
      || this.available(c).some(i => this.lends(catalog, i, id))
      || c.state.conditions.some(s => Conditions.of(s.id)?.grants?.includes(id))
      || (id === this.keen && Searching.finds(c, at));
  }
  // Whether they know it for good, whatever they carry or are under: by training, calling or a trait held.
  static knows(id: string, c: Creature): boolean {
    return this.trained(id, c) || (Callings.of(c.classId ?? '')?.skills ?? []).includes(id);
  }
  // The thing a companion carries that helps them at a skill's checks: an ordinary thing whose use it is, for anyone
  // (pitons, for a climb); a professional's tool, only for one skilled in it (thieves' tools, for a lock).
  static tool(catalog: ItemCatalog, id: string, c: Creature, at: PerkContext = {}): string | undefined {
    if (!this.up(c) || Conditions.breed(c.state.conditions)) { return undefined; }
    const tooled = this.carried(catalog, c).find(i => catalog.get(i.definition).tool?.includes(id));
    return this.aid(catalog, id, c) ?? (tooled && this.skilled(catalog, id, c, at) ? tooled.definition : undefined);
  }
  static providers(catalog: ItemCatalog, id: string, creatures: Creature[], at: PerkContext = {}): Creature[] {
    if (id === this.keen) {
      const searcher = Searching.searcher(creatures, at);
      return searcher && this.brings(catalog, id, searcher, at) ? [searcher] : [];
    }
    const alive = creatures.filter(c => this.up(c) && this.canAttempt(c, id));
    const trained = alive.find(c => this.trained(id, c));
    if (trained) { return [trained]; }
    const specialist = alive.find(c => this.available(c).some(i => this.lends(catalog, i, id))
      || (Callings.of(c.classId ?? '')?.skills ?? []).includes(id)) ?? alive.find(c => this.aid(catalog, id, c));
    if (specialist) { return [specialist]; }
    // A condition can bring a capability while it lasts: whoever holds the lit torch brings light.
    const holder = alive.find(c => c.state.conditions.some(s => Conditions.of(s.id)?.grants?.includes(id)));
    const hung = holder ? undefined : creatures.find(c => this.unheld(id, c));
    return holder ? [holder] : hung ? [hung] : [];
  }
  // What one companion brings, read once for every skill asked of them (CreatureFacts' projection asks each of a
  // country's few hundred actors for each of its capabilities: OR-5000, a full projection's largest share): the skills
  // they bring as one who knows how or by a thing worn or to hand, standing; what an ordinary thing to hand aids; what
  // a condition brings though they have fallen. The keen eye (searching) is asked by `has` and `brings` alone.
  // Each member's bearing beside it, read once for all the capabilities asked of them (OR-5000); none where none is.
  static bearings(catalog: ItemCatalog, members: Creature[], asked: boolean): [Creature, Bearing][] {
    return asked ? members.map(c => [c, this.bearing(catalog, c)]) : [];
  }
  static bearing(catalog: ItemCatalog, c: Creature): Bearing {
    const up = this.up(c), skills = new Set<string>(), aids = new Set<string>(), unheld = new Set<string>();
    for (const s of c.state.conditions) {
      const condition = Conditions.of(s.id);
      for (const id of condition?.grants ?? []) { skills.add(id); if (this.burns(condition, c)) { unheld.add(id); } }
    }
    if (!up) { return { up, skills: new Set(), aids, unheld }; }
    const melded = Conditions.breed(c.state.conditions);
    this.training(catalog, c, skills, melded ? undefined : aids);
    if (melded) {
      for (const skill of this.manual) { skills.delete(skill); }
    }
    return { up, skills, aids, unheld };
  }
  // The skills carried into combat. Conditions can change during a turn and are read at the check itself.
  static training(catalog: ItemCatalog, c: Creature, skills = new Set<string>(), aids?: Set<string>): Set<string> {
    for (const id of [...this.taught(c), ...c.state.skills ?? [], ...Callings.of(c.classId ?? '')?.skills ?? []]) {
      skills.add(id);
    }
    for (const id of this.gifts(c)) { skills.add(id); }
    // What a charm gives, carried or worn (Charm.gives: the Bonfire burns in the dark, OR-7987).
    for (const i of this.available(c)) {
      for (const id of catalog.get(i.definition).charm?.gives ?? []) { skills.add(id); }
    }
    for (const i of this.carried(catalog, c)) {
      const kind = catalog.get(i.definition);
      if (kind.capability) { skills.add(kind.capability); }
      for (const id of kind.aids ?? []) { aids?.add(id); }
    }
    return skills;
  }
  // As `has` and `brings`, by what each brings (see bearing): the same answers, every one of the company read once.
  static hasBy(catalog: ItemCatalog, id: string, bearings: readonly [Creature, Bearing][], at: PerkContext = {})
    : boolean {
    if (id === this.keen) { return this.has(catalog, id, bearings.map(([c]) => c), at); }
    return bearings.some(([, b]) => b.up && (b.skills.has(id) || b.aids.has(id)))
      || bearings.some(([, b]) => b.unheld.has(id));
  }
  static bringsBy(catalog: ItemCatalog, id: string, [c, b]: [Creature, Bearing], at: PerkContext = {}): boolean {
    if (id === this.keen) { return this.brings(catalog, id, c, at); }
    return b.up ? b.skills.has(id) || b.aids.has(id) : b.unheld.has(id);
  }
  // An item that brings a skill: worn, or carried if it is not a thing to wear (a feather that keeps whoever carries it
  // from falling, a playbill that grants what it says; one `is gear granting climbing` had brought nothing).
  // A charm lends what it gives wherever it is about them, worn or in the pack (Charm.gives: the Bonfire's light).
  private static lends(catalog: ItemCatalog, i: { definition: string; equipped?: boolean }, id: string): boolean {
    const kind = catalog.get(i.definition);
    return (kind.capability === id && this.ready(catalog, i)) || !!kind.charm?.gives?.includes(id);
  }
  // An ordinary thing a companion carries whose direct use is the skill's (a ladder, for a climb).
  private static aid(catalog: ItemCatalog, id: string, c: Creature): string | undefined {
    if (Conditions.breed(c.state.conditions)) { return; }
    return this.carried(catalog, c).find(i => catalog.get(i.definition).aids?.includes(id))?.definition;
  }
  // What is to hand: worn, or carried if it is not a thing to wear.
  private static carried(catalog: ItemCatalog, c: Creature): { definition: string; equipped?: boolean }[] {
    return this.available(c).filter(i => this.ready(catalog, i));
  }
  private static available(c: Creature) {
    const items = c.state.inventory ?? [];
    return Conditions.breed(c.state.conditions) ? items.filter(i => !i.equipped) : items;
  }
  private static ready(catalog: ItemCatalog, i: { definition: string; equipped?: boolean }): boolean {
    return !!i.equipped || !catalog.get(i.definition).slot;
  }
  private static up(c: Creature): boolean {
    return c.state.hp > 0 && !c.state.conditions.some(s => Conditions.skips(s.id));
  }
  // Trained in a skill: by background or profession, by having taken it up with a level's development, or by a trait
  // held that brings it (a sign's gift: one born under the Fox goes unseen).
  private static trained(id: string, c: Creature): boolean {
    return this.taught(c).includes(id) || (c.state.skills ?? []).includes(id) || this.gifted(id, c);
  }
  // The skills a member's background and profession teach (Overlays.skills): each the setting has, its skills.
  static taught(c: { backgroundId?: string; professionId?: string }): string[] {
    return [c.backgroundId, c.professionId].flatMap(id => (id && CharacterFacts.given.background(id)?.skills) || []);
  }
  static gifted(id: string, c: Pick<Creature, 'traits'>): boolean { return this.gifts(c).includes(id); }
  // The skills a member's traits bring.
  private static gifts(c: Pick<Creature, 'traits'>): string[] {
    return (c.traits ?? []).flatMap(t => Traits.of(Identities.given.resolve('traits', t))?.skills ?? []);
  }
  // A condition that brings what it grants though its holder cannot act.
  private static unheld(id: string, c: Creature): boolean {
    return c.state.conditions.some(s => {
      const condition = Conditions.of(s.id);
      return this.burns(condition, c) && !!condition?.grants?.includes(id);
    });
  }
  // A conjured light, over whoever has fallen; a torch, in the hand of one who is down and alive.
  private static burns(condition: ReturnType<typeof Conditions.of>, c: Creature): boolean {
    return condition?.unheld === true || condition?.unheld === 'alive' && c.state.hp > 0;
  }
}
