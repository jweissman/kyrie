import { ModuleWriter, type World } from 'kyr-lang';
import type { CreatureStore } from '../creature-store';
import type { CombatEvent } from '../model';
import { Beside } from './beside';
import type { CampaignDefinition } from './definition';
import { FieldUse } from './field-use';

// Those of a band who gave up their arms, and where.
interface Disarmed { fallen: string[]; place?: string }

// A band overcome without a killing, for good (inhabitants.kyr's overcome: talked round, faced down, paid, yielding,
// quit, held captive, or put to flight for good), is worth what beating it is, the SRD's award, once (OR-10662: only
// the fallen of a fight had been, so that a player who settled a band by words was behind one who killed it). What it
// paid for is kept beside the milestones' marks, the band and each of it: a fight with them afterwards pays nothing
// more (unpaid). Those who yielded where the band left what it had (inhabitants.kyr, sheds) give up their arms there
// too: who, and where, for Spoils to set down.
export class Overcome {
  private static key(id: string): string { return `${id}.overcome`; }
  static award(world: World, definition: CampaignDefinition, seen: Record<string, number>, award: { elapsed: number;
    store: CreatureStore; party: string[]; events: CombatEvent[]; own: boolean }): Disarmed[] {
    const player = definition.actors.find(a => a.player)?.id, disarmed: Disarmed[] = [];
    if (!player || !world.relates('spokenTo')) { return disarmed; }
    for (const band of this.settled(world, player)) {
      const key = this.key(band);
      if (seen[key] !== undefined || !world.test(ModuleWriter.call('overcome', band, player))) { continue; }
      seen[key] = award.elapsed;
      // Quit or put to flight by others elsewhere, it was not the company's doing.
      if (!award.own && !world.test(ModuleWriter.call('tolerates', band, player))) { continue; }
      const { store, party } = award, all = this.members(world, definition, band);
      const standing = all.filter(id => !party.includes(id) && store.has(id) && store.get(id).state.hp > 0);
      for (const id of standing) { seen[this.key(id)] = award.elapsed; }
      // Those who fell to a fight were paid for as it was won, with any worth its author gave the band.
      FieldUse.award(store, party, world, { opponent: standing.length < all.length ? '' : band,
        members: standing, events: award.events });
      if (world.test(ModuleWriter.call('yielded', band, player))) {
        disarmed.push({ fallen: standing, place: world.one('shedAt', band) });
      }
    }
    return disarmed;
  }
  // Its own, and those that would be fought with it where it stands (a chief's wolf goes where the chief does).
  private static members(world: World, definition: CampaignDefinition, band: string): string[] {
    return Beside.members(world, Object.fromEntries(definition.actors.map(a => [a.id, a.members ?? []])), band);
  }
  // Of those a fight left down, the ones not paid for already.
  static unpaid(seen: Record<string, number>, fallen: string[]): string[] {
    return fallen.filter(id => seen[this.key(id)] === undefined);
  }
  private static settled(world: World, player: string): Set<string> {
    const held = world.relates('captured') ? world.related('captured').filter(r => r.args[0] === player) : [];
    return new Set([...[...world.related('tolerates').filter(r => r.args[1] === player), ...world.related('quit'),
      ...world.related('routed')].map(r => r.args[0]!), ...held.map(r => r.args[1]!)]);
  }
}
