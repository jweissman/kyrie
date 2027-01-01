import { describe, expect, it } from 'bun:test';
import { WorldAssembler } from '../src/world/world-assembler';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PlaySession } from '../src/session/play-session';
import { PlayerView } from '../src/presentation/player-view';
import { ActionFeedbackView } from '../src/presentation/action-feedback';
import { SkillReading } from '../src/presentation/skill-reading';
import { ScreenModel } from '../src/ui/screen-model';
import { Withheld } from '../src/ui/withheld';
import { SceneModel } from '../src/presentation/scene';
import type { Choice } from '../src/presentation/choice-list';
import { Narrator } from '../src/presentation/narrator';
import { ObservationText, ModuleWriter, type Change } from 'kyr-lang';
import type { CreatureStore } from '../src/creature-store';
import { Played } from './support/played';
import { Called } from './support/called';

// What the page tells a company of what it cannot do yet, and what something would do to it: found playing a1's
// king-barrow with a cleric and a pedlar, who have no brawn, no rope, no pole and no eye for traps. A thing that
// wants what the company lacks says so, and names everything that would do (brawn, or a crowbar); a way to a place
// says what bars every way there (a portal stone; a climb wanting a rope); a trap once understood says what it would
// do to whoever goes first, and where the way it is on goes; and what is here is said to be, the bats as well as
// the goblins.
class Barrow {
  static async start() {
    const w = await WorldAssembler.assemble('a1', NodeBundleSource.shared,
      { origin: 'wanderer', party: [{ name: 'Wenna', raceId: 'human', classId: 'cleric' }] });
    return PlaySession.start(w.path, 'a1', w.source);
  }
  static put(s: PlaySession, place: string) {
    const c = s.campaign as unknown as { world: { apply(c: Change[]): unknown }; commit(w: unknown): void };
    c.commit(c.world.apply([{ kind: 'assert', call: ModuleWriter.call('at', 'party', `region__${place}`) },
      { kind: 'retract', call: ModuleWriter.call('unlit', `region__${place}`) }]));
  }
  // Takes a room's dwellers out of it, so that what is told there is not a fight's.
  static clear(s: PlaySession, ...ids: string[]) {
    const c = s.campaign as unknown as { world: { apply(c: Change[]): unknown }; commit(w: unknown): void };
    c.commit(c.world.apply(ids.map(id => ({ kind: 'retract' as const,
      call: ModuleWriter.call('at', `region__${id}`, `region__${id.replace(/_dwellers(_beside)?$/, '')}`) }))));
  }
  static names(s: PlaySession) { return PlayerView.choices(s.campaign).map(c => c.choice.name); }
  // Every choice the page offers, those opened under others too.
  static every(cs: Choice[]): Choice[] { return cs.flatMap(c => [c, ...Barrow.every(c.children ?? [])]); }
  static wanting(s: PlaySession) {
    return SkillReading.read(s.campaign).wanting.map(w => `${w.choice.name}: ${Withheld.wanting(w)}`);
  }
  static exit(s: PlaySession, to: string) {
    return ScreenModel.build(s.campaign).exits.find(e => e.name === to)?.blocked;
  }
  static async take(s: PlaySession, pattern: RegExp) {
    const c = PlayerView.choices(s.campaign).find(x => pattern.test(x.choice.name));
    if (!c) { throw new Error(`No ${pattern}: ${this.names(s).join(' | ')}`); }
    const before = PlayerView.observe(s.campaign), event = await Played.leg(s, c.choice.id);
    const f = ActionFeedbackView.read(s.campaign, event, before);
    return [f.result, ...f.events.map(e => e.text)].join(' ');
  }
}

describe('what it takes, as the page tells it', () => {
  it('says everything that would free a thing, and what bars every way to a place', async () => {
    const s = await Barrow.start();
    // Whoever holds the way down (OR-11176) taken from it: what bars it besides is the subject.
    Barrow.clear(s, 'w8_barrow_back_stone_dwellers');
    Barrow.put(s, 'w8_barrow_back_stone');
    expect(Barrow.wanting(s)).toContain(
      'Lever the jammed counterweight free: Needs brawn or a crowbar, and the company has neither.');
    expect(Barrow.exit(s, 'the foot of the stair')).toMatch(
      /will not move\. Or by the gap over the portal stone: you would need climbing or a coil of rope\.$/);
    // With a rope, the climb is open, whatever else it might have wanted.
    Barrow.put(s, 's1_shop');
    await Barrow.take(s, /^Buy a coil of rope/);
    Barrow.put(s, 'w8_barrow_back_stone');
    expect(Barrow.names(s)).toContain('Take the gap over the portal stone to the foot of the stair');
  }, 60000);
  it('says where a trap\'s way goes, and once the trap is understood, what it would do to whoever goes first', async () => {
    const s = await Barrow.start();
    // Called by what is seen of it until it is understood (CB-19's UNT-109), then by what it is. Which snare, and on
    // which way of the halls, is the world's own draw (OR-11175): the first there is.
    const rooms = ['stair_foot', 'gallery', 'mourners', 'ossuary', 'embalmers', 'bone_hall'].map(r => `w8_halls_${r}`);
    const risky = () => Barrow.names(s).find(n => /^Risk the .+ on the way to /.test(n)) ?? '';
    for (const room of rooms) {
      Barrow.clear(s, `${room}_dwellers`, `${room}_dwellers_beside`);
      Barrow.put(s, room);
      if (risky()) { break; }
    }
    const [, seen, way] = /^Risk (the .+) on the way to (the [^·]+)$/.exec(risky())!;
    await Barrow.take(s, new RegExp(`^Look closely at ${seen}$`));
    const understood = Barrow.names(s).find(n => n.startsWith('Risk ') && n.includes(` on the way to ${way}`));
    expect(understood).toMatch(/ · it (would hurt|could kill)/);
    expect(understood).not.toContain(seen);
    expect(Barrow.wanting(s).filter(w => w.endsWith(': Needs a ten-foot pole, and the company has none.'))).not.toEqual([]);
  }, 60000);
  it('says the bats are here, as it says the goblins are', async () => {
    const s = await Barrow.start();
    // a1's bats roost in the light-box now (the deep's draws keyed by room since OR-1234), swift ones.
    Barrow.put(s, 'w8_barrow_vent');
    // The bats are told of with whatever else is there (the barrow keeps a phylactery among them, some countries).
    const presence = Narrator.leaf(s.campaign, ScreenModel.build(s.campaign)).presence;
    expect(presence.some(l => /\bthe (swift )?bats\b/i.test(l))).toBe(true);
  }, 60000);
  it('tells a sale as a sale, not as setting the thing down', async () => {
    const s = await Barrow.start();
    // The first thing found below that is taken up at a touch, whoever lives by it gone.
    Barrow.clear(s, 'w8_barrow_chamber_dwellers');
    Barrow.put(s, 'w8_barrow_chamber');
    const thing = Barrow.names(s).flatMap(n => /^Collect (.+)$/.exec(n)?.[1] ?? [])[0]!;
    await Barrow.take(s, new RegExp(`^Collect ${thing}$`));
    Barrow.put(s, 's1_shop');
    // What it fetches is said before it is sold (the follow-up review sold a lamp and learned the price after).
    const offered = Barrow.every(SceneModel.build(ScreenModel.build(s.campaign)).subjects.flatMap(x => x.choices))
      .find(c => c.label === `Sell ${thing}`);
    const coin = () => s.campaign.world.number(ModuleWriter.call('quantity', 'party', 'gold')), before = coin();
    const told = await Barrow.take(s, new RegExp(`^Sell ${thing} to ${Called.town(s).name('merchant')}$`));
    expect(offered?.note).toStartWith(`${coin() - before} coin`);
    // And says what it paid (cold play 2, CL-06).
    expect(told).toContain(`${Called.town(s).name('merchant')} looks ${thing} over and pays you ${coin() - before} coin for it.`);
    expect(told).not.toContain('set down');
  }, 60000);
  it('lets what waits in the next room be heard before the company is in it', async () => {
    const s = await Barrow.start();
    Barrow.put(s, 'w8_halls_bone_hall');
    const heard = () => PlayerView.observe(s.campaign).observations.map(o => o.text).join(' ');
    expect(heard()).toContain('From the ossuary comes the sound of a large body moving');
    // What falls on whoever comes in is heard as what it is: the dead of the mourners' hall are no breathing beast
    // (the follow-up review met a banshee with breathing for its warning).
    // A hollow-stalker has a1's hall since the bestiary's draw grew (DR-608): it lies in wait, and is told by that.
    expect(heard()).toMatch(/Cold air comes out of the mourners' hall|The way to the mourners' hall is too quiet/);
    expect(heard()).not.toContain('breathing, or something like it');
  }, 60000);
  // The follow-up review met a banshee as a fight the moment its room was entered, with no say in how.
  it('lets what falls on whoever comes in be drawn out, and met where the company waits for it, ready', async () => {
    const s = await Barrow.start();
    Barrow.clear(s, 'w8_halls_gallery_dwellers', 'w8_halls_gallery_dwellers_beside');
    Barrow.put(s, 'w8_halls_gallery');
    // The ossuary's holder falls on whoever comes in; whoever warns first, wherever they are, is not drawn.
    const draws = Barrow.names(s).filter(n => n.startsWith('Draw out'));
    expect(draws).toContain('Draw out what is in the ossuary, and wait for it here');
    const draw = PlayerView.choices(s.campaign).find(x => /^Draw out what is in the ossuary/.test(x.choice.name))!;
    const e = await Played.leg(s, draw.choice.id);
    expect(s.campaign.world.one('at', 'region__w8_halls_ossuary_dwellers')).toBe('region__w8_halls_gallery');
    const first = e.combat.find(x => x.type === 'initiative');
    expect(first?.type === 'initiative' && first.order[0]!.id).toBe('region__party_1');
  }, 60000);
  it('offers a remedy only to whoever it would help', async () => {
    const s = await Barrow.start();
    Barrow.put(s, 's4_green');
    await Barrow.take(s, /^Buy bandages/);
    const offered = () => Barrow.names(s).some(n => /^Use bandages$/.test(n));
    expect(offered()).toBe(false);
    const store = (s.campaign as unknown as { creatures: CreatureStore }).creatures;
    const lease = store.acquire([s.campaign.readout.partyIds[0]!]);
    try { lease.creatures[0]!.state.hp -= 3; lease.commit(lease.creatures); } finally { lease.release(); }
    await Played.leg(s, 'wait');
    expect(offered()).toBe(true);
  }, 60000);
  it('goes on from a question into who asked it', () => {
    expect(ObservationText.sentences('‘Murkstede?’ says Hob. ‘Same as ever.’ the castellan nods.'))
      .toBe('‘Murkstede?’ says Hob. ‘Same as ever.’ The castellan nods.');
  });
});
