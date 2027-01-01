import type { ItemCatalog } from '../item-catalog';
import { Conditions as ConditionSense } from '../ports/conditions';
import type { Act, Screen } from './screen-types';

// What a thing carried is kept for, when its use is not offered now: a salve when none of the company needs it, a
// flask of fire outside a fight (PT-18: moss that "binds a wound better than linen" could not be used, and nothing
// said why).
export class ItemUses {
  static readonly using = /^(use_item|light_item|light_lamp)\(/;
  // A light made only where the dark is near (the lead's call, 10 December): in the dark, in the evening or by night,
  // or a way from here going down under the ground, or anywhere at a site (a barrow's forecourt, before going in); by
  // day on a green, a torch lit had been two rows of its own. Held in the pack, under the torch, for every client
  // (Doable.inPack: the runner had offered it at the place, the page in its pack alone: test/focus-parity), and off
  // the place's pages (PlaceQuestion).
  static readonly lights = /^(light_item|light_lamp)\(/;
  static unlit(command: string | undefined, screen: Screen): boolean {
    return this.lights.test(command ?? '') && !this.dim(screen);
  }
  static dim(screen: Screen): boolean {
    return !!screen.dark || ['evening', 'night'].includes(screen.expedition.daylight) || !!screen.place.underground
      || screen.exits.some(e => !!e.destination.underground) || screen.path.some(p => p.kind === 'site');
  }
  // A lamp with nothing to burn says so, by what the company carries (CL-62: a lantern bought with no oil sat in the
  // pack as if it were a light, and only the torch and the candles were offered).
  static kept(catalog: ItemCatalog, kind: string, acts: Act[], carried: ReadonlySet<string> = new Set()):
    string | undefined {
    if (acts.flatMap(a => [a, ...a.children ?? []]).some(a => a.command && this.using.test(a.command))) {
      return undefined;
    }
    const fuel = catalog.get(kind).fuel;
    if (fuel) {
      return carried.has(fuel) ? undefined
        : `for light · burns ${this.burnt(catalog, fuel)}, none to spare`;
    }
    const use = catalog.use(kind);
    if (!use) { return undefined; }
    if (use.effects.every(e => /enem/.test(e.target))) { return 'for a fight · thrown at a foe'; }
    const cures = use.effects.flatMap(e => e.kind === 'remove' ? [ConditionSense.name(e.status).toLowerCase()] : []);
    const states = [...cures, ...use.effects.some(e => e.kind === 'heal') ? ['hurt'] : []];
    return states.length ? `for one who is ${states.join(' or ')} · none of you is now` : undefined;
  }
  // What a kind of lamp burns, if it is one (the catalog's fuel), by its bare kind.
  static fuel(catalog: ItemCatalog, kind: string): string | undefined { return catalog.find(kind)?.fuel; }
  // What is in a flask of it: "lamp oil".
  static burnt(catalog: ItemCatalog, fuel: string): string {
    return catalog.get(fuel).name.replace(/^flask of /i, '').toLowerCase();
  }
  // The kinds the company carries, among them a lamp's fuel.
  static carried(members: { state: { inventory?: { definition: string }[] } }[]): Set<string> {
    return new Set(members.flatMap(c => (c.state.inventory ?? []).map(i => i.definition)));
  }
  // Whether the company carries a lamp with nothing to burn in it: no light to spare, and the provisions say so
  // (CL-62).
  static dry(items: readonly { kind: string; fuel?: string }[]): boolean {
    return items.some(i => !!i.fuel && !items.some(j => j.kind === i.fuel));
  }
  // Whether what using a thing does heals, or lifts something.
  static mends(ability: { effects: { kind: string }[] } | undefined): boolean {
    return !!ability?.effects.some(e => e.kind === 'heal' || e.kind === 'remove');
  }
  // What a thing offered is for, where it is offered (bought, gathered, taken) and has a use: a herb or a salve says
  // what it mends there, as it does in the pack, in place of the act's own general words (OR-6188: willow bark sold
  // and gathered said nothing of a fever). offers: the acts that offer a thing, by the parameter that names it.
  static readonly offers: Readonly<Record<string, string>> = { buy_item: 'find', gather: 'find', take_item: 'find',
    take_out: 'find' };
  static offered(schema: string, b: Record<string, string>,
    at: { catalog: ItemCatalog; world?: { one(name: string, first: string): string | undefined } }):
    string | undefined {
    const ware = this.offers[schema] ? b[this.offers[schema]] : undefined;
    const kind = ware ? at.world?.one('itemKind', ware) : undefined;
    const known = kind && at.catalog.find(kind);
    return known && at.catalog.use(kind) ? known.description : undefined;
  }
}
