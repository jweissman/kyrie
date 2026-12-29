import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { DrawnWorld } from '../src/composition/drawn-world';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { Journey } from '../src/session/journey';
import { PlayerView } from '../src/presentation/player-view';
import { Played } from './support/played';
import { GeneratedWorld } from './support/generated';
import { AimSaid } from '../src/presentation/aim-said';
import { Pursuit } from '../src/session/pursuit';
import { Undertakings } from '../src/presentation/undertakings';

// A sister gone under can be asked after at home, and what is found of her is said and seen through: followed, the
// hook had gone quiet at Seolforfyrd with no one to ask (round 6, the register's US-01).
describe('a sister gone under', () => {
  it('is asked after at the inn, and her cloak-pin found where she went in is told', async () => {
    const s = await DrawnWorld.start('kahitude', { origin: 'lost', party: [{ name: 'Gunnvor', raceId: 'dwarf',
      classId: 'cleric' }] }, NodeBundleSource.shared);
    const c = s.campaign, walk = async (to: string) => {
      for (const [p, next] of Journey.way(c.world, c.world.one('at', 'party')!, to)) { await Played.leg(s, `go(${p},${next})`); }
    };
    const choose = (re: RegExp) => PlayerView.choices(c).find(x => re.test(x.choice.id))?.choice.id;
    const told = (e: Awaited<ReturnType<typeof Played.leg>>) =>
      [...(e.perceptions ?? []).map(p => p.text), e.response ?? ''].join(' ');
    // Whoever keeps the inn of the town the company comes into (its merchant where it has none).
    const town = /^region__(.+)_approach$/.exec(c.world.one('at', 'party')!)![1]!;
    const keeper = [`region__${town}_innkeeper`, `region__${town}_merchant`].find(k => c.world.one('at', k))!;
    await walk(c.world.one('at', keeper)!);
    const asked = await Played.leg(s, choose(/origin__sister/)!);
    expect(told(asked)).toMatch(/they left her at /i);
    await walk(c.world.one('at', 'origin__pin')!);
    await Played.perform(s, choose(/^search/)!);
    const xp = () => c.readout.creatures.find(x => c.readout.partyIds.includes(x.id))!.state.experience;
    const before = xp(), taken = await Played.leg(s, choose(/origin__pin/)!);
    expect(told(taken)).toMatch(/On the back you read ['‘]\w+['’], and the day she left/);
    expect(xp()).toBeGreaterThan(before);
  }, 120000);
  // The impatient presser's (OR-12835): the pin had ended the search, the aim gone on to a glass the player had never
  // heard of, and nobody spoke of her again. She is the aim till there is word of her.
  it('is what the company is there for until there is word of her', async () => {
    const s = await DrawnWorld.start('fowigono', { origin: 'lost', party: [{ name: 'Sabine', raceId: 'human',
      classId: 'warrior' }] }, NodeBundleSource.shared), c = s.campaign, w = () => c.world;
    const aims = () => Undertakings.held(c).map(o => o.id);
    const text = (id: string) => c.module.objectives!.find(o => o.id === id)!.text;
    const does = (id: RegExp) => PlayerView.choices(c).find(x => id.test(x.choice.id))!.choice.id;
    const said = (e: Awaited<ReturnType<typeof Played.leg>>) => [...(e.perceptions ?? []).map(p => p.text), e.response ?? ''].join(' ');
    const means = () => w().test(ModuleWriter.call('undertakes', 'party', 'origin__meant'));
    const put = (place: string) => { GeneratedWorld.put(s, place.replace('region__', '')); };
    // An aim is said as something to do, never as how things stand: "You take up an aim: Your sister went into…".
    for (const id of ['origin__gone', 'origin__after_her']) { expect(AimSaid.doing(text(id))).toBe(true); }
    Pursuit.follow(c, 'origin__gone');
    put(w().one('at', 'origin__pin')!);
    const offered = (id: RegExp) => PlayerView.choices(c).some(x => id.test(x.choice.id));
    const lit = async () => { if (offered(/^light_item/)) { await Played.perform(s, does(/^light_item/)); } };
    await lit();
    for (let i = 0; i < 6 && !offered(/origin__pin/); i++) { await Played.perform(s, does(/^search/)); }
    await Played.perform(s, does(/origin__pin/));
    expect(Undertakings.followed(c)?.id).toBe('origin__after_her');
    expect(means()).toBe(true);
    // Whoever keeps the inn knows the pin.
    put(w().one('at', 'region__s1_innkeeper')!);
    expect(said(await Played.leg(s, does(/origin__pin_shown/)))).toMatch(/on her cloak/);
    // At the bottom, where the thing she went down for lies, she left a sheet; and then there is word of her.
    put(w().one('at', 'origin__her_sheet')!);
    await lit();
    expect(said(await Played.leg(s, does(/origin__her_sheet/)))).toMatch(/I am going to follow it/);
    expect(aims()).toContain('origin__word_of_her');
    put(w().one('at', 'region__s1_innkeeper')!);
    expect(said(await Played.leg(s, does(/origin__word_come/)))).toMatch(/She is mending/);
    expect(aims().filter(x => x.startsWith('origin__'))).toEqual([]);
    expect(means()).toBe(false);
  }, 120000);
});
