import { expect, it } from 'bun:test';
import { Content } from '../../src/content';
import { CreatureStore } from '../../src/creature-store';
import { ItemCatalog } from '../../src/item-catalog';
import { FieldUse } from '../../src/campaign/field-use';
import { Advancement } from '../../src/rules/advancement';
import { CreatureDelta } from '../../src/campaign/creature-delta';
import { BodyConsequences } from '../../src/campaign/body-consequences';
import type { CombatEvent } from '../../src/model';

// A level earned is told as it is earned, and when it is taken (impatient-presser-v3-1, P96-P125, OR-10183): Tam's
// experience passed a thousand at the goblin chief's fall, and no word said that a second level waited on a sheltered
// rest (a level is taken at rest: Advancement.train), so the player looked for one that never came. Read from what the
// grant changed (the command's delta of its creatures: BodyConsequences, OR-10210), the gain that crosses the
// threshold earns it, once; the gains after it, short of the next, do not; and the gain's own line tells the
// experience whole.
it('tells the level earned by the gain that earns it, once, and when it is taken', () => {
  const tam = new Content('level-earned').createCreature(ItemCatalog.canon, 'tam', { raceId: 'human', classId: 'warrior' });
  const store = new CreatureStore(ItemCatalog.canon, [tam]), lease = store.acquire(['tam']);
  lease.creatures[0]!.state.experience = Advancement.threshold(2) - 50;
  lease.commit(lease.creatures); lease.release();
  const granted = () => {
    const was = store.held(), events: CombatEvent[] = [];
    FieldUse.grant(store, ['tam'], 40, events);
    return BodyConsequences.of(CreatureDelta.between(was, store), store, ['tam'], events)
      .map(o => `${o.kind}:${o.handled}${'level' in o ? `:${o.level}` : ''}`);
  };
  expect(granted()).toEqual(['experience:covered']);
  expect(granted()).toEqual(['experience:covered', 'level-ready:told:2']);
  expect(granted()).toEqual(['experience:covered']);
  expect(store.get('tam').base.level).toBe(1);
});
