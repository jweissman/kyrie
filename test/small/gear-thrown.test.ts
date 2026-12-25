import { describe, expect, it } from 'bun:test';
import { Content } from '../../src/content';
import { CreatureStore } from '../../src/creature-store';
import { Battle } from '../../src/battle';
import { CombatModel } from '../../src/ui/combat-model';
import { ItemCatalog } from '../../src/item-catalog';
import { ItemKnown } from '../../src/presentation/item-known';
import { Services } from '../../src/presentation/services';
import { Tiny } from '../support/tiny';

// Gear used against a foe in a fight (the owner, 17 December: "Can you deploy caltrops"; OR-9862): a bag of caltrops
// scattered under a foe slows it three turns unless it keeps its feet, and a fishing net cast over one entangles it
// unless it slips it. Each is offered among what the company carries, is spent as it is used, and says so of itself.
class Thrown {
  static fight(seed: string) {
    const content = new Content(seed);
    const hero = content.createCreature(ItemCatalog.canon, 'hero', { raceId: 'human', classId: 'warrior' });
    hero.state.inventory = [{ id: 'bag', definition: 'caltrops' }, { id: 'net', definition: 'fishing_net' }];
    const foe = content.createCreature(ItemCatalog.canon, 'foe', { raceId: 'goblin', classId: 'thief' });
    const store = new CreatureStore(ItemCatalog.canon, [hero, foe]);
    const battle = Battle.encounter(store, [{ creatureId: 'hero', team: 'fighters' },
      { creatureId: 'foe', team: 'goblins' }], { seed });
    while (!battle.state.outcome && battle.state.actor !== 'hero') { battle.step(battle.chosen()); }
    return { store, battle };
  }
  // What using a thing on the foe came to, over a few fights: whether the foe saved, and what was laid on it.
  static used(item: string, id: string) {
    return Array.from({ length: 6 }, (_, n) => this.fight(`${item}${n}`)).filter(f => !f.battle.state.outcome).map(f => {
      const events = f.battle.step({ actor: 'hero', ability: `item-${item}`, target: 'foe' });
      const save = events.find(e => e.type === 'save') as { success: boolean; kind: string; difficulty: number };
      const laid = events.flatMap(e => e.type === 'status' && e.target === 'foe' ? [e.detail] : []);
      const shown = CombatModel.build(f.battle).foes[0]!.statuses.map(s => s.name);
      return { saved: save.success, kind: save.kind, difficulty: save.difficulty, laid, shown,
        kept: f.store.get('hero').state.inventory!.some(i => i.id === id) };
    });
  }
}

describe('gear used against a foe', () => {
  it('is offered in a fight among what the company carries, and says what it is for', () => {
    const { battle } = Thrown.fight('offered');
    expect(battle.legalCommands()).toEqual(expect.arrayContaining([
      { actor: 'hero', ability: 'item-caltrops', target: 'foe' },
      { actor: 'hero', ability: 'item-fishing_net', target: 'foe' }]));
    expect(CombatModel.build(battle).abilities.find(a => a.id === 'item-caltrops')).toMatchObject({ carried: 1 });
    expect(['caltrops', 'fishing_net'].map(k => ItemKnown.use(ItemCatalog.canon, k)))
      .toEqual(['used against a foe', 'used against a foe']);
  });
  it('caltrops slow a foe that does not keep its feet, and the bag is spent either way', () => {
    const uses = Thrown.used('caltrops', 'bag');
    expect(uses.every(u => u.kind === 'reflex' && u.difficulty === 13 && !u.kept)).toBe(true);
    expect(uses.filter(u => !u.saved).length).toBeGreaterThan(0);
    expect(uses.filter(u => u.saved).length).toBeGreaterThan(0);
    for (const u of uses) {
      expect(u.laid).toEqual(u.saved ? [] : ['slow']);
      expect(u.shown).toEqual(u.saved ? [] : ['Slow']);
    }
  });
  it('is sold as gear, never listed among a town\'s remedies', async () => {
    const t = await Tiny.start(`
  Place town "Holm" is settlement at 0, 0.
  Place shop "the chandlery" is room within town at 0, 0 indoors.
  Person nest "Nest" at shop { Role "a chandler". Peaceable. Pronouns she.
    Sells caltrops for 1 coin from 2. Sells fishing_net for 3 coin from 1. Sells bandages for 1 coin from 2. }
  Company party "You" of 1 at shop.
  Goal false.`, { party: [{ name: 'Ilse', raceId: 'human', classId: 'fighter' }], horizon: ['belongings', 'services'] });
    const need = (kind: string) => Services.need(t.world, t.campaign.catalog, { kind } as never);
    expect(['caltrops', 'fishing_net', 'bandages'].map(need)).toEqual(['Gear', 'Gear', 'Remedies']);
  });
  it('a fishing net entangles a foe that does not slip it', () => {
    const uses = Thrown.used('fishing_net', 'net');
    expect(uses.filter(u => !u.saved).length).toBeGreaterThan(0);
    for (const u of uses) { expect([u.laid, u.kept]).toEqual([u.saved ? [] : ['entangled'], false]); }
  });
});
