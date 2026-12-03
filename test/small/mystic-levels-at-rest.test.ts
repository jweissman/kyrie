import { expect, it } from 'bun:test';
import { Content } from '../../src/content';
import { CreatureStore } from '../../src/creature-store';
import { ItemCatalog } from '../../src/item-catalog';
import { FieldUse } from '../../src/campaign/field-use';
import { Advancement } from '../../src/rules/advancement';

// A mystic taking a level at rest (OR-7367, found by the long soak: a mystic on s0 resting at the shrine and lodging
// with the priest threw "Combat cannot replace generated characteristics" at every rest and lodging from her second
// level on, and so never healed). A level gives a psion more power points (Spellcasting.points), its spell slots;
// the store had refused the risen maximum as a generated characteristic replaced.
it('takes a mystic into her next level at rest, her power points with it', () => {
  const content = new Content('mystic-levels');
  const wenna = content.createCreature(ItemCatalog.canon, 'wenna', { raceId: 'human', classId: 'mystic' });
  const store = new CreatureStore(ItemCatalog.canon, [wenna]), was = store.get('wenna').base.maxMana;
  const lease = store.acquire(['wenna']);
  lease.creatures[0]!.state.experience = Advancement.threshold(2);
  lease.commit(lease.creatures);
  lease.release();
  FieldUse.train(store, ['wenna'], 'rest');
  const now = store.get('wenna');
  expect(now.base.level).toBe(2);
  expect(now.base.maxMana).toBeGreaterThan(was);
  expect(now.traits).toContain('held_mind');
});

it('still refuses a level-up that raises what no level gives', () => {
  const content = new Content('mystic-levels');
  const store = new CreatureStore(ItemCatalog.canon,
    [content.createCreature(ItemCatalog.canon, 'wenna', { raceId: 'human', classId: 'mystic' })]);
  const lease = store.acquire(['wenna']);
  lease.creatures[0]!.base.speed += 1;
  expect(() => lease.commit(lease.creatures, { advancement: true })).toThrow('Combat cannot replace');
  lease.release();
});
