import type { CampaignView } from './campaign-view';
import { EachCreature } from './each-creature';

// The bodies there are as a short key, as World.key is the world's: each creature's health, level and experience, in
// the order they are kept. What it holds of each is written again only for those written since the last was taken
// (EachCreature, OR-12938): the same words, in the same order, as if every one had been read.
export class BodiesKey {
  private static readonly bodies = new EachCreature(c =>
    `${c.id}:${c.state.hp}:${c.base.level}:${c.state.experience};`);
  static of({ creatureStore }: Pick<CampaignView, 'creatureStore'>): string {
    let hash = 2166136261;
    for (const part of this.bodies.of(creatureStore)) {
      for (let i = 0; i < part.length; i++) { hash = Math.imul(hash ^ part.charCodeAt(i), 16777619); }
    }
    return (hash >>> 0).toString(36);
  }
}
