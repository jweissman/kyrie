import { GearWork } from '../rules/gear-work';
import type { ItemCatalog, ItemDefinition } from '../item-catalog';
import { Abilities } from '../ports/abilities';
import { Conditions as ConditionSense } from '../ports/conditions';
import { MechanicsText } from './mechanics-text';
import { Words } from './words';

// What a thing is known to be for, from the catalog's own facts (a weapon's kind, a tool's trade, what a use does,
// where it is worn), said short beside its name: "scythe" alone in a house had left the owner asking whether it was
// hers, the house's or her work's (the owner, 6 December; OR-7709). Never a meter, and only what the engine knows:
// a kind with no such fact says nothing, and is counted (test/features/world/things-say-their-use.pin.test.ts).
export class ItemKnown {
  static use(catalog: ItemCatalog, kind: string): string | undefined {
    const item = catalog.find(kind) ?? catalog.find(kind.split('__').pop()!);
    if (!item) { return undefined; }
    if (item.weapon) {
      const what = Words.article(item.weapon.kind ?? 'weapon');
      return `${what}, for ${item.weapon.missile ? 'shooting' : 'fighting'}`;
    }
    if (item.category === 'armor') { return 'armour, worn in a fight'; }
    if (item.fuel) { return `a light; it burns ${catalog.get(item.fuel).name.replace(/^flask of /i, '').toLowerCase()}`; }
    if (item.tool?.length) { return `a tool of ${item.tool.join(' and ')}`; }
    if (item.aids?.length) { return `for ${item.aids.join(' and ')}`; }
    // What it does the work of (flint and steel: "serves for flame"), by that thing's name where it is one.
    const work = item.serves?.find(s => GearWork.known(s)), used = this.used(catalog, kind);
    if (work) { return `${GearWork.said[work]}${used ? `; ${used}` : ''}`; }
    if (item.serves?.length) {
      return `serves for ${item.serves.map(s => catalog.find(s)?.name.toLowerCase() ?? s).join(' and ')}`;
    }
    // What lets its bearer carry more (a backpack, a mule's panniers), by how much.
    if (item.carries) { return `carries ${item.carries} more`; }
    if (used) { return used; }
    if (item.slot && (item.modifiers || item.hooks || item.capability || item.ability || item.charm)) {
      return this.worn(item);
    }
    return item.category === 'treasure' ? 'treasure, for selling' : undefined;
  }
  // A thing as its page describes it; and a black card, which is a bargain, with what it gives and what it takes,
  // which hold while it is carried, worn or not (OR-11207: they were said at the making of a life and never again, and
  // a card taken off went on taking its price with nothing to say so).
  static described({ description = '', charm }: Pick<ItemDefinition, 'description' | 'charm'>): string {
    const told = charm?.black ? charm.told : undefined;
    return told ? `${description} What it gives, worn or only carried: ${told.perk} What it takes: ${
      told.price.join(' ')} Both end once it is given away or put down.` : description;
  }
  // A thing of power that is worn, by what it does for whoever has it on ("worn: Strength +2"), where that is short
  // enough to stand beside its name and has no throw of dice in it; a card's bargain is its own page's to tell
  // (described).
  static readonly short = 40;
  private static worn({ modifiers, charm }: ItemDefinition): string {
    const does = modifiers && !charm ? MechanicsText.modifiers(modifiers).join(', ') : '';
    return does && does.length <= this.short && !does.includes('(') ? `worn: ${does}` : 'worn for its virtue';
  }
  private static often(charges = 1): string { return charges > 1 ? `up to ${charges} times` : 'once'; }
  private static used(catalog: ItemCatalog, kind: string): string | undefined {
    const use = catalog.use(kind);
    if (!use) { return undefined; }
    // A wand and a scroll by the spell, and how often: "used against a foe" had been all that was said of one at 250
    // coin.
    const spell = use.effects.flatMap(e => e.kind === 'cast' ? [Abilities.of(e.ability)?.name ?? []].flat() : [])[0];
    if (spell) { return `casts ${spell}, ${this.often(catalog.find(kind)?.charges)}`; }
    if (use.effects.some(e => e.kind === 'apply' && /lit$/.test(e.status))) { return 'a light, burned in the using'; }
    if (use.effects.length && use.effects.every(e => /enem/.test(e.target))) { return 'used against a foe'; }
    const cures = use.effects.flatMap(e => e.kind === 'remove' ? [ConditionSense.name(e.status).toLowerCase()] : []);
    if (use.effects.some(e => e.kind === 'heal')) { return 'for wounds'; }
    return cures.length ? `against ${cures.join(' or ')}` : 'spent in the using';
  }
}
