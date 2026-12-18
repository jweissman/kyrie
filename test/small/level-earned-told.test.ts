import { expect, it } from 'bun:test';
import { Content } from '../../src/content';
import { CreatureStore } from '../../src/creature-store';
import { ItemCatalog } from '../../src/item-catalog';
import { FieldUse } from '../../src/campaign/field-use';
import { Advancement } from '../../src/rules/advancement';
import { CombatPresenter } from '../../src/presentation/combat-presenter';
import type { BattleState, CombatEvent } from '../../src/model';

// A level earned is told as it is earned, and when it is taken (impatient-presser-v3-1, P96-P125, OR-10183): Tam's
// experience passed a thousand at the goblin chief's fall, and no word said that a second level waited on a sheltered
// rest (a level is taken at rest: Advancement.train), so the player looked for one that never came. The gain that
// crosses the threshold says so, once; the gains after it, short of the next, do not.
it('tells the level earned by the gain that earns it, once, and when it is taken', () => {
  const tam = new Content('level-earned').createCreature(ItemCatalog.canon, 'tam', { raceId: 'human', classId: 'warrior' });
  const store = new CreatureStore(ItemCatalog.canon, [tam]), lease = store.acquire(['tam']);
  lease.creatures[0]!.state.experience = Advancement.threshold(2) - 50;
  lease.commit(lease.creatures); lease.release();
  const said = (events: CombatEvent[]) => events.map(e => CombatPresenter.format(e,
    { combatants: [{ id: 'tam', name: 'Tam' }] } as unknown as BattleState));
  const first: CombatEvent[] = [], second: CombatEvent[] = [];
  FieldUse.grant(store, ['tam'], 40, first);
  FieldUse.grant(store, ['tam'], 40, second);
  const third: CombatEvent[] = [];
  FieldUse.grant(store, ['tam'], 40, third);
  expect(said(first).some(l => /ready for/.test(l))).toBe(false);
  expect(said(second).filter(l => /ready for/.test(l))).toEqual(['Tam is ready for level 2, taken at the next sheltered rest.']);
  expect(said(third).some(l => /ready for/.test(l))).toBe(false);
  expect(store.get('tam').base.level).toBe(1);
});
