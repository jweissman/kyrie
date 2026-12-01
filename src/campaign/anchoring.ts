import { type Anchor, type Predicate, type World, ModuleWriter, KeptPredicates,
  KyrObservations } from 'kyr-lang';

// Where something anchored is perceived: at a place, near an entity wherever it now is (or across a way it guards),
// beside a passage (from either end), or within an area. A world rule's words heard at, near, beside or within
// (campaign-tick) are anchored by it. The company's observations are read by the language's reader alone
// (KyrObservations.read, given the setting's near: Nearby); what is near is said here once more as a Kyr
// predicate (nearness), the form test/observations-court holds Nearby's indexes to.
export class Anchoring {
  static perceives(world: World, actor: string, place: string, anchor: Anchor = 'at'): boolean {
    if (anchor === 'at') { return world.test(ModuleWriter.call('at', actor, place)); }
    if (anchor === 'within') { return KyrObservations.within(world, actor, place); }
    const relations = `${world.relates('guards')}${world.relates('inside')}${world.relates('travelsWith')}`
      + `${world.relates('ownedItem') && world.relates('memberOf')}`;
    return world.test(KeptPredicates.of(`perceives:${actor}:${place}:${anchor}:${relations}`, () => {
      const here: Predicate = ModuleWriter.call('at', actor, '?here');
      const there: Predicate = anchor === 'near' ? this.nearness(world, place)
        : ModuleWriter.call('connects', place, '?here', '?there');
      return { kind: 'and', left: here, right: there };
    }));
  }
  // Near an entity: where it is; across a way it guards, from the far end while it stands at this one; inside an open
  // container, where the container is; and travelling with a company, where the company is (one who has joined it
  // stands nowhere of their own: Tessary's W4, the drover's son's words at the grave, never heard on the road).
  private static nearness(world: World, entity: string): Predicate {
    let near: Predicate = ModuleWriter.call('at', entity, '?here');
    if (world.relates('travelsWith')) {
      near = { kind: 'or', left: near, right: { kind: 'and', left: ModuleWriter.call('travelsWith', entity, '?with'),
        right: ModuleWriter.call('at', '?with', '?here') } };
    }
    if (world.module.relations.some(r => r.name === 'guards')) {
      near = { kind: 'or', left: near, right: { kind: 'and', left: ModuleWriter.call('guards', entity, '?way'),
        right: { kind: 'and', left: ModuleWriter.call('connects', '?way', '?here', '?there'),
          right: ModuleWriter.call('at', entity, '?there') } } };
    }
    // Carried by one of a company, where the company is: a lantern's little door, open in the hand (QTC-A23).
    if (world.relates('ownedItem') && world.relates('memberOf')) {
      near = { kind: 'or', left: near, right: { kind: 'and', left: ModuleWriter.call('ownedItem', entity, '?bearer'),
        right: { kind: 'and', left: ModuleWriter.call('memberOf', '?bearer', '?company'),
          right: ModuleWriter.call('at', '?company', '?here') } } };
    }
    // Set on a way (a door), near both its ends: what an ear to the rent-office door heard had been said nowhere (the
    // listening pin, 15 November).
    if (world.module.relations.some(r => r.name === 'on')) {
      near = { kind: 'or', left: near, right: { kind: 'and', left: ModuleWriter.call('on', entity, '?door'),
        right: ModuleWriter.call('connects', '?door', '?here', '?beyond') } };
    }
    if (world.module.relations.some(r => r.name === 'inside')) {
      near = { kind: 'or', left: near, right: { kind: 'and', left: ModuleWriter.call('inside', entity, '?box'),
        right: { kind: 'and', left: ModuleWriter.call('at', '?box', '?here'),
          right: { kind: 'not', value: ModuleWriter.call('shut', '?box') } } } };
    }
    return near;
  }
}
