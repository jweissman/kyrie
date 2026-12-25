import { Loadouts } from '../rules/loadouts';
import type { Catalog, Member } from './protocol';
import type { CreationStep } from './creation-flow';
import { CreationPerks } from './creation-perks';

type Row = Catalog['perks'][number];
// A life's loadout at its making (the owner, 25 December; DR-419): of the catalog's loadouts one is drawn for the life,
// by its country, its name and each loadout's id, among those its calling may draw (Loadouts.plain: the simple alone
// for one that wears cloth and nothing else), and asked on the perk's page beside the gifts. It is the life's own: a
// name or a calling changed draws again, and a lot already taken follows the draw.
export class CreationLots {
  // After so many gifts the lot stands, so that a page of three shows it.
  static readonly after = 2;
  static gifts(c: Catalog): Row[] { return c.perks.filter(p => !p.lot); }
  // The gift a life begun at once is given, by its name: never a lot, nor one that begins the life somewhere of its
  // own, which is chosen, not dealt (OR-10895).
  static gift(c: Catalog, m: Member, name: string) {
    const gifts = this.gifts(c).filter(p => !p.begins).map(p => p.id);
    if (gifts.length) { m.perk = CreationPerks.drawn(name, gifts); }
  }
  // The perk asked (CreationPerks.step), among the gifts and the life's lot.
  static step(c: Catalog, m: Member, country: string): CreationStep {
    return CreationPerks.step(this.asked(c, m, country));
  }
  static drawn(c: Catalog, m: Member, country: string): Row | undefined {
    const plain = Loadouts.plain(m.classId);
    const table = c.perks.filter(p => p.lot && (!plain || p.lot === 'simple'));
    const id = Loadouts.drawn(table.map(p => p.id), `${country}|${m.name ?? ''}`);
    return table.find(p => p.id === id);
  }
  // The perks the step asks among: the gifts, and the life's lot among the first of them.
  static asked(c: Catalog, m: Member, country: string): Row[] {
    const gifts = this.gifts(c), lot = this.drawn(c, m, country);
    return lot ? [...gifts.slice(0, this.after), lot, ...gifts.slice(this.after)] : gifts;
  }
  // A lot held that is no longer the life's gives way to the one that is.
  static kept(c: Catalog, m: Member, country: string) {
    const held = c.perks.find(p => p.id === m.perk);
    if (held?.lot) { m.perk = this.drawn(c, m, country)?.id ?? m.perk; }
  }
}
