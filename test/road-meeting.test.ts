import { describe, expect, it } from 'bun:test';
import { EngineHost } from '../web/engine/engine-host';
import type { Frame, Member } from '../src/creation/protocol';
import { PlayTool } from '../src/cli/play-tool';
import { HonestPlayer } from './support/honest-player';
import { DrawnWorld } from '../src/composition/drawn-world';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { ModuleWriter } from 'kyr-lang';
import { PlayerView } from '../src/presentation/player-view';
import { Played } from './support/played';

// Someone met on the way in, with something that wants deciding (the owner, 7 November: a decision on the road that
// reveals your character early, diegetically): the opening sets them apart before the first place, with what can be
// done about them, each by its command (data/origins/prologue.kyrt, Prologue.meeting). Each answer changes something
// that stays: what the company knows of itself (its notes keep it, as the town will), and what it carries or its purse;
// and once answered the meeting is not told again. A thief is offered what a warrior is not. One who begins under a
// roof (a debt, the brothers' errand) meets no one on a road.
class Road {
  static readonly warrior: Member[] = [{ name: 'Aud', raceId: 'human', classId: 'warrior' }];
  static async begin(seed: string, origin = 'wanderer', party = Road.warrior): Promise<{ host: EngineHost; f: Frame }> {
    const host = new EngineHost(() => undefined);
    const f = await host.handle({ kind: 'begin', campaign: 'world', seed, party, origin, apart: true }) as Frame;
    return { host, f };
  }
  static knows(f: Frame): string[] { return f.screen.knowledge.map(k => k.text); }
  static lifts(f: Frame): boolean { return f.leaf.prologue!.meeting!.choices.some(c => /Steal a sack/.test(c.label)); }
  static held(f: Frame): string { return `${f.screen.purse.coin}:${f.screen.purse.rations}:${f.screen.items.length}`; }
}

describe('the meeting on the road in', () => {
  it.each([['kite', 'origin__carter'], ['fen', 'origin__pedlar'], ['elm', 'origin__poacher'], ['mere', 'origin__gatherer'],
    ['s1', 'origin__woodcutter']])(
    'in %s is %s, with answers, and an answer changes what the company knows and holds', async (seed, who) => {
      const { host, f } = await Road.begin(seed);
      const meeting = f.leaf.prologue!.meeting!;
      expect(meeting.who).toBe(who);
      expect(meeting.choices.length).toBeGreaterThanOrEqual(3);
      // The place does not tell the meeting again under the opening.
      expect(f.leaf.situation.join(' ')).not.toContain(meeting.text.slice(0, 40));
      const before = { knows: Road.knows(f), held: Road.held(f) };
      // The second answer is never the one that walks on: a bargain, a sack, holding the boy.
      const after = await host.handle({ kind: 'perform', command: meeting.choices[1]!.command }) as Frame;
      expect(after.leaf.exchange?.lines.length).toBeGreaterThan(0);
      expect(Road.knows(after).filter(k => !before.knows.includes(k)).some(k => /^On the way into/.test(k))
        || Road.held(after) !== before.held).toBe(true);
      expect(after.screen.observed.some(o => o.id === 'origin__meeting')).toBe(false);
      // Whoever the answer sends off is gone from the road: the boy had been told as here under the words that had him
      // gone into the bracken (round 12, B: T24-19); held for the keeper, he goes with the keeper.
      if (who === 'origin__poacher') { expect(after.screen.people.map(p => p.id)).not.toContain(who); }
    }, 120000);
  it('is answered differently by walking on, which the company knows of itself too', async () => {
    const { host, f } = await Road.begin('fen');
    const walk = f.leaf.prologue!.meeting!.choices.at(-1)!;
    expect(walk.label).toMatch(/^Leave /);
    const after = await host.handle({ kind: 'perform', command: walk.command }) as Frame;
    expect(Road.knows(after).join(' ')).toContain('kept to the far side of the road');
    expect(Road.held(after)).toBe(Road.held(f));
  }, 120000);
  it('offers a thief a sack off the cart, which a warrior is not offered', async () => {
    const thief = (await Road.begin('kite', 'wanderer', [{ name: 'Aud', raceId: 'human', classId: 'thief' }])).f;
    const warrior = (await Road.begin('kite')).f;
    expect([Road.lifts(thief), Road.lifts(warrior)]).toEqual([true, false]);
  }, 120000);
  it('is not had by one who begins under a roof', async () => {
    const { f } = await Road.begin('kite', 'debt');
    expect(f.leaf.prologue?.meeting).toBeUndefined();
    expect(f.leaf.prologue?.aim).toMatch(/owe/);
  }, 120000);
});

// The smallest whole loop the game has (OR-10898; the owner, 28 December: "positive obvious loops"): a boast taken up
// on the road into town, a bell fetched out from inside the door of a place underground, and twelve coin counted out
// for it at the inn, played by what the page leads with alone. With the bell in hand the page had led nowhere: the one
// who holds the money had never been met, and no row asked where the aim's own words place them (OR-10897).
describe('the wager, followed by the page', () => {
  it('goes down for the bell, is led home with it, and is paid at the counter', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/warrior/Tam', '--origin',
      'wager']));
    const player = new HonestPlayer(journey.session), homeward: string[] = [];
    const paid = () => journey.session.campaign.world.test({ kind: 'call', name: 'origin__wagerPaid', args: ['party'] });
    for (let acts = 0; acts < 24 && !paid(); acts++) {
      if (journey.session.campaign.following?.id === 'origin__wager_back') {
        homeward.push(player.glanced.glance.acts.find(a => a.continues)?.label ?? 'nothing led');
      }
      if (!await player.step()) { break; }
    }
    expect(homeward.length).toBeGreaterThan(3);
    expect(homeward).not.toContain('nothing led');
    expect(paid()).toBe(true);
    // Nor is the company asked what brought it by whoever has just paid it for that (OR-12098).
    expect(journey.session.campaign.world.related('asks')).toEqual([]);
  }, 60000);
});

// The very first choices (the owner, 19 November, AT-08): help someone or not, and go with companions or alone. The
// one met on the way into the first town, helped, would come along: at the inn, asked, willing, and taken on; not
// asked of one robbed or walked past.
describe('the one met on the way in', () => {
  it('helped, would come along from the inn, and is taken on', async () => {
    const s = await DrawnWorld.start('a1', { origin: 'wanderer', party: [{ name: 'Wenna', raceId: 'human',
      classId: 'warrior' }] }, NodeBundleSource.shared);
    // At the town's inn (the taproom), where the one met goes on to.
    const c = s.campaign, room = c.module.entities.find(e => /_taproom$/.test(e.id) && e.space)!.id;
    const at = (who: string, p: string) => [
      ...c.world.one('at', who) ? [{ kind: 'retract' as const, call: ModuleWriter.call('at', who, c.world.one('at', who)!) }] : [],
      { kind: 'assert' as const, call: ModuleWriter.call('at', who, p) }];
    const ask = () => PlayerView.choices(c).find(x => /^Ask the wagoner whether he would come/.test(x.choice.name));
    c.commitWorld(c.world.apply([...at('party', room), ...at('origin__carter', room)]));
    expect(ask()).toBeUndefined();
    c.commitWorld(c.world.apply([{ kind: 'assert', call: ModuleWriter.call('origin__wayIn', 'origin__cart_righted') }]));
    expect(ask()).toBeDefined();
    await Played.leg(s, ask()!.choice.id);
    const take = PlayerView.choices(c).find(x => /^Ask the wagoner to join the company/.test(x.choice.name));
    expect(take).toBeDefined();
    await Played.leg(s, take!.choice.id);
    expect(c.world.test(ModuleWriter.call('travelsWith', 'origin__carter', 'party'))).toBe(true);
  }, 120000);
  // The pedlar comes along with one who saved his pack or bought it back, never with one who helped themselves to it
  // while he was robbed (the owner's playtest of 19 November, night: he had said "I'd sooner walk with someone who
  // stops for a man in a ditch" to whoever had robbed him). fen is a world whose road has the pedlar on it.
  it('robbed, would not come along', async () => {
    const s = await DrawnWorld.start('fen', { origin: 'wanderer', party: [{ name: 'Wenna', raceId: 'human',
      classId: 'warrior' }] }, NodeBundleSource.shared);
    const c = s.campaign, room = c.module.entities.find(e => /_taproom$/.test(e.id) && e.space)!.id;
    const put = (who: string) => [
      ...c.world.one('at', who) ? [{ kind: 'retract' as const, call: ModuleWriter.call('at', who, c.world.one('at', who)!) }] : [],
      { kind: 'assert' as const, call: ModuleWriter.call('at', who, room) }];
    const ask = () => PlayerView.choices(c).find(x => /^Ask the pedlar whether he would come/.test(x.choice.name));
    c.commitWorld(c.world.apply([...put('party'), ...put('origin__pedlar'),
      { kind: 'assert', call: ModuleWriter.call('origin__wayIn', 'origin__pack_shared') }]));
    expect(ask()).toBeUndefined();
    c.commitWorld(c.world.apply([{ kind: 'assert', call: ModuleWriter.call('origin__wayIn', 'origin__pack_saved') }]));
    expect(ask()).toBeDefined();
  }, 120000);
});
