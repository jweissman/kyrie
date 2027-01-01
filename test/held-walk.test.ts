import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { TownTally, type TallyKind } from '../src/world/town-tally';
import { PlayerView } from '../src/presentation/player-view';
import { AimKindle } from '../src/presentation/aim-kindle';
import { Pursuit } from '../src/session/pursuit';
import { Crossings } from './support/crossings';
import { HeldWalk } from './support/held-walk';
import { HonestPlayer } from './support/honest-player';
import { LevelEarned } from './support/level-earned';
import { TallyTown as T } from './support/tally-town';
import { Tiny } from './support/tiny';
import { Undertaken } from './support/undertaken';

// The instrument that holds to one undertaking (OR-11282) and tells a coming back from a wandering back (OR-11283), on
// the town's tally-board in small (TallyTown): what it records as work is taken, what it says each press gave toward
// that, and the first press that gave nothing. What it reads of whole lives is the census's, not a spec's.
class Board {
  // A town by the kind of its first job: a mark to chalk, or a lost tally-hand's stick to bring back.
  static key(kind: TallyKind): string {
    return Array.from({ length: 80 }, (_, i) => `k${i}`).find(k => TownTally.jobs(T.town(k))[0]!.kind === kind)!;
  }
  static readonly matter = '?^Ask Finnan how things are';
  static async taken(kind: TallyKind): Promise<{ t: Tiny; player: HonestPlayer; work: Undertaken }> {
    const t = await T.start(this.key(kind), 30);
    await t.play(this.matter);
    const player = new HonestPlayer(t.session);
    const ask = PlayerView.choices(t.campaign).find(r => r.choice.name === 'Ask Finnan what work there is')!;
    return { t, player, work: (await Undertaken.by(player.glanced, ask.choice.id))! };
  }
}

describe('an undertaking held to from the page', () => {
  it('is known by who gave it, what was promised and what ends it, and is led every press of the way to its pay', async () => {
    const { t, player, work } = await Board.taken('mark'), paid = ModuleWriter.call('t__oak_paid', 't__oak_job1');
    expect([work.kind, work.of, work.over]).toEqual(['job', 't__oak_innkeeper', false]);
    expect(work.promised).toMatch(/mark in the/);
    const walk = await HeldWalk.of(player, work, 40);
    expect([walk.stopped, walk.lost, walk.untrue]).toEqual([undefined, undefined, undefined]);
    expect([work.over, t.world.test(paid)]).toEqual([true, true]);
    expect(new Set(walk.presses.map(p => p.kept))).toEqual(new Set(['step']));
  }, 20_000);
  // A job asked for is not followed over a story's aim the player follows (gold-follows-the-job), and its gold is that
  // aim's: PursuitWalk, which takes any gold, reads such a walk as never lost. Asked for, it has a row to be taken up
  // by while the company is there (Undertakings.raised) and in the town's streets (DR-652), and none once it is out of
  // the town after the other.
  it('is lost at the first press whose gold is another aim\'s, with the place, the rows and why', async () => {
    const t = await T.start(Board.key('mark'), 30, ['Place moor "the moor" is room outdoors.',
      'Passage lane "the lane" is path between oak_green and moor.', 'Place cairn "the cairn" is room outdoors.',
      'Passage track "the track" is path between moor and cairn.',
      'Objective vigil when not been(party, cairn) toward cairn "Sit the vigil at the cairn.".']);
    await t.play(Board.matter);
    Pursuit.follow(t.campaign, 't__vigil');
    const asking = new HonestPlayer(t.session);
    const ask = PlayerView.choices(t.campaign).find(r => r.choice.name === 'Ask Finnan what work there is')!;
    const work = (await Undertaken.by(asking.glanced, ask.choice.id))!;
    const resolved = { kept: 'step', by: expect.stringMatching(/^Resolve to/) };
    expect(work.given(asking.glanced)).toMatchObject(resolved);
    await t.play('To the green');
    expect(work.given(new HonestPlayer(t.session).glanced)).toMatchObject(resolved);
    await t.play('To the moor');
    const player = new HonestPlayer(t.session), walk = await HeldWalk.of(player, work, 1);
    expect(walk.lost).toMatchObject({ n: 0, place: 't__moor', follows: 't__vigil',
      by: 'held, in the Notes alone; the page follows t__vigil' });
    expect(walk.lost!.rows).toContain('*To the cairn');
  }, 20_000);
  // Sent on an errand while what they chose is beyond them, and the errand done: nothing is followed, and the page
  // names the one that waits (OR-13501). Written lost, for the census read no more than the aim followed (OR-13696).
  it('is barred, and not lost, where nothing is followed and the page says that it waits', async () => {
    const t = (await Tiny.start(`Place yard "the yard" is room outdoors. Place barrow "the barrow" is site.
      Place mouth "the barrow's mouth" is room within barrow outdoors. Place den "the den" is room within barrow indoors.
      Passage track "the track" is path between yard and mouth. Passage crack "the crack" is path between mouth and den.
      Person dead "the restless dead" at den { Role "bones, and awake". Species wolf. Numbers 6. Level 5. Lair den. }
      Relation delved(group). Relation told(group).
      Rule telling when at(party, yard) and been(party, mouth) and not told(party) { Assert told(party). }
      Objective delve when not delved(party) toward barrow "Bring the ring up out of {barrow}.".
      Objective tell when not told(party) toward yard "Take word of the dead home to {yard}.".
      Company party "You" of 1 at yard.`, { horizon: ['needs', 'inhabitants', 'conflict'] })).follow('delve');
    const glanced = () => new HonestPlayer(t.session).glanced, delve = Undertaken.now(glanced())!;
    await t.perform('go(t__track,t__mouth)');
    t.follow('tell');
    await t.perform('go(t__track,t__yard)');
    expect(t.campaign.following).toBeUndefined();
    expect(delve.given(glanced())).toMatchObject({ kept: 'bar',
      by: expect.stringMatching(/^An aim you set aside waits: Bring the ring up out of the barrow\./) });
    // Another nobody set aside, held and named by no line, is lost still.
    Pursuit.follow(t.campaign, 't__delve');
    Pursuit.follow(t.campaign);
    expect(delve.given(glanced()).kept).toBe('nothing');
  }, 20_000);
  // "Your aim" is the aim followed. The words are put on the page here, which says them truly of its own accord.
  it('has words that its aim waits against an act of its own here, and never against those of an aim beside it', async () => {
    const t = await Tiny.start(`Place yard "the yard" is room outdoors. Place hill "the hill" is room outdoors.
      Relation searched(group). Company party "You" of 1 at yard.
      Action search(actor: group) "Search the drain" { Requires at(actor, yard) and not searched(actor). Time 5 minutes.
        On success { Assert searched(actor). } }
      Objective drain when not searched(party) toward yard "Search the drain.".
      Objective climb when not been(party, hill) toward hill "Climb the hill.".`, { horizon: ['conflict'] });
    const page = (aim: string) => {
      t.follow(aim);
      const g = new HonestPlayer(t.session).glanced;
      const glance = { ...g.glance, acts: [], continuance: { ...g.glance.continuance, said: 'Your aim waits.' } };
      return Object.create(g, { glance: { value: glance } }) as typeof g;
    };
    const own = page('drain'), drain = Undertaken.now(own)!;
    expect([drain.given(own).passed, drain.given(page('climb')).passed]).toEqual(['Search the drain', undefined]);
  }, 20_000);
  // The dark and the wounded come before any undertaking, followed or not, and the page says so over the row it leads
  // with: three of five threads written lost were under these words (OR-13697).
  it('is barred, and not lost, where a light or the wounded come first and nothing is followed', async () => {
    const t = (await Tiny.start(`Place scarp "the scarp" is wilderness. Place foot "the foot" is room within scarp outdoors.
      Place ledge "the ledge" is room within scarp outdoors. Place barrow "the barrow" is site.
      Place den "the den" is room within barrow underground 1 down. Initially Assert unlit(den).
      Passage climb "the wet climb" is path between foot and ledge. Passage crack "the crack" is path between foot and den.
      Hazard ice_fall "the ice" means "Deal (8) bludgeoning damage to party.".
      Thing ice "ice on the links" on climb {
        State icy dangerous "Ice glazes the links of the climb.". State broken "The ice on the links is broken.".
        Hurts with ice_fall when icy then broken.
      }
      Relation delved(group). Relation paid(group). Objective toll when not paid(party) toward ledge "Pay the toll at {ledge}.".
      Objective delve when not delved(party) toward barrow "Bring the ring up out of {barrow}.".
      Company party "You" of 2 at foot. Goal false.`, { horizon: ['needs', 'probing', 'services', 'belongings'], party: [
      { name: 'Hild', raceId: 'human', classId: 'warrior' },
      { name: 'Aud', raceId: 'human', classId: 'mage' }] as never })).follow('delve');
    const glanced = () => new HonestPlayer(t.session).glanced, delve = Undertaken.now(glanced())!;
    Pursuit.follow(t.campaign);
    await t.perform('go(t__crack,t__den)');
    expect(glanced().glance.continuance?.said).toBe(AimKindle.said);
    expect(delve.given(glanced())).toEqual({ kept: 'bar', by: 'first: Light a torch' });
    await t.play('Light a torch', 'To the foot');
    await t.perform('risk(t__ice,t__member_party_2)');
    expect(glanced().glance.continuance?.said).toContain('Aud is down');
    expect(delve.given(glanced())).toMatchObject({ kept: 'bar', by: expect.stringMatching(/^first: .*Aud/) });
  }, 20_000);
  // The first level's far side reached, and the bottom still to find: the one aim is met, as the page says, and the
  // page goes on to the other, which is held to in its turn. It had been written left short of its end, and so had the
  // bottom after it (s0's warrior and four more of sixteen lives; OR-12931).
  const stair = (...aims: string[]) => Tiny.start(`Place mouth "the mouth" is room outdoors.
  Place first "the first level" is room outdoors. Place last "the bottom" is room outdoors.
  Passage stair "the stair" is path between mouth and first. Passage shaft "the shaft" is path between first and last.
  Company party "You" of 1 at mouth.
  Relation paid(group). ${aims.join(' ')}
  Objective vigil when not been(party, last) toward last "Sit the vigil at the bottom.".`, { horizon: ['conflict'] });
  const read = (t: Tiny, first: Undertaken) => {
    const { glanced } = new HonestPlayer(t.session);
    return [first.over, first.wentOn(glanced), glanced.screen.aims?.find(a => a.followed)?.id];
  };
  it('is over as its own aim is met and the page goes on to its next part, and not where the page follows another', async () => {
    const t = await stair('Objective old_barrow_down when not been(party, first) toward first "Find the way through the first level.".',
      'Objective old_barrow_bottom when been(party, first) and not been(party, last) toward last "Find the bottom.".');
    Pursuit.follow(t.campaign, 't__old_barrow_down');
    const down = Undertaken.now(new HonestPlayer(t.session).glanced)!;
    expect(read(t, down)).toEqual([false, false, 't__old_barrow_down']);
    await t.play('To the first level');
    expect(read(t, down)).toEqual([false, true, 't__old_barrow_bottom']);
    Pursuit.follow(t.campaign, 't__vigil');
    expect(read(t, down)).toEqual([false, false, 't__vigil']);
  }, 20_000);
  it('is not over where its first aim is led on to another for the same end', async () => {
    const t = await stair('Objective old_wager_go when not been(party, first) until paid(party) toward first "Bring the bell out of the first level.".',
      'Objective old_wager_back when been(party, first) and not paid(party) until paid(party) toward mouth "Take the bell to Finnan.".');
    Pursuit.follow(t.campaign, 't__old_wager_go');
    const wager = Undertaken.now(new HonestPlayer(t.session).glanced)!;
    await t.play('To the first level');
    expect(read(t, wager)).toEqual([false, false, 't__old_wager_back']);
  }, 20_000);
  // The perk a level brings is asked for first on every page until it is taken, before the aim's own row, and a led
  // life held to never took one: the rest of it was read so.
  it('is gone on with by a player who takes the perk the page asks for first, and by no other', async () => {
    const taken = async (perks: boolean) => {
      const t = await Tiny.start(`Place inn "the inn" is room indoors.
  Company party "You" of 1 at inn. Initially Set quantity(party, gold) to 5.
  Person keeper "Branwen" at inn { Profession priest. Peaceable. Offers lodging "a pallet by the fire" for 1 coin. }
  Goal false.`, { horizon: ['services', 'needs', 'inhabitants'],
        party: [{ name: 'Tam', raceId: 'human', classId: 'warrior' }] });
      LevelEarned.by(t.campaign);
      await t.perform(PlayerView.choices(t.campaign).find(r => r.choice.id.startsWith('take_lodging('))!.choice.id);
      const player = Object.assign(new HonestPlayer(t.session), { perks });
      const asks = () => t.look(true).glance.offer?.primary.filter(o => o.command?.startsWith('take_perk(')).length;
      const asked = asks();
      await player.step();
      return [asked, asks()];
    };
    expect([await taken(true), await taken(false)]).toEqual([[3, 0], [3, 3]]);
  }, 20_000);
  it('tells a wait and a bar, each with its reason, from words that say only that nothing goes on', () => {
    const kept = (said: string) => Undertaken.told(said).kept;
    expect(kept('Your aim waits for its day, tomorrow.')).toBe('wait');
    expect(kept('There are three of you now: the old workings can be tried again.')).toBe('wait');
    expect(kept('Your aim waits: The old stones: the wolves are there, and beyond the company as it is; more hands, or more seasoning, first.')).toBe('bar');
    expect(kept('The keeper of the vault stands in your aim\'s way, and will not let you by.')).toBe('bar');
    expect(kept('The way toward Coldfountain is known, but nothing here goes on along it now.')).toBe('nothing');
    expect(Undertaken.told('Words nobody has listed.').by).toMatch(/^said, and unlisted/);
  });
});

// A favour is no aim (ProcessAsks): answered, its answer done, and what comes of it hours after.
describe('a favour answered', () => {
  const town = `Place green "the green" is room outdoors.
    Place moor "the moor" is room outdoors.
    Passage lane "the lane" is path between green and moor taking 10 minutes.
    Person hob "Hob Ware" at green { Role "a drover". Ancestry human. Calling warrior. Level 2. Peaceable. Pronouns he. }
    Company party "You" of 1 at green. Initially Set quantity(party, gold) to 9.
    Action take(actor: group, who: group) "Take {who} on" { Requires able(actor) and at(actor, green) and at(who, green)
        and distinct(actor, who) and not travelsWith(who, actor). Time 1 minute.
      Resolve enlist(who, actor). On success { Assert travelsWith(who, actor). Retract at(who, green). } }
    Stage favour "a favour" of tin-bird at ?here when travelsWith(?who, party)
      and at(party, ?here) and hasStopped(party) and mayAsk(?who) { asker bound to ?who. }`;
  it('is of whoever asked it, and over once what was to come of it has come', async () => {
    const t = await Tiny.start(town, { horizon: ['bonds', 'conflict', 'inhabitants', 'belongings', 'care', 'probing'], seed: 'a' });
    await t.play('Take Hob Ware on', 'Wait an hour', 'To the moor', 'Wait an hour');
    const player = new HonestPlayer(t.session), rows = PlayerView.choices(t.campaign);
    const pay = rows.find(r => /^Add six coins/.test(r.choice.name))!;
    const favour = (await Undertaken.by(player.glanced, pay.choice.id))!;
    expect([favour.kind, favour.of, favour.over]).toEqual(['favour', 't__hob', false]);
    expect(favour.promised).toStartWith('Add six coins to Hob Ware\'s four');
    for (let hours = 0; hours < 6 && !favour.over; hours++) { await t.play('Wait an hour'); }
    expect(favour.over).toBe(true);
  }, 20_000);
});

describe('a place come to again', () => {
  it('is ground lost empty-handed, and none carrying what was asked for', async () => {
    const { t } = await Board.taken('lost'), walk = new Crossings(t.session), ledge = 't__oak_ud';
    const go = async (...steps: string[]) => { for (const s of steps) { await t.play(s); walk.after(false); } };
    const down = '^Down to the stair under the fallen stones$', up = '^(To|Back to|Up to|Out to) the green$';
    await go('^To the green$', down, up, down);
    expect(walk.all.filter(x => x.place === ledge).map(x => [x.as, x.with])).toEqual([['empty', []]]);
    const rooms = ['oak_ud_a', 'oak_ud_b', 'oak_ud_c'], on = rooms.slice(0, rooms.indexOf(TownTally.jobs(T.town(Board.key('lost')))[0]!.room) + 1);
    const way = (id: string) => `^(To|Down to|Up to|Back to|Out to|In to|On to|Into) ${T.names[id]}$`;
    await go('?^a torch: Light', ...on.map(way), '^Search here', 'tally-stick', ...on.slice(0, -1).reverse().map(way), way('oak_ud'));
    const back = walk.all.filter(x => x.place === ledge).at(-1)!;
    expect([back.as, back.with.some(x => x.includes('ownedItem(t__oak_job1_stick'))]).toEqual(['got', true]);
    expect(walk.empty.map(x => x.place)).toEqual(['t__oak_green', ledge]);
  }, 20_000);
});
