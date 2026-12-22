import { describe, expect, it } from 'bun:test';
import { FightTimings } from '../../scripts/quality/fight-timings';
import { Battle } from '../../src/battle';
import { Content } from '../../src/content';
import { CreatureStore } from '../../src/creature-store';
import { ItemCatalog } from '../../src/item-catalog';
import { Tactics } from '../../src/tactics';
import type { Creature } from '../../src/creature';
import type { BattleState } from '../../src/model';

// A hold is worth the turns it takes by the chance that it takes, and not eighteen whatever the save (OR-10500): a mage
// who knew Daze cast it four times a fight where Spark would have ended the fight in half the acts.
const content = new Content('a-hold-weighed');
const mage = content.createCreature(ItemCatalog.canon, 'mage', { raceId: 'elf', classId: 'mage', level: 3 });
const gnoll = content.createCreature(ItemCatalog.canon, 'gnoll', { raceId: 'gnoll', level: 2 });
const met = (ours: Creature, foe: Creature): BattleState => structuredClone(Battle.encounter(
  new CreatureStore(ItemCatalog.canon, [ours, foe]), [{ creatureId: ours.id, team: 'fighters' },
    { creatureId: foe.id, team: 'goblins' }], { seed: 'a-hold-weighed', maxTurns: 50, rehearsed: true }).view);
const score = (state: BattleState, ability: string, target = 'gnoll') =>
  Tactics.score(state, { actor: state.combatants[0]!.id, ability, target });

describe('a hold, weighed by the tactics', () => {
  it('of a turn, that may be saved against, is worth less than a harm; one of three turns, seldom saved, more', () => {
    const state = met(mage, gnoll);
    expect(score(state, 'daze')).toBeLessThan(score(state, 'spark'));
    expect(score(state, 'psionic_blast', 'mage')).toBeGreaterThan(score(state, 'spark'));
  });
  it('is worth nothing more on one held as long already, nor on one proof against it', () => {
    const state = met(mage, gnoll), free = score(state, 'paralyzing_touch'), foe = state.combatants[1]!;
    foe.statuses.push({ id: 'dazed', remaining: 9, source: 'mage' });
    expect(score(state, 'paralyzing_touch')).toBeLessThan(free);
    expect(score(state, 'paralyzing_touch')).toBeLessThanOrEqual(0);
  });
  it('of oneself is a loss: a monk unhurt does not sit down to meditate', () => {
    const state = met(content.createCreature(ItemCatalog.canon, 'monk', { raceId: 'human', classId: 'monk', level: 3 }), gnoll);
    expect(score(state, 'meditate', 'monk')).toBeLessThan(0);
  });
  // The fight that showed it: 97 in 100 won and 20 acts long with Daze cast at will, 100 and 11 with it weighed.
  it('makes the timed fight no longer for Daze being known', () => {
    const { ours, foes } = FightTimings.cases().fight;
    const without = ours.map(c => ({ ...c, base: { ...c.base, abilities: c.base.abilities.filter(a => a !== 'daze') } }));
    const steps = (side: Creature[]) => Array.from({ length: 24 }, (_, i) =>
      FightTimings.fought({ ours: side, foes }, `hold:${i}`)).reduce((n, x) => n + x, 0) / 24;
    expect(steps(ours)).toBeLessThanOrEqual(steps(without) * 1.1);
  });
});
