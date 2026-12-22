import { describe, expect, it } from 'bun:test';
import { ModuleParser, World } from 'kyr-lang';
import { Content } from '../../src/content';
import { CreatureStore } from '../../src/creature-store';
import { ItemCatalog } from '../../src/item-catalog';
import { Membership } from '../../src/campaign/membership';
import { Projection } from '../../src/campaign/projection';
import { CreatureFacts } from '../../src/campaign/creature-facts';
import type { CampaignActor } from '../../src/campaign/definition';

// A group whose people joined the company lives by their bodies in it (JoinedLives), and dies with them: a recruit
// killed (slain: down is not dead, OR-10070) while travelling with the company leaves their group dead (OR-8744). The
// kept projection had read such a group again only for its own members, of whom it has none, so its death was never
// written, and the game kept in the deep did not open again (CreatureFacts.saved: "Inconsistent saved creature facts").
describe('a group that joined the company, projected by its bodies there', () => {
  it('is written dead when its last body in the company is slain, never while it lies down, as projected again',
    () => {
    const module = ModuleParser.parse(`Module m "M" { Place yard "the yard" is room. Entity party: group "You".
      Relation at(entity, place). Relation memberOf(member, group). Relation joinedAs(member, group).
      Relation travelsWith(group, group). Relation dead(group). Relation able(group). Measure quantity(group, good).
      Relation awake(member). Relation needsCare(member). Relation fallen(member).
      Entity you_m: member "You". Entity hal: group "Hal". Entity hal_m: member "Hal". }`);
    const content = new Content('joined-life');
    const store = new CreatureStore(ItemCatalog.canon, ['you_body', 'hal_body'].map(id =>
      content.createCreature(ItemCatalog.canon, id, { raceId: 'human', classId: 'warrior' })));
    module.entities.find(e => e.id === 'you_m')!.creatureId = 'you_body';
    module.entities.find(e => e.id === 'hal_m')!.creatureId = 'hal_body';
    const current = { partyIds: ['you_body'], inhabitants: { hal: ['hal_body'], party: ['you_body'] } as
      Record<string, string[]>, enlisted: {} as Record<string, string>, released: [] as string[] };
    const base = [{ id: 'party', player: true, members: ['you_body'] }, { id: 'hal', members: ['hal_body'] }] as
      unknown as CampaignActor[];
    let world: World = new World(module).apply(module.initial);
    world = Membership.enlist({ current, company: 'party', module, world, creatures: store }, 'hal', 'party');
    const actors = Membership.live(base, current).actors, projection = new Projection();
    world = projection.refresh(world, actors, store);
    expect(world.holds(World.key({ kind: 'call', name: 'dead', args: ['hal'] }))).toBe(false);
    // Hal falls in the company (as in a fight in the deep): the company's records change, Hal's group's do not. Down,
    // he is still to be tended, and not dead (OR-10070); slain, he is.
    const fall = (slain: boolean) => {
      const lease = store.acquire(['hal_body']);
      try {
        const hal = lease.creatures[0]!;
        hal.state.hp = 0;
        if (slain) { hal.state.conditions.push({ id: 'slain', remaining: 1, clock: 'until-removed' }); }
        lease.commit(lease.creatures);
      } finally { lease.release(); }
      world = projection.refresh(world, actors, store);
      expect(Projection.against(world, actors, store)).toMatchObject({ missing: [], extra: [] });
      expect(CreatureFacts.saved(world, actors, store)).toBe('same');
      return world.holds(World.key({ kind: 'call', name: 'dead', args: ['hal'] }));
    };
    expect(fall(false)).toBe(false);
    expect(fall(true)).toBe(true);
  });
});
