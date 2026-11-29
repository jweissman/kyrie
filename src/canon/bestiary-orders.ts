import { Canon } from './canon';

// The monster manual's nine orders (the owner, 29 November, with assets/emblems-monsters.png): Aberration, Beast,
// Celestial, Construct, Demon, Dragon, Elemental, Fey, Spirit/Undead. A kind is of the order its type is; a giant is
// no order but a size (see variations.json's giant), and Orsino's three giants are of the orders they are made of. A
// people (a sentient kind that can carry a calling) is no monster: its page is under Planes, with the ancestries.
export class BestiaryOrders {
  static readonly orders = ['Aberration', 'Beast', 'Celestial', 'Construct', 'Demon', 'Dragon', 'Elemental', 'Fey',
    'Spirit/Undead', 'People'] as const;
  private static readonly byType: Record<string, string> = { aberration: 'Aberration', beast: 'Beast',
    celestial: 'Celestial', construct: 'Construct', demon: 'Demon', dragon: 'Dragon', elemental: 'Elemental',
    fey: 'Fey', undead: 'Spirit/Undead', spirit: 'Spirit/Undead', humanoid: 'People' };
  static of(id: string): string {
    const s = Canon.creature(id);
    return this.byType[s.type ?? ''] ?? (s.kind === 'spirit' ? 'Spirit/Undead' : 'Beast');
  }
}
