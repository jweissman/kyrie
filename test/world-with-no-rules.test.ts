import { describe, expect, it } from 'bun:test';
import { DeclaredReads, VocabularyContext } from 'kyr-lang';
import { Campaign } from '../src/campaign/campaign';
import { MemoryBundleSource } from '../src/campaign/memory-bundle-source';
import { SingleModule } from '../src/campaign/single-module';
import { Installed, type InstalledDomain } from '../src/ports/installed';
import type { CatalogDomain } from '../src/ports/catalog';
import { Lives } from '../src/ports/lives';

// A world with no hit points, on the runtime alone (DR-642, OR-13893): two rooms, a lane and a lamp, on a kernel of its
// own with no gold, class, people, ability or sky in it. Its installation answers with a vocabulary and an empty
// catalog of things; every other port asked throws by its name ("no-rules installs no callings"), so that whatever new
// thing the runtime asks of a body turns this red. What it may ask is src/ports/lives.ts.
const kernel = `Module world_core "A kernel with no rules in it" {
  Kind group. Kind place. Kind passage. Kind waykind. Kind clock. Kind member. Kind thing.
  Entity clock: clock "Time". Entity path: waykind "path".
  Relation at(entity, place) exclusive. Relation holds(group, thing). Relation indoors(place).
  Relation connects(passage, place, place). Relation passageKind(passage, waykind).
  Measure travelTime(passage). Measure travelMinutes(passage). Measure watch(clock).
  Relation company(group). Relation able(group). Relation dead(group).
  Relation memberOf(member, group). Relation awake(member).
  Action go(actor: group, way: passage, origin: place, destination: place) "Take {way} to {destination}" {
    Requires able(actor) and at(actor, origin) and connects(way, origin, destination).
    Time travelTime(way).
    On success { Assert at(actor, destination). } }
  Action take(actor: group, what: thing, origin: place) "Take {what}" {
    Requires able(actor) and at(actor, origin) and at(what, origin).
    Time 1.
    On success { Assert holds(actor, what). Retract at(what, origin). } }
}`;
const site = `Place hut "the hut" is room. Place shed "the shed" is room.
Passage lane "the lane" is path between hut and shed.
Entity lamp: thing "a lamp". Initially Assert at(lamp, shed).
Company party "You" of 1 at hut.`;
const files = { 'data/rules/packages.json': JSON.stringify({ version: 1, kernel: ['core'], packages: { core: {} } }),
  'data/rules/core.kyr': kernel };
class NoRules {
  static readonly catalog = { items: () => ({}), itemIds: () => [] as string[] } as unknown as CatalogDomain;
  static readonly installed: InstalledDomain = { id: 'no-rules', catalog: NoRules.catalog,
    vocabulary: { context: () => VocabularyContext.none.fork() } };
  static begun(name = 'Ama', seed = 'seed'): Promise<Campaign> {
    const { source, campaign } = SingleModule.source(site, { rules: ['core'], own: true, party: [{ name }],
      base: new MemoryBundleSource(files) });
    return Installed.during(this.installed, () => Campaign.load(campaign, seed, source));
  }
  // Played, and the words the runtime asked for that this kernel has not: four, a real kernel's to declare yet.
  static reading(play: () => Promise<void>): () => Promise<void> {
    return async () => {
      expect((await DeclaredReads.during(play)).filter(w => !NoRules.asked.includes(w))).toEqual([]);
    };
  }
  private static readonly asked = ['following', 'strikes', 'terrain', 'unlit'];
  // Down the lane, the lamp taken, and back.
  static played(c: Campaign): string[] {
    return ['go(', 'take(', 'go('].map(verb => {
      const act = c.available().find(a => a.id.startsWith(verb))!;
      expect(c.execute(act.id).result).toBe('success');
      return act.id;
    });
  }
}
describe('a world with no rules', () => {
  it('begins, is played, is kept and taken up, and comes out the same again', NoRules.reading(async () => {
    const c = await NoRules.begun(), [first] = c.creatureStore.snapshot;
    expect([c.partyIds.length, first!.name, c.world.related('able').length]).toEqual([1, 'Ama', 1]);
    expect(NoRules.played(c)).toEqual(['go(party,t__lane,t__hut,t__shed)', 'take(party,t__lamp,t__shed)',
      'go(party,t__lane,t__shed,t__hut)']);
    expect([c.elapsed, c.world.related('holds').map(f => f.args)]).toEqual([3, [['party', 't__lamp']]]);
    const kept = JSON.stringify(c.save()), again = await NoRules.begun();
    const taken = Installed.within(NoRules.installed, () => Campaign.restore(JSON.parse(kept) as ReturnType<Campaign['save']>));
    expect(JSON.stringify(taken.save())).toBe(kept);
    NoRules.played(again);
    expect(JSON.stringify(again.save())).toBe(kept);
  }));
  it('has plain lives only where no creatures are installed either', () => {
    const half = { ...Installed.current(), id: 'half', lives: undefined };
    expect(() => Installed.within(half, () => Lives.domain)).toThrow('half installs creatures and no lives');
    expect(Installed.within(NoRules.installed, () => Lives.domain)).not.toBe(Lives.domain);
  });
  it('refuses nobody by name, a record made another\'s, and a save that says otherwise who is there', NoRules.reading(async () => {
    await expect(NoRules.begun(' ')).rejects.toThrow('A name may not be empty');
    const c = await NoRules.begun(), store = c.creatureStore, lease = store.acquire([...c.partyIds]);
    expect(() => Installed.within(NoRules.installed, () => { lease.commit([{ ...lease.creatures[0]!, name: 'Bo' }]); }))
      .toThrow('Ama cannot become another');
    lease.release();
    const save = c.save();
    save.state.world = c.world.apply([{ kind: 'retract', call: c.world.related('able')[0]! }]).snapshot;
    expect(() => Installed.within(NoRules.installed, () => Campaign.restore(save))).toThrow('Inconsistent saved facts');
  }));
});
