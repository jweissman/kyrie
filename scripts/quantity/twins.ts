import type { Entity } from 'kyr-lang';
import type { Campaign } from '../../src/campaign/campaign';
import { LandModel } from '../../src/presentation/land-model';

// Two places of one name in a world (OR-9213; the owner, 21 December: "we shouldn't produce worlds with dupicate POI
// names at the world level"). Read of every named place the map can show: the country's settlements, its stretches of
// wild country and its sites, and every place a chart of its land puts on the map (a site's ground, a landmark of
// the wild, a march-stone), whatever installs it (the country, a story, a situation, a deep). Not the open country's
// stretches (LandModel.tract: one stretch of wood over many cells, named for the wood), nor the rooms within a town
// or a site, which the map does not show, nor what lies off the world (the planes, the nowhere of the gone). A site
// and the ground outside its door that bears its name are one place on the map: the map draws the ground, and the
// site is set out for by its door (OR-9212).
export interface Twin { name: string; places: { id: string; kind: string; by: string }[] }
export class QuantityTwins {
  static readonly world = new Set(['settlement', 'wilderness', 'site']);
  static of(c: Campaign): Twin[] {
    const entities = c.module.entities, byId = new Map(entities.map(e => [e.id, e]));
    const charted = new Set(Object.values(c.module.charts ?? {}).flatMap(chart => Object.keys(chart.places ?? {})));
    const by = new Map<string, Entity[]>();
    for (const e of entities) {
      if (!this.shown(e, charted) || this.door(e, byId)) { continue; }
      const key = e.name.toLowerCase();
      by.set(key, [...by.get(key) ?? [], e]);
    }
    return [...by.values()].filter(xs => xs.length > 1).map(xs => ({ name: xs[0]!.name,
      places: xs.map(e => ({ id: e.id, kind: e.space!.kind, by: this.installs(e.id) })) }));
  }
  // Said in a line: the name, then each of its places by what installs it.
  static said(t: Twin): string {
    return `${t.name}: ${t.places.map(p => `${p.id} (${p.kind}, ${p.by})`).join(', ')}`;
  }
  private static shown(e: Entity, charted: Set<string>): boolean {
    if (!e.space?.parent) { return false; }
    return !LandModel.tract.test(e.id) && (this.world.has(e.space.kind) || charted.has(e.id));
  }
  // A site whose ground (its id without "_site") bears its name.
  private static door(e: Entity, byId: Map<string, Entity>): boolean {
    return e.space?.kind === 'site' && e.id.endsWith('_site') && byId.get(e.id.slice(0, -5))?.name === e.name;
  }
  // The installation a place's id is namespaced by (region__w8: the country; walk__camp_a: the Walk).
  private static installs(id: string): string { return id.includes('__') ? id.split('__')[0]! : 'canon'; }
}
