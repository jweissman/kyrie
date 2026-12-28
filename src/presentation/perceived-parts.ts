// Layer: the generic player (presentation). Knows no setting; reads the world as the company stands in it.
import { type Entity, type World, EntityIndex, WorldReads } from 'kyr-lang';
import type { Creature } from '../creature';
import type { ItemCatalog } from '../item-catalog';
import { PartyCapabilities } from '../rules/party-capabilities';
import { ReadoutReads } from '../campaign/readout-reads';
import { Equality } from '../equality';
import { KeptParts } from './kept-parts';
import { Presence, type Standing } from './presence';
import type { PlayerSnapshot } from './player-view';

// What the company perceives, part by part (OR-8596): each part kept by what it read of the world (KeptParts) and by
// what else it was worked out of, said in its `from` (the names it labels by, the company's records), and the snapshot
// assembled fresh from them each revision. A whole perception kept by what it read held across none of the golden
// walk's still turns (every turn writes where the company is, the clock and what it knows), though most of its parts
// read none of that.
export class PerceivedParts {
  // Every perception assembled from its parts is also worked out whole, with nothing kept, and compared: each one
  // that differs is counted, by the fields that differ (a walk's census of it: scripts/performance/perceive-oracle.ts).
  static oracle = false;
  static readonly compared = { perceptions: 0, differed: [] as string[] };
  static whole(parts: PlayerSnapshot, read: () => PlayerSnapshot): void {
    const keeping = { parts: KeptParts.keeping, readout: ReadoutReads.keeping };
    KeptParts.keeping = false; ReadoutReads.keeping = false;
    try {
      const whole: Record<string, unknown> = { ...WorldReads.apart(read).value }, at = this.compared;
      const assembled: Record<string, unknown> = { ...parts };
      at.perceptions++;
      const differ = Object.keys({ ...whole, ...assembled }).filter(k => !Equality.deep(whole[k], assembled[k]));
      if (differ.length) { at.differed.push(differ.join(',')); }
    } finally { KeptParts.keeping = keeping.parts; ReadoutReads.keeping = keeping.readout; }
  }
  // What is sensed where the company stands (Presence.sensed), kept by where and how it stands.
  static sensed(s: Standing): PlayerSnapshot['observations'] {
    const key = `sensed\u0000${s.actor}\u0000${s.location?.id ?? ''}\u0000${s.perceiving}\u0000${s.dark}`
      + (s.fallen ? `\u0000${s.fallen}` : '');
    return KeptParts.of(s.world, key, '', () => Presence.sensed(s));
  }
  // What the company carries and can do, by its members' records (replaced whenever one changes: CreatureStore, said
  // with the catalog they are read with by records) and what it is capable of.
  static carried(world: World, at: { actor: string; entities: Entity[]; catalog: ItemCatalog; from: string },
    party: readonly Creature[]):
    Pick<PlayerSnapshot, 'items' | 'capabilities'> {
    const { actor, catalog } = at;
    return KeptParts.of(world, `carried\u0000${actor}`, at.from, () => ({
      items: party.flatMap(c => (c.state.inventory ?? []).map(i => {
        const d = catalog.get(i.definition);
        return { id: i.id, name: d.name, description: d.description, owner: c.name, equipped: !!i.equipped,
          ...(d.slot ? { slot: d.slot } : {}), effects: [d.use ?? d.description] };
      })),
      capabilities: this.about(world, 'capable', actor, at.entities).map(e => ({ name: e.name,
        providers: PartyCapabilities.providers(catalog, e.id, [...party])
          .map(c => `${c.name} (${c.raceId} ${c.classId})`) })) }));
  }
  // The company's members as the page shows them, by their records.
  static members<T>(world: World, from: string, read: () => T): T { return KeptParts.of(world, 'members', from, read); }
  // Who the company is, its members' records, and the catalog and installs they are read with, as words.
  static records(catalog: ItemCatalog, installs: number, ids: readonly string[], party: readonly Creature[]): string {
    return [KeptParts.token(catalog), installs, ids.join(','), ...party.map(c => KeptParts.token(c))].join(':');
  }
  // The entities a relation holds between the actor and, in the module's order.
  static about(world: World, relation: string, actor: string, entities: Entity[]): Entity[] {
    return EntityIndex.of(entities).ordered(world.related(relation, actor).map(r => r.args[1]!));
  }
}
