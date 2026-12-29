import type { ItemCatalog } from '../item-catalog';
import type { Creature } from '../creature';

// The work that plain things do for whoever carries them (the catalog's `serves`, where it names no kind of thing and
// no skill): each is a capability that a shared rule asks for (passages.kyr's carriesFor), never a flag of a thing's
// own (the owner, 29 December: "they should each have some use in the game"; OR-13536).
export class GearWork {
  static readonly bedding = 'camp_bedding';
  static readonly shelter = 'camp_shelter';
  static readonly whetting = 'blade_whetting';
  // Each, and what a thing that does it is for, as the pack says it (ItemKnown).
  static readonly said: Readonly<Record<string, string>> = { cooking: 'to cook in', [GearWork.bedding]: 'to sleep in at a camp',
    [GearWork.shelter]: 'to camp under', camp_fuel: 'to burn at a cold camp', drinking_water: 'water, to go below with',
    door_fastening: 'to make a door fast while you rest below', loud_call: 'to draw something out by its noise',
    fish_catching: 'to fish with',
    fish_hooking: 'to fish with, on a line', fish_lining: 'a line for a fish hook', [GearWork.whetting]: 'to whet blades at a rest' };
  static readonly all: readonly string[] = Object.keys(GearWork.said);
  static known(work: string): boolean { return this.all.includes(work); }
  static count(catalog: ItemCatalog, company: readonly Creature[], work: string): number {
    return company.flatMap(c => c.state.inventory ?? [])
      .filter(i => catalog.find(i.definition)?.serves?.includes(work)).length;
  }
  // Who of a company sleeps the better in the open for what it carries: all of it under a tent, else one to each
  // bedroll or blanket, the worst hurt first.
  static bedded(catalog: ItemCatalog, company: readonly Creature[]): Creature[] {
    const roofed = this.count(catalog, company, this.shelter) > 0;
    const beds = roofed ? company.length : this.count(catalog, company, this.bedding);
    return [...company].sort((a, b) => a.state.hp / a.base.maxHp - b.state.hp / b.base.maxHp).slice(0, beds);
  }
  // Whose blade a whetstone sharpens: whoever has one in hand that cuts or stabs, close to.
  static readonly edged: ReadonlySet<string> = new Set(['slashing', 'piercing']);
  static bladed(catalog: ItemCatalog, company: readonly Creature[]): Creature[] {
    return !this.count(catalog, company, this.whetting) ? [] : company.filter(c => (c.state.inventory ?? []).some(i => {
      const weapon = i.equipped ? catalog.find(i.definition)?.weapon : undefined;
      return !!weapon && !weapon.missile && this.edged.has(weapon.type);
    }));
  }
}
