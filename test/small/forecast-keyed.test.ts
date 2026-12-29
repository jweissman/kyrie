import { beforeEach, describe, expect, it } from 'bun:test';
import { PlaySession } from '../../src/session/play-session';
import { ForecastTool } from '../../src/cli/forecast-tool';
import { DangerSense } from '../../src/presentation/danger-sense';
import { ForecastKeys } from '../../src/presentation/forecast-key';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { Tiny } from '../support/tiny';
import { ItemCatalog } from '../../src/item-catalog';
import type { KindsMade } from 'kyr-lang';
import type { Campaign } from '../../src/campaign/campaign';
import type { Creature } from '../../src/creature';
import type { CreatureStore } from '../../src/creature-store';

// A fight's forecast is kept by what it depends on (OR-7320; ForecastKey): the band and who fights it, each as they
// stand (the stable forecast random identity its trials are seeded by), where it is fought, what each can do, and the
// rules it is fought under. Kept, it reads as it would were it made afresh; any of them changed, it is made again; and
// one campaign's forecasts are never read in another (campaign isolation).
const party = [{ name: 'Wenna', raceId: 'human', classId: 'warrior' },
  { name: 'Wenna 2', raceId: 'human', classId: 'warrior' }];
const begun = async (seed = 'forecast') => (await PlaySession.start('test/fixtures/ford-road/campaign.json', seed,
  NodeBundleSource.shared, party)).campaign;
// What each band's forecast says, here and in its own room, and how many fights it took to say it.
const told = (campaign: Campaign, order: 'here first' | 'there first') => {
  const from = DangerSense.played, out = ForecastTool.bands(campaign).map(band => {
    const there = order === 'there first' ? DangerSense.there(campaign, band) : undefined;
    const here = DangerSense.reckon(campaign, band);
    return { band, here, there: there ?? DangerSense.there(campaign, band) };
  });
  return { out, played: DangerSense.played - from };
};
// The campaign's kinds with one more, or one of its own made otherwise.
const joined = (c: Campaign, id: string, made: object) => ItemCatalog.among(c.module.catalog as KindsMade, { items: {
  [id]: { ...c.catalog.definition(id) ?? { description: 'A thing of the story.', category: 'gear', value: 1 }, ...made },
} } as unknown as KindsMade);
// One of the company under this condition alone, or none.
const lit = (c: Campaign, who: string, id?: string) => {
  const store = (c as unknown as { creatures: CreatureStore }).creatures, lease = store.acquire([who]);
  try {
    lease.creatures[0]!.state.conditions = id ? [{ id, remaining: 1, clock: 'until-removed', source: who }] : [];
    lease.commit(lease.creatures);
  } finally { lease.release(); }
  c.refreshProjection();
};

describe('a forecast kept by what it depends on', () => {
  // Each begins with nothing kept: another spec's game of the same world and life is the same game.
  beforeEach(() => { DangerSense.forget(); });
  // The burned men of s0's barrow were "no match" to three by a torch, and by a candle "you could fall" (OR-11623).
  it('is one fight by a torch, a candle or no flame, and another for one laid on their back', async () => {
    const c = await begun(), first = told(c, 'here first'), wenna = c.readout.partyIds[0]!;
    const under = (id?: string) => { lit(c, wenna, id); return told(c, 'here first'); };
    // Nor is it another for whatever else only lends them something to do about the world: old letters read, a lock
    // opened (OR-13453: each fight of a page played again for a cleric who read the marks on a wall).
    for (const idle of ['torchlit', 'candlelit', 'lit', 'lettered', 'unbarring', undefined]) {
      expect(under(idle)).toEqual({ ...first, played: 0 });
    }
    expect(under('prone').played).toBeGreaterThan(0);
  });
  // And the fight a band falls on the company with, foreseen from two rooms off with the torch in one hand and come to
  // with it in another's: its row had said what the first of them reckoned, whichever that was (OR-11926).
  it('is one fight when the band falls on the company, whoever has the torch', async () => {
    const c = (await Tiny.start(`Place lair "the side chamber" is room underground.
      Person rats "the rats" at lair { Role "rats". Species rat. Numbers 6. Level 1. Temperament ambush. Lair lair. }
      Company party "You" of 2 at lair.
      Goal false.`, { horizon: ['inhabitants', 'canon'], party })).campaign;
    const [one, two] = c.readout.partyIds as [string, string];
    const upon = ([first, second]: (string | undefined)[]) => {
      lit(c, one, first); lit(c, two, second);
      DangerSense.forget();
      const from = DangerSense.played, said = DangerSense.assault(c, 't__rats');
      return { said, played: DangerSense.played - from };
    };
    const by = [['torchlit', undefined], [undefined, 'torchlit'], [undefined, undefined]].map(upon);
    expect(by[0]!.played).toBeGreaterThan(0);
    expect(by.slice(1)).toEqual([by[0]!, by[0]!]);
  }, 30000);
  it('reads kept as it reads made afresh, in either order', async () => {
    const a = await begun(), first = told(a, 'here first'), again = told(a, 'here first');
    expect(first.played).toBeGreaterThan(0);
    expect(again.played).toBe(0);
    expect(again.out).toEqual(first.out);
    // Every forecast let go, they are made again, in the other order, and say the same.
    DangerSense.forget();
    const afresh = told(a, 'there first');
    expect(afresh.played).toBe(first.played);
    expect(afresh.out).toEqual(first.out);
  }, 30000);

  // Another game's are its own (campaign isolation), and each game's stand while the other is reckoned: let go at every
  // turn of the other, two games reckoning ahead were never done (OR-11338).
  it('is no other game\'s, and stands while another is reckoned', async () => {
    const a = await begun(), first = told(a, 'here first');
    expect(told(await begun('another life'), 'here first').played).toBeGreaterThan(0);
    const back = told(a, 'here first');
    expect(back.played).toBe(0);
    expect(back.out).toEqual(first.out);
  }, 30000);

  it('is made again when what it depends on changes', async () => {
    const campaign = await begun(), band = 'world__wolf';
    const before = DangerSense.reckon(campaign, band)!, from = DangerSense.played;
    expect(DangerSense.reckon(campaign, band)).toBe(before);
    expect(DangerSense.played).toBe(from);
    // A sword put down is another fight.
    const drop = campaign.offered().find(o => o.id.startsWith('put_item(') && o.id.includes('longsword'))!;
    campaign.execute(drop.id);
    DangerSense.reckon(campaign, band);
    expect(DangerSense.played).toBeGreaterThan(from);
  }, 30000);

  it('names each dependency in its key', async () => {
    const campaign = await begun(), fighters = campaign.readout.creatures.slice(0, 2) as Creature[];
    const key = ForecastKeys.of('seed', { laws: [], ground: 'stair' }, fighters, campaign.catalog);
    const id = ForecastKeys.id(key), differs = (k: typeof key) => expect(ForecastKeys.id(k)).not.toBe(id);
    // The same, written in another order, is the same key.
    const reordered = ForecastKeys.of('seed', { ground: 'stair', laws: [] }, fighters, campaign.catalog);
    expect(ForecastKeys.id(reordered)).toBe(id);
    differs(ForecastKeys.of('seed 2', { laws: [], ground: 'stair' }, fighters, campaign.catalog));
    differs(ForecastKeys.of('seed', { laws: [], ground: 'stair', moment: 'sprung' }, fighters, campaign.catalog));
    const readied = fighters.map((c, i) => i ? c : { ...c, state: { ...c.state, learnedAbilities: ['sweep'] } });
    differs(ForecastKeys.of('seed', { laws: [], ground: 'stair' }, readied, campaign.catalog));
    // And the sword in hand, made otherwise by the campaign's own modules.
    const heavier = joined(campaign, 'longsword', { weapon: { damage: '3d12', type: 'slashing' } });
    differs(ForecastKeys.of('seed', { laws: [], ground: 'stair' }, fighters, heavier));
  }, 30000);

  // A story taken up between two pages brings its own kinds of thing (its letter, its key): the rules numbered by the
  // whole catalog, every forecast had been let go for them, 420 fights played again on a page of s4's mage (OR-13220).
  it('stands as a story brings kinds nobody there is or holds, and is made again for one of theirs made otherwise',
    async () => {
      const campaign = await begun(), first = told(campaign, 'here first');
      const by = (catalog: ItemCatalog) =>
        told(Object.create(campaign, { catalog: { value: catalog } }) as Campaign, 'here first');
      expect(first.played).toBeGreaterThan(0);
      expect(by(joined(campaign, 'a_story_letter', { name: 'a letter' }))).toEqual({ ...first, played: 0 });
      expect(by(joined(campaign, 'longsword', { weapon: { damage: '3d12', type: 'slashing' } })).played)
        .toBeGreaterThan(0);
      // Back to the rules it had, what was reckoned by them is there still.
      expect(told(campaign, 'here first').played).toBe(0);
    }, 30000);
  // What works for its bearer unworn is a part of the fight: a black card in the pack, as one on.
  it('is made again for a charm taken into the pack, and not for a thing of no use in a fight', async () => {
    const campaign = await begun(), fighters = campaign.readout.creatures.slice(0, 2) as Creature[];
    const charm = ItemCatalog.canon.ids.find(id => ItemCatalog.canon.get(id).charm)!;
    const key = (definition: string) => ForecastKeys.id(ForecastKeys.of('seed', {}, fighters.map((c, i) => i ? c
      : { ...c, state: { ...c.state, inventory: [...c.state.inventory ?? [], { id: 'found', definition }] } }) as
      Creature[], campaign.catalog)), bare = ForecastKeys.id(ForecastKeys.of('seed', {}, fighters, campaign.catalog));
    expect([key('rope') === bare, key(charm) === bare]).toEqual([true, false]);
  }, 30000);
});
