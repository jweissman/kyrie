import type { Campaign } from '../../src/campaign/campaign';
import type { CampaignEvent } from '../../src/campaign/campaign-types';
import type { PlaySession } from '../../src/session/play-session';
import { PendingPlacements } from '../../src/campaign/pending-placements';

// A world played eagerly and lazily, read side by side (PendingPlacements, lazy-provinces.md's proof): what the player
// can know of it (where the company stands, the rows it is offered, what it is told, the company itself), and what
// the modules a placement brings own of it (their entities, their facts and measures, their people's bodies). The
// facts of modules the lazy world still holds back are left out of the first: the eager world holds them, and the
// lazy one does not.
export class LazyProof {
  // What the company can know after a command (or as the life begins): where it is, the rows offered, its own people.
  static seen(s: PlaySession, event?: CampaignEvent) {
    const c = s.campaign, party = new Set(c.readout.partyIds);
    return { at: c.world.one('at', 'party'), elapsed: c.readout.elapsed,
      rows: c.offered().map(o => o.id).sort(), told: (event?.voiced ?? []).map(v => JSON.stringify(v)),
      company: c.readout.creatures.filter(x => party.has(x.id)).map(x => JSON.stringify(x)) };
  }
  // What the named modules own of a world: what is theirs by its id.
  static owned(c: Campaign, modules: readonly string[]) {
    const prefixes = modules.map(id => `${id}__`), mine = (x: string) => prefixes.some(p => x.startsWith(p));
    const view = c.world.view;
    return {
      entities: c.module.entities.filter(e => mine(e.id)).map(e => `${e.id} ${e.name}`).sort(),
      facts: view.relations.filter(r => mine(r.name) || r.args.some(mine))
        .map(r => `${r.name}(${r.args.join(', ')})`).sort(),
      measures: view.measures.filter(({ call: m }) => mine(m.name) || m.args.some(mine))
        .map(({ call: m, value }) => `${m.name}(${m.args.join(', ')}) = ${value}`).sort(),
      creatures: c.readout.creatures.filter(x => mine(x.id)).map(x => JSON.stringify(x)).sort() };
  }
  // What modules held back put into the world meanwhile: none of their people acting, none of their rules, nothing
  // of theirs (an entity, a fact, a measure: what the company could know of them, its grounds) and no row offered that
  // names it (the owner's reframe of 19 December: a pending module contributes nothing until it is activated).
  static contributed(c: Campaign, modules: readonly string[]) {
    const prefixes = modules.map(id => `${id}__`), mine = (x: string) => prefixes.some(p => x.includes(p));
    const { entities, facts, measures } = this.owned(c, modules);
    return { actors: c.actors.filter(a => mine(a.id)).map(a => a.id), rules: (c.module.rules ?? [])
      .filter(r => mine(r.id)).map(r => r.id), entities, facts, measures,
      rows: c.offered().filter(o => mine(JSON.stringify(o))).map(o => o.id) };
  }
  // Every module held back, by id.
  static pending(c: Campaign): string[] { return PendingPlacements.held(c).flatMap(p => p.requests.map(r => r.id)); }
}
