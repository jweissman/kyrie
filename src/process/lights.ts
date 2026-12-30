import { type Operator, ModuleWriter, type World } from 'kyr-lang';
import type { CampaignView } from '../campaign-view';
import { Content } from '../content';
import { Conditions } from '../ports/conditions';
import { AbilityIndex } from '../rules/ability-index';
import { Lasting } from '../rules/lasting';
import { Companions } from './companions';
import { ProcessMemo } from './process-memo';
import type { Ware } from './sellers';

type From = Pick<CampaignView, 'world' | 'module' | 'playerActor'>;
// What a company has to see by, and who sells it: as the world has it. Where it knows it to be dark is the player's
// (CompanyLight), and whether the dark stands in the way of an undertaking the record's (Recourses.light).
export class Lights {
  // The kinds of thing that light, for a company that carries none and has none going, nor one awake with a spell of
  // light ready; none for one that has, or where there is no such thing. In the sun over the old workings, a caster of
  // Light beside him, s12's cleric had been told that he had nothing to see by, and sent to buy a candle (OR-12987).
  // A flame, a light-bearing charm, or a lamp and its fuel in any two packs. Ownership and membership are read by
  // owner: the price or stock of a shop can change with no light in hand gained or lost.
  static wanted({ world: w, module, playerActor: party }: From): ReadonlySet<string> | undefined {
    if (!party || !w.relates('lightsUp') || !w.relates('ownedItem')
      || ProcessMemo.carried({ world: w, module }, `${party}|light in hand`, () => this.carried(w, party))) {
      return undefined;
    }
    return new Set(w.related('lightsUp').map(r => r.args[0]!));
  }
  // Whether any of a company has a light going.
  static burning({ world: w, playerActor: party }: Pick<From, 'world' | 'playerActor'>): boolean {
    return !!party && w.relates('brings')
      && w.relatedTo('memberOf', party).some(m => w.test(ModuleWriter.call('brings', m.args[0]!, 'light')));
  }
  static unlit(w: World, place: string): boolean { return w.test(ModuleWriter.call('unlit', place)); }
  // Everyone who sells one of those kinds. (A kind of the catalog is kept on a shelf; a good of the module's own,
  // sold.)
  static sold({ world: w, module }: From, kinds: ReadonlySet<string>): Ware[] {
    const sold = [...module.initial.flatMap(c => (c.kind === 'set' && c.call.name === 'shelf' ? [c.call] : [])),
      ...w.relates('sells') ? w.related('sells') : []];
    return sold.filter(({ args }) => kinds.has(args[1]!)).map(({ args }) => ({ seller: args[0]!, kind: args[1]! }));
  }
  // The act on offer in which one of those kinds is had of somebody.
  static bought(offered: readonly Operator[], who: string, kinds: ReadonlySet<string>): string | undefined {
    return offered.map(o => ({ id: o.id, of: Object.values(o.bindings ?? {}) }))
      .find(({ of }) => of.includes(who) && of.some(id => kinds.has(id)))?.id;
  }
  // Of one who sells a light, at these prices, the kind to be had first where a lamp is within the company's means:
  // the oil for a lamp it carries, or a lamp that they sell the oil for too, the two for a quarter of the purse at most
  // (OR-13802). A lamp's oil burns six hours to a torch's one, and a warrior with two hundred coin was led to one
  // torch before each trip, and turned home for want of a light after an hour of it.
  static best({ world: w, playerActor: party }: From, price: (kind: string) => number | undefined): string | undefined {
    if (!party || !w.relates('burns')) { return undefined; }
    const held = this.held(w, party), purse = Companions.purse(w, party);
    const lamps = w.related('burns').map(({ args: [lamp, oil] }) => ({ lamp: lamp!, oil: oil! }));
    const oil = lamps.find(l => held.has(l.lamp) && price(l.oil) !== undefined)?.oil;
    const costs = lamps.map(l => ({ lamp: l.lamp,
      cost: (price(l.lamp) ?? Infinity) + (held.has(l.oil) ? 0 : price(l.oil) ?? Infinity) }));
    return oil ?? costs.filter(l => l.cost * 4 <= purse).toSorted((a, b) => a.cost - b.cost)[0]?.lamp;
  }
  private static held(w: World, party: string): Set<string> {
    return new Set(w.relatedTo('memberOf', party).flatMap(m => w.relatedTo('ownedItem', m.args[0]!))
      .flatMap(i => w.one('itemKind', i.args[0]!) ?? []));
  }
  // Whether a spell is one of light: one that lays what grants it.
  static shines(spell: string): boolean {
    return !!AbilityIndex.find(Content.abilities, spell)?.effects.some(e => e.kind === 'apply'
      && !!Conditions.of(e.status)?.grants?.includes('light'));
  }
  // How many watches a spell of light burns for its caster, the longest of what it lays that grants light: rounds cast
  // out of a fight come to the watch they end in, a hundred to each (Effects.condition).
  static burns(spell: string, castingLevel: number): number {
    let most = 0;
    for (const e of AbilityIndex.find(Content.abilities, spell)?.effects ?? []) {
      if (e.kind !== 'apply' || !Conditions.of(e.status)?.grants?.includes('light')) { continue; }
      const lasts = Lasting.at(e.duration, castingLevel);
      most = Math.max(most, e.clock === 'world-time' ? lasts : Math.ceil(lasts / 100));
    }
    return most;
  }
  private static conjures(w: World, member: string): boolean {
    return w.relates('canCast') && w.relates('awake') && w.test(ModuleWriter.call('awake', member))
      && w.related('canCast', member).some(r => this.shines(r.args[1]!));
  }
  private static carried(w: World, party: string): boolean {
    const kinds = new Set<string>();
    for (const member of w.relatedTo('memberOf', party)) {
      const id = member.args[0]!;
      if (w.relates('brings') && w.test(ModuleWriter.call('brings', id, 'light'))) { return true; }
      if (this.conjures(w, id)) { return true; }
      for (const item of w.relatedTo('ownedItem', id)) {
        const kind = w.one('itemKind', item.args[0]!);
        if (!kind) { continue; }
        if (w.related('lightsUp', kind).length) { return true; }
        kinds.add(kind);
      }
    }
    return w.relates('burns') && w.related('burns').some(b => kinds.has(b.args[0]!) && kinds.has(b.args[1]!));
  }
}
