import { Callings } from '../ports/callings';
import { Traits } from '../ports/traits';
import type { ItemKind } from './catalog-schema';

// What tells a thing by its kind (the item catalog), as far as a loadout asks.
interface Things { find(kind: string): Pick<ItemKind, 'armor' | 'slot'> | undefined }
// The loadouts (the owner, 25 December: "a set of perks around starting equipment … we should name each one … we
// should also roll on a table; and certain classes should always get simple gear: monks, mages"; DR-415): each a perk
// of data/rules/perks.mercy offered at creation by lot, whose effects are the things a life that takes it carries from
// the start (LoadoutGear). One is drawn for a life, keyed by who it is, among those its calling may draw.
export class Loadouts {
  // Every loadout, in the order the perks are written.
  static all(): string[] {
    return Object.entries(Traits.table()).flatMap(([id, t]) => (t.perk?.offered === 'lot' ? [id] : []));
  }
  // The things a perk carries.
  static of(perk: string | undefined): string[] { return (perk && Traits.of(perk)?.carries) || []; }
  // Whether a loadout is simple gear: no armour in it heavier than cloth, and no shield. Read from the things, never
  // written.
  static simple(things: Things, perk: string): boolean {
    return this.of(perk).map(kind => things.find(kind)).every(thing => thing?.slot !== 'shield'
      && (thing?.armor?.type ?? 'cloth') === 'cloth');
  }
  // Whether a calling draws among the simple alone: one whose own armour is cloth and nothing else (a mage, a monk).
  static plain(classId: string | undefined): boolean {
    const armor = classId ? Callings.of(classId)?.armor ?? [] : [];
    return armor.length > 0 && armor.every(a => a === 'cloth');
  }
  // The loadouts a calling may draw: every one, or the simple alone.
  static table(things: Things, classId: string | undefined): string[] {
    return this.all().filter(id => !this.plain(classId) || this.simple(things, id));
  }
  // The one drawn of a table for a life, by its key and each loadout's id, never by the order they are written in.
  static drawn(table: readonly string[], key: string): string | undefined {
    return [...table].sort((a, b) => this.hash(`${key}|${a}`) - this.hash(`${key}|${b}`) || (a < b ? -1 : 1))[0];
  }
  private static hash(s: string): number { return [...s].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7); }
}
