import { describe, expect, it } from 'bun:test';
import { Deem } from 'deem';
import { Battle } from '../../src/battle';
import { Content } from '../../src/content';
import { CreatureStore } from '../../src/creature-store';
import { ItemCatalog } from '../../src/item-catalog';
import { Muster } from '../../src/muster';
import { PlainBlows } from '../../src/presentation/plain-blows';
import { Expressions } from '../../src/rules/expressions';
import { Tactics } from '../../src/tactics';

// A reckoning's fights are fought by fighters made ready once for them all, the first round's intents worked out in the
// first of them (Muster), and dice alone are thrown without Deem (Draws): each held to what it stands for (OR-8587).
const catalog = ItemCatalog.canon, content = new Content('mustered');
const ours = [content.createCreature(catalog, 'w', { raceId: 'human', classId: 'warrior', level: 2 }),
  content.createCreature(catalog, 'm', { raceId: 'elf', classId: 'mage', level: 2 })];
const foes = ['a', 'b'].map(id => content.createCreature(catalog, id, { raceId: 'wolf', level: 2 }));
const sides = [...ours.map(c => ({ creatureId: c.id, team: 'fighters' as const })),
  ...foes.map(c => ({ creatureId: c.id, team: 'goblins' as const }))];
const store = new CreatureStore(catalog, [...ours, ...foes]);
const begun = (seed: string, muster?: Muster) => Battle.encounter(store, sides,
  { seed, maxTurns: 300, moment: 'sprung', rehearsed: true, ...muster ? { muster } : {} });

describe('a reckoning\'s fights', () => {
  it('come out, made ready once for all of them, as each does made ready and checked act by act', () => {
    const muster = new Muster(catalog, [...ours, ...foes], sides, {}), company = new Set(ours.map(c => c.id));
    for (let n = 0; n < 12; n++) {
      const shared = begun(`m:${n}`, muster);
      PlainBlows.fight(shared, company, false);
      const alone = begun(`m:${n}`);
      for (let legal = alone.legalCommands(); legal.length; legal = alone.legalCommands()) {
        alone.step(company.has(alone.acting) ? Tactics.choose(alone.state, alone.plain(legal)) : alone.chosen());
      }
      const [one, other] = [shared, alone].map(b => ({ n, record: b.record, state: b.state }));
      expect(one).toEqual(other);
    }
    expect(muster.meant?.size).toBe(foes.length);
  });
  // s1's warrior, turned against her own by a blow struck before her first turn, had no engaging to choose; a page that
  // weighed the fight stopped at "Illegal combat command" (the world gate's fifth trip, 28 December).
  it('are engaged only by whoever has a choice of it', () => {
    const battle = Battle.encounter(store, sides, { seed: 'turned', maxTurns: 300, moment: 'sprung', rehearsed: true });
    expect(foes.map(f => f.id)).toContain(battle.acting);
    battle.offerTime = true;
    battle.view.combatants[0]!.statuses.push({ id: 'insane', remaining: 3 }, { id: 'charmed', remaining: 3 });
    PlainBlows.fight(battle, new Set(ours.map(c => c.id)), true);
    expect(battle.state.outcome).toBeTruthy();
  });
  it('throw dice alone as Deem throws them, over one stream with whatever else is asked of it', () => {
    const seed = 'dice', deem = new Deem({ seed: Expressions.seed(seed), stdlib: Expressions.stdlib });
    const thrown = new Expressions(seed);
    for (const text of ['1d20', '3d6', '1d6 + 2', '1d100', 'max(1d4, 2)', '2d8', '10d6', '1d1', '1d20']) {
      expect({ text, value: thrown.number(text) }).toEqual({ text, value: deem.evaluate(text) as number });
    }
  });
});
