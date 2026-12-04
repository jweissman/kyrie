import type { Campaign } from '../campaign/campaign';
import { EntityIndex } from 'kyr-lang';
import { Content } from '../content';

// What a creature is called in its fight and when it is told after it, as the company knew it: one of a band by its
// kind ("the beetle"), a band of one by the band ("the curious ooze"), anyone else by their own name. Never by its
// place in the band nor its number in the fight (the owner's play, 4 December: "weird to call things 'The First
// Beetle'… for most player-facing things we should avoid naming them"): only where the player must tell two of a kind
// apart, choosing whom to strike, is one "Beetle 2" (BandNames.told, CombatModel's targets).
export class BandNames {
  static of(campaign: Campaign): Map<string, string> {
    const party = new Set(campaign.readout.partyIds);
    type Actors = { tickState?: { definition: { actors: { id: string; members: string[] }[] } } };
    const actors = (campaign as unknown as Actors).tickState?.definition.actors ?? [];
    // Each creature's band, the first that has it among its members; each band's name, by the entities' index.
    const bands = new Map<string, { id: string; members: string[] }>();
    const entities = EntityIndex.of(campaign.module.entities);
    for (const a of actors) { for (const id of a.members) { if (!bands.has(id)) { bands.set(id, a); } } }
    // Each creature by its id, and each band's kind, once (every creature had searched every other: a waited hour's
    // telling had spent a seventh of its time here, Mission 21's validation profile).
    const creatures = new Map(campaign.readout.creatures.map(c => [c.id, c]));
    const kinds = new Map<string, string | undefined>();
    return new Map(campaign.readout.creatures.map(c => {
      const band = !party.has(c.id) && bands.get(c.id);
      const label = band && entities.byId.get(band.id)?.name.split(', ')[0];
      if (!band || !label || !/^(the|a|an) /i.test(label)) { return [c.id, c.name ?? c.id]; }
      if (band.members.length === 1) { return [c.id, label]; }
      // A band all of one kind by the kind: "the great rat", not "one of the rats under the corn-store" (Mission 19's
      // play: the band's whole name on every line of the fight); a band of kinds, each by its own.
      if (!kinds.has(band.id)) { kinds.set(band.id, this.kind(campaign.catalog, creatures, band.members)); }
      const kind = kinds.get(band.id) ?? this.kind(campaign.catalog, creatures, [c.id]);
      return [c.id, kind ? `the ${kind}` : `one of ${label.replace(/^(a|an) /i, 'the ')}`];
    }));
  }
  // Each of those called alike told apart, where the player must choose between them (whom to strike): "Beetle 1",
  // "Beetle 2", in the order given; one called as no other is, as called.
  static told<T extends { id: string; name: string }>(fighters: readonly T[]): Map<string, string> {
    const alike = new Map<string, string[]>();
    for (const f of fighters) { alike.set(f.name.toLowerCase(), [...alike.get(f.name.toLowerCase()) ?? [], f.id]); }
    return new Map(fighters.map(f => {
      const ids = alike.get(f.name.toLowerCase())!, bare = f.name.replace(/^(the|a|an|one of the) /i, '');
      const word = `${bare.charAt(0).toUpperCase()}${bare.slice(1)}`;
      return [f.id, ids.length > 1 ? `${word} ${ids.indexOf(f.id) + 1}` : f.name];
    }));
  }
  private static kind(catalog: Campaign['catalog'], creatures: Map<string, { raceId?: string }>,
    members: string[]): string | undefined {
    const kinds = new Set(members.map(id => creatures.get(id)?.raceId));
    const [race] = kinds;
    return kinds.size === 1 && race ? Content.race(catalog, race)?.name.toLowerCase() : undefined;
  }
}
