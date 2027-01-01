import { ModuleWriter, type World } from 'kyr-lang';
import type { CreatureStore } from '../creature-store';
import { Perks } from '../rules/perks';
import type { CampaignActor } from './definition';

// Coin that the world gives or takes, in the purses of whoever holds it: the creatures' store is the authority for what
// each has, and the world says what they have together (the Coin source).
export class CreaturePurse {
  // The gold the world gives each actor taken in by its first member, all of them in one lease and one commit (each
  // actor's own had checked every record of the world again: a crossing's eight installs, 0.15 s); an actor given
  // none is left as it was, as its commit left it.
  static taken(world: World, actors: CampaignActor[], store: CreatureStore) {
    const given = actors.map(a => [a, world.number(ModuleWriter.call('quantity', a.id, 'gold'))] as const)
      .filter(([, amount]) => amount !== 0);
    if (!given.length) { return; }
    const lease = store.acquire(given.flatMap(([a]) => a.members));
    try {
      const byId = new Map(lease.creatures.map(c => [c.id, c]));
      for (const [actor, amount] of given) { byId.get(actor.members[0]!)!.state.gold += amount; }
      lease.commit(lease.creatures);
    } finally { lease.release(); }
  }
  // Only the actors whose gold the world has written are read (a rule's firing writes none, most often), and none of
  // those gone along with the company, who have no body of their own left to hold it (Membership): a storekeeper's
  // purse, filled again by morning, had stopped the night of whoever had hired them.
  static spent(before: World, after: World, actors: CampaignActor[], store: CreatureStore) {
    const written = new Set(after.differing(before, ['quantity']).filter(c => c.args[1] === 'gold').map(c => c.args[0]));
    if (!written.size) { return; }
    const changed = actors.filter(actor => actor.members.length && written.has(actor.id)).map(actor => ({ actor,
      delta: after.number(ModuleWriter.call('quantity', actor.id, 'gold'))
        - before.number(ModuleWriter.call('quantity', actor.id, 'gold')),
    })).filter(change => change.delta !== 0);
    if (!changed.length) { return; }
    const lease = store.acquire(changed.flatMap(c => c.actor.members));
    try {
      for (const { actor, delta } of changed) {
        const members = actor.members.map(id => lease.creatures.find(c => c.id === id)!);
        // More gold from every source for a company with a perk for it (a thieves' guild's).
        if (delta > 0) { members[0]!.state.gold += Math.floor(delta * Perks.bonus(members[0]!.traits, 'goldMultiplier')); }
        else {
          let remaining = -delta;
          for (const c of members) {
            const amount = Math.min(c.state.gold, remaining);
            c.state.gold -= amount; remaining -= amount;
          }
          if (remaining) { throw new Error('Insufficient canonical currency'); }
        }
      }
      lease.commit(lease.creatures);
    } finally { lease.release(); }
  }
}
