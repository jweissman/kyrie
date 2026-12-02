import { describe, expect, it } from 'bun:test';
import { Content } from '../../src/content';
import { ItemCatalog } from '../../src/item-catalog';
import { CreatureStore } from '../../src/creature-store';
import { Battle } from '../../src/battle';
import { Tactics } from '../../src/tactics';
import type { Creature } from '../../src/creature';
import type { CombatEvent } from '../../src/model';

// A fight's draws keyed by who draws them (OR-6302; AGENTS.md: random draws keyed by stable identity, not one
// sequential stream): each creature's turn in a round draws from its own stream, and initiative from each creature's
// own, so a change to one creature (a perk's +2 to act first) moves its own dice and the order, never another's dice.
const catalog = ItemCatalog.canon, content = new Content('fight-draws');
const warrior = content.createCreature(catalog, 'w', { raceId: 'human', classId: 'warrior', level: 2 });
const ogre = content.createCreature(catalog, 'o', { raceId: 'ogre', level: 3 });
const fought = (ours: Creature, seed: string): CombatEvent[] => {
  const store = new CreatureStore(catalog, [ours, ogre]);
  const b = Battle.encounter(store, [{ creatureId: ours.id, team: 'fighters' }, { creatureId: ogre.id, team: 'goblins' }],
    { seed, maxTurns: 300, rehearsed: true });
  for (let l = b.legalCommands(); l.length; l = b.legalCommands()) {
    b.step(b.view.actor === ours.id ? Tactics.choose(b.view, b.plain(l)) : b.chosen());
  }
  return b.events;
};
// The ogre's attack dice in the first round, and who acted first.
const read = (events: CombatEvent[]) => {
  const second = events.findIndex((e, i) => i > 0 && e.type === 'initiative');
  const first = events.slice(0, second < 0 ? undefined : second);
  const order = first.find(e => e.type === 'initiative');
  return { dice: first.flatMap(e => e.type === 'attack' && e.actor === ogre.id ? [e.die] : []),
    lead: order?.type === 'initiative' ? order.order[0]!.id : '' };
};
describe('a fight\'s draws', () => {
  it('leaves the ogre\'s dice as they were when the warrior is quicker to act, whoever goes first', () => {
    const quick = { ...warrior, traits: [...warrior.traits ?? [], 'tactician'] };
    let reordered = 0, compared = 0;
    for (let i = 0; i < 40; i++) {
      const [a, b] = [read(fought(warrior, `d:${i}`)), read(fought(quick, `d:${i}`))];
      if (a.lead !== b.lead) { reordered++; }
      if (a.dice.length && b.dice.length) { compared++; expect({ i, dice: b.dice }).toEqual({ i, dice: a.dice }); }
    }
    expect(reordered).toBeGreaterThan(0);
    expect(compared).toBeGreaterThan(30);
  });
});
