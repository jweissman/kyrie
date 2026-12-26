import { describe, expect, it } from 'bun:test';
import { WorldAssembler } from '../src/world/world-assembler';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PlaySession } from '../src/session/play-session';
import { PlayerView } from '../src/presentation/player-view';
import { ModuleWriter } from 'kyr-lang';
import type { CreatureStore } from '../src/creature-store';
import { GeneratedWorld } from './support/generated';
import { Played } from './support/played';

// Orsino's things through one expedition (the owner, 6 November: several Orsino-derived objects discovered, taken
// home, appraised, sold, equipped or used): h8's Delvers' mine holds a stone of Orsino's gemstone in the stores (its
// worth by its cut, size and clarity), a golden idol of his in the drowned furnace and a wonder of his to wear in the
// breach below (which they are is the world's own draw, OR-11175: each named by where it lies). The company takes them
// up, wears the wonder, walks home to the town at s1, sells the stone to the jeweller at half its worth, and has the
// idol appraised.
class Expedition {
  static async start() {
    const w = await WorldAssembler.assemble('h8', NodeBundleSource.shared, { origin: 'wanderer',
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] });
    return PlaySession.start(w.path, 'h8', w.source);
  }
  static choose(s: PlaySession, pattern: RegExp) {
    const c = PlayerView.choices(s.campaign).find(x => pattern.test(x.choice.name));
    if (!c) { throw new Error(`No choice like ${pattern}: ${PlayerView.choices(s.campaign).map(x => x.choice.name).join(" | ")}`); }
    return Played.leg(s, c.choice.id);
  }
  static gold(s: PlaySession) { return s.campaign.world.number(ModuleWriter.call('quantity', 'party', 'gold')); }
  static kind(s: PlaySession, item: string) { return s.campaign.world.one('itemKind', `region__${item}`)!; }
  static async take(s: PlaySession, room: string, things: RegExp[]) {
    GeneratedWorld.put(s, room);
    // Whoever lives there taken out of it (the furnace's xill since OR-1230): the things are the subject.
    const c = s.campaign as unknown as { world: { apply(c: unknown[]): unknown }; commit(w: unknown): void };
    c.commit(c.world.apply(s.campaign.world.related('at').filter(r => r.args[1] === `region__${room}` && r.args[0] !== 'party'
      && s.campaign.module.entities.some(e => e.id === r.args[0] && e.type === 'group'))
      .map(r => ({ kind: 'retract', call: ModuleWriter.call('at', ...r.args) }))));
    await Played.leg(s, 'wait');
    if (PlayerView.choices(s.campaign).some(x => x.choice.name === 'Light a torch')) {
      await Expedition.choose(s, /^Light a torch$/);
    }
    for (const thing of things) { await Expedition.choose(s, thing); }
  }
}

describe('an expedition among Orsino\'s things', () => {
  it('finds a stone, an idol and a wonder below, wears the wonder, and sells what is worth selling at home', async () => {
    const s = await Expedition.start();
    type Made = NonNullable<ReturnType<typeof made>>;
    const named = (item: string) => s.campaign.module.entities.find(e => e.id === `region__${item}`)!.name;
    const made = (item: string) => s.campaign.catalog.definition(Expedition.kind(s, item))!;
    const [gem, idol, helm] = ['w9_haulage_stores_gem0', 'w9_drowned_furnace_find1', 'w9_breach_hollow_find0'];
    const [stone, jewel, wonder] = [gem, idol, helm].map(made) as [Made, Made, Made];
    expect([stone.name, stone.portrait]).toEqual([named(gem), expect.stringMatching(/^gems\//)]);
    expect(stone.description).toMatch(/^An? [\w ]+ gemstone, [\w-]+-cut, [\w ]+\.$/);
    expect([jewel, wonder].map(w => w.source.orsino)).toEqual(
      [expect.stringMatching(/^junk:/), expect.stringMatching(/^equipment:/)]);
    for (const item of [gem, idol, helm]) {
      await Expedition.take(s, item.replace(/_(gem|find)\d$/, ''), [new RegExp(`^Collect ${named(item)}`)]);
    }
    await Expedition.choose(s, new RegExp(`^Equip ${named(helm)}$`));
    const store = (s.campaign as unknown as { creatures: CreatureStore }).creatures;
    expect(store.get(s.campaign.state.partyIds[0]!).state.inventory?.filter(i => i.equipped).map(i => i.definition))
      .toContain(Expedition.kind(s, helm));
    // Home by the ways the world joins them, from the mine's mouth to the jeweller's.
    GeneratedWorld.put(s, 'w9_adit_adit');
    await Played.leg(s, 'wait');
    await GeneratedWorld.travel(s, 's1_jewelry');
    expect(s.campaign.world.one('at', 'party')).toBe('region__s1_jewelry');
    const gold = Expedition.gold(s);
    await Expedition.choose(s, new RegExp(`^Sell ${named(gem)} to `));
    expect(Expedition.gold(s)).toBe(gold + Math.floor(stone.value! / 2));
    // The idol is worth more than the jeweller has by him: he says how much, and the company keeps it.
    const told = await Expedition.choose(s, new RegExp(`^Show ${named(idol)} to `));
    expect(told.response).toContain(`Worth ${jewel.value} coin, that`);
  }, 240000);
});
