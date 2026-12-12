import { type Entity, type Module, type Shelter, EntityIndex } from 'kyr-lang';

// Where the company stands, as the place says it, or as its kind and setting imply: a room of a building is under
// a roof; a green, a road and wild country are open to the sky. A reading of the module's places, beneath the narrator
// and the tellings that both ask it (it had been Narrator.shelter, and the narrative folder's tellings reached up into
// presentation for it: test/small/cycles).
export class PlaceShelter {
  static of(campaign: { module: Module }, place: string): Shelter | undefined {
    // By the module's kept index: a map of every entity made afresh on each call had been most of a step's narration
    // in a world of 10,000 rooms (performance-report.md §3).
    const entities = EntityIndex.of(campaign.module.entities).byId;
    let at: Entity | undefined = entities.get(place);
    if (at?.space?.shelter) { return at.space.shelter; }
    for (let n = 0; at?.space?.parent && n < 8; n++) {
      at = entities.get(at.space.parent);
      if (at?.space?.shelter) { return at.space.shelter; }
      if (at?.space?.kind === 'building') { return 'indoors'; }
      if (at?.space && ['settlement', 'wilderness', 'region'].includes(at.space.kind)) { return 'outdoors'; }
    }
    return undefined;
  }
}
