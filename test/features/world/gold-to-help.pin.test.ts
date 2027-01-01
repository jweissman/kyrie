import { describe, expect, it } from 'bun:test';
import { EngineHost } from '../../../web/engine/engine-host';
import { MenuModel } from '../../../src/frame/menu-model';
import type { Frame } from '../../../src/creation/protocol';
import { GoldFollower } from '../../support/gold-follower';
import { GeneratedWorld } from '../../support/generated';
import { Walked } from '../../support/walked';
import { Attest } from '../../../src/presentation/attest';
import { Undertakings } from '../../../src/presentation/undertakings';
import { ModuleWriter } from 'kyr-lang';
import { ImpatientWalk } from '../../support/impatient-walk';
import { refused } from '../../support/mill-journey';
import { RailMarks } from '../../../src/frame/rail-marks';
import { Fold } from '../../../src/presentation/fold';

// Feature pins: see test/features/choice/consequence.pin.test.ts. World › Gold to the help (the owner's play of 3
// December: "I accepted two quests but nothing was giving me gold anywhere"; OR-7350). A lone warrior come with the
// brothers' letter, the jar of day the aim: at the fallen stones the engine reckons the aim's fight beyond one alone
// ("ask Alma, at the stair under the fallen stones, to go with you"), and every way toward the fight had its aim's
// reasons taken off (OR-412), the way down to Alma led for her company alone: the gold ended there, and its successor
// was nowhere. The help is now the aim's next step, in gold: the way to her, the talk with her, the asking inside it,
// as every client reads it (the glance's continuance, the question's marks), until she goes along. Who waits there is
// the country's own draw (Elswith, since what is above ground is drawn with the country in its key: OR-11177), and is
// read here from what the page says to ask. The way there is down through the crypt under the church, in the village
// (DR-510, 28 December), the one fight that holds it taken as the player's own (GoldFollower.fight).
describe('World › Gold to the help', () => {
  it('leads one alone from the shrine to the stair and to the help there by gold, and she goes along', async () => {
    const host = new EngineHost(() => undefined);
    // The town's gold thread; contested openings are proved by the-contested-opening pin.
    let f = await host.handle({ kind: 'begin', campaign: 'world', seed: 'pufopude', origin: 'order', opening: 'none',
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] }) as Frame;
    // Nobody nearer than the stair is looking for work (OR-12618: she would ask them first).
    GeneratedWorld.unhired(host.played!);
    const jar = (x: Frame) => x.screen.aims?.find(a => a.id.endsWith('_ud_bane_aim'));
    const walked: string[] = [], helped: string[] = [], asked = new Set<string>();
    for (let acts = 0; acts < 40 && f.screen.party.length < 2; acts++) {
      const rows = GoldFollower.rows(f), gilt = rows.filter(x => x.tone === 'gold');
      const gold = gilt.find(x => x.row.command)?.row ?? gilt.flatMap(x => x.row.children ?? []).find(c => c.command);
      const follow = GoldFollower.taking(f);
      const glance = f.leaf.glance;
      // Once the jar is the aim followed, the gold is never gone, in a talk or out of one.
      if (jar(f)?.followed) { walked.push(`${f.screen.place.name}: ${gold?.label ?? 'nothing gold'}`); }
      const help = glance?.need?.map(n => /(?:beyond you alone:|Before you go in alone,) ask ([^,]+),/.exec(n)?.[1])
        .find(who => who);
      if (glance && help) {
        asked.add(help);
        helped.push(gold?.label ?? 'nothing gold');
        // The help is the step the glance names, as the terminal and the runner read it (Runner.going).
        if (!f.question?.talk) { expect(glance.continuance?.kind).toBe('gilded'); }
      }
      const pick = gold ?? follow ?? GoldFollower.leave(f) ?? GoldFollower.fight(f);
      if (!pick?.command) { break; }
      f = await Walked.fought(host, pick.command);
    }
    expect(walked.filter(w => w.endsWith('nothing gold'))).toEqual([]);
    // One is named the whole way, the one who then goes along.
    expect(f.screen.party.map(m => m.name)).toEqual(['Wenna', ...asked]);
    // By one walk down through the crypt, whose rooms she has been in (29 December, OR-13449), gone on with there.
    expect(helped).toEqual(expect.arrayContaining(['To the stair under the fallen stones', `Talk to ${[...asked][0]}`]));
  }, 120000);
  // OR-7363: the lost sister's warrior on pufopude, down to the cisterns' doorway, where the gate-hall's band is beyond
  // one alone and nothing more of the cisterns is open to her: the need had been said for eleven acts with nothing
  // gold, Alma waiting at the stair behind. The hands the need asks for are the help, in gold. (In by the vault under
  // the church since 28 December, where her sister's pin lies: DR-510; down the overflow from the wood's top until
  // then.)
  it('leads one alone back to the help by gold where nothing more of the deep is open to her', async () => {
    const host = new EngineHost(() => undefined);
    // The town's gold thread; contested openings are proved by the-contested-opening pin.
    let f = await host.handle({ kind: 'begin', campaign: 'world', seed: 'pufopude', origin: 'lost', opening: 'none',
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] }) as Frame;
    // Nobody nearer than the stair, and nothing in the way of the vault, which is not this pin's.
    GeneratedWorld.unhired(host.played!); GeneratedWorld.unheld(host.played!);
    // An hour waited out in the vault, and her torch with it: she goes on in the dark.
    for (const c of ['follow:origin__gone', 'travel:region__s1_crypt', 'light_item(region__party_1__torch)',
      'go(region__s1_crypt_arch,region__s1_crypt_bones)', 'go(region__s1_crypt_slab,region__s1_crypt_vault)',
      'search(region__s1_crypt_vault)', 'take_item(origin__pin,region__member_party_1)', 'wait_hour',
      'go(region__s1_crypt_breach,region__s1_ud)', 'go(region__s1_ud_in,region__s1_ud_gatehouse_mouth)']) {
      f = await host.handle(MenuModel.request(c)) as Frame;
    }
    expect(f.screen.place.name).toBe('the doorway');
    // Each act once: the way back the company came (OR-8198, the compass's) is the way's own act, by its words.
    const gold = () => [...new Map(GoldFollower.rows(f).filter(x => x.tone === 'gold')
      .map(x => [x.row.command ?? x.row.id, x.row.label] as const).reverse()).values()].reverse();
    // Out to the stair, at the first level's own depth since the stair is one down from the hill (OR-9201: it had been
    // four down, and the way up to it from the deep's doorway said Down). The way back says where it goes (OR-8550).
    expect(gold()).toEqual(['Back to the stair under the fallen stones']);
    // Heard in the dark on the way down, and nothing more: nobody has said her name (Strangers).
    const asked = /ask whoever you heard, at the stair under the fallen stones/;
    expect(f.leaf.glance?.need?.some(n => asked.test(n))).toBe(true);
    // Back at the stair she is led to whoever it was, in the dark as by a light, and by a light knows who they are.
    f = await host.handle(MenuModel.request('go(region__s1_ud_in,region__s1_ud)')) as Frame;
    expect(gold()).toEqual(['Talk to someone']);
    f = await host.handle(MenuModel.request('light_item(region__party_1__candle)')) as Frame;
    expect(gold()).toEqual([expect.stringMatching(/^Talk to (?!someone$)/)]);
  }, 120000);
});

// One world-starting file for both (test/small/world-starters, held to fall): the snare beside the help.
// Feature pins: see test/features/choice/consequence.pin.test.ts. World › Gold past the snare (OR-7363). The dead
// man's map on nuvabefu, the Stone-Singers' halls under the woods: down the pivot-door's stair to its foot, the way on
// to the choir passes a carved wall that strikes whoever goes first. The risk is never the aim's step (a trap is grave:
// PB-16b), and nothing else was led: six acts with nothing gold at the stair's foot, over the gold probe's lives. The
// safe handling of the snare (a close look at the wall, the pole) is now the aim's step, in gold, never the risk.
describe('World › Gold past the snare', () => {
  it('leads the close look at the carved wall on the way to the choir, never the risk', async () => {
    const host = new EngineHost(() => undefined);
    // The town's gold thread; contested openings are proved by the-contested-opening pin.
    let f = await host.handle({ kind: 'begin', campaign: 'world', seed: 'nuvabefu', origin: 'map', opening: 'none',
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] }) as Frame;
    for (const c of ['follow:origin__marked', 'travel:region__s1_green', 'travel:region__s1_crypt',
      'light_item(region__party_1__torch)',
      // The map's cross is in the founder's vault under the church, whose far wall opens on the stair's foot.
      'go(region__s1_crypt_arch,region__s1_crypt_bones)', 'attack(region__s1_crypt_foe)',
      'go(region__s1_crypt_slab,region__s1_crypt_vault)', 'search(region__s1_crypt_vault)',
      'take_item(origin__cache,region__member_party_1)', 'go(region__s1_crypt_breach,region__s1_ud)',
      // Asked by hand: the aim that the dead man's box opened is followed here (OR-10865), and leads on in, where with
      // none followed the four had led the talk for the asking. "Talk to someone" asks him nothing (OR-12958): he is
      // asked in his talk, in gold, whether he would come.
      'talk_to(region__s1_ud_waiting)', 'region__s1_ud_waiting_ask', 'recruit(region__s1_ud_waiting)', 'focus:place',
      'follow:region__s1_ud_bring', 'go(region__s1_ud_in,region__s1_ud_porch_mouth)',
      'go(region__s1_ud_porch_mouth__s1_ud_porch_doors,region__s1_ud_porch_doors)',
      'go(region__s1_ud_porch_doors__s1_ud_porch_gallery,region__s1_ud_porch_gallery)',
      'go(region__s1_ud_porch_gallery__s1_ud_porch_stair_head,region__s1_ud_porch_stair_head)',
      // Whoever holds the level's way down, the door-spider here (OR-11176): put down before its door is worked free.
      // Her torch, lit in the crypt, is burnt out by then: his.
      'attack(region__s1_ud_porch_stair_head_dwellers)', 'light_item(region__s1_ud_waiting_person__torch)',
      'change_thing(region__s1_ud_porch_stair_head__s1_ud_choir_stair_foot_wheel_free)',
      'go(region__s1_ud_porch_stair_head__s1_ud_choir_stair_foot,region__s1_ud_choir_stair_foot)']) {
      f = await Walked.fought(host, c);
      // The passage round fallen in before the company has seen it: what kept the tuning-room is gone from it since the
      // bestiary's draw grew (DR-608), and the gold goes round by it, past no snare at all.
      if (c.includes('_wheel_free')) {
        const g = host.played!.campaign, [foot, round] = ['region__s1_ud_choir_stair_foot', 'region__s1_ud_choir_tuning'];
        g.commitWorld(g.world.apply([[foot, round], [round, foot]].map(([a, b]) => ({ kind: 'retract' as const,
          call: ModuleWriter.call('connects', `${foot}__s1_ud_choir_tuning`, a!, b!) }))));
      }
    }
    expect(f.screen.place.name).toBe('the foot of the stair');
    const gold = () => GoldFollower.rows(f).filter(x => x.tone === 'gold').map(x => x.row.command ?? '');
    expect(gold()).toEqual([expect.stringMatching(/^look_closely\(region__s1_ud_choir_choir_hall_snare/)]);
  }, 120000);
});

// World › One thread of gold to the help (the owner's play of 6 December; OR-7700, OR-7701). A lone thief come over
// the hills to talirawe's town, following the tally's "Put down the spider in the pump-room": the fight is beyond one
// alone, so the help (Thamior at the inn; since 28 December one of the village's own, on its green: DR-510) is the
// step, and the way back to them was gold; but the way on into the woods was gold too, folded on the menu's next page,
// and the owner went round between them and got lost at the woods' edge. While an aim is followed, the gilded ways all
// go one way: here, to the help first, then by the woods to the stair. And the modules taken up between frames on
// the way (take-up:) are placements, never aims: the aim followed and the aims held are the same after them.
describe('World › One thread of gold to the help', () => {
  it('gilds one way at a time toward the job taken, by the help, to the stair', async () => {
    const host = new EngineHost(() => undefined);
    // The town's gold thread, as its siblings here: begun with no stock opening.
    let f = await host.handle({ kind: 'begin', campaign: 'world', seed: 'talirawe', origin: 'wanderer', opening: 'none',
      party: [{ name: 'Orm', raceId: 'human', classId: 'thief' }] }) as Frame;
    const s = host.played!, c = s.campaign;
    const go = async (x: string) => { f = await host.handle(MenuModel.request(x)) as Frame; };
    const aims = () => [Undertakings.followed(c)?.id, Undertakings.held(c).map(o => o.id)];
    // Wherever something is due on the way, it is taken up between frames, as the page's host takes it.
    let taken = 0;
    const takeUp = async () => {
      const before = aims();
      if (!await s.takeUp()) { return; }
      taken++;
      expect([s.transcript.steps.at(-1)!.command.startsWith('take-up:'), aims()]).toEqual([true, before]);
    };
    // By the gate, where the roads leave from and what lies along them is taken up (29 December: DR-510, OR-13419).
    for (const x of ['follow:origin__work', 'travel:region__s1_green', 'go(region__s1_shop_door,region__s1_shop)',
      'go(region__s1_shop_door,region__s1_green)', 'go(region__s1_wood_path,region__s1_wood_edge)']) {
      await go(x); await takeUp();
    }
    // The job taken as the board's keeper gives it (its own pin is the tally's); then followed, as the owner did.
    c.commitWorld(c.world.apply([{ kind: 'assert', call: ModuleWriter.call('region__s1_taken', 'region__s1_job4') }]));
    await go('follow:region__s1_job4_aim');
    await takeUp();
    // The ways gilded, every page of the menu at once (the glance's witnesses of the aim's gold).
    const ways = () => [...Attest.index(f.leaf.glance!)].filter(([id, w]) => /^(exit|travel):/.test(id)
      && w.aspects.includes('undertaking')).map(([id]) => id);
    const walked: string[] = [];
    for (let acts = 0; acts < 30 && f.screen.place.id !== 'region__s1_ud_adit_mouth'; acts++) {
      expect([f.screen.place.id, ways().length <= 1]).toEqual([f.screen.place.id, true]);
      const rows = GoldFollower.rows(f), gilt = rows.filter(x => x.tone === 'gold');
      const gold = gilt.find(x => x.row.command && !x.row.command.startsWith('focus:page'))?.row
        ?? gilt.flatMap(x => x.row.children ?? []).find(k => k.command) ?? gilt.find(x => x.row.command)?.row;
      const pick = gold ?? GoldFollower.leave(f);
      if (!pick?.command) { break; }
      walked.push(`${f.screen.place.name}: ${pick.label}`);
      await go(pick.command);
      await takeUp();
    }
    expect(taken).toBeGreaterThan(0);
    expect(walked[0]).toBe('the edge of the old woods: Back to Grovewatch green');
    expect(walked).toEqual(expect.arrayContaining(['Grovewatch green: Talk to Pernel Pike',
      'Grovewatch green: Into the old woods above Grovewatch', 'the edge of the old woods: To the old ride',
      'the fallen stones under the beeches: Down to the stair under the fallen stones']));
    expect(f.screen.party.map(m => m.name)).toEqual(['Orm', 'Pernel Pike']);
    expect(f.screen.place.id).toBe('region__s1_ud_adit_mouth');
    // OR-7767: on by gold alone to where the job is (the pump-room's spider once; since 28 December, the challenges
    // measured again on the SRD's bodies (OR-10654), the bear at the winze's foot). In the adit, the goblins there met
    // unfought, the way on to the crossing behind its hidden switch had been nothing gold (the aim set aside for the
    // keeper of the room the company stood in): the switch's safe handling is the step, never the risk.
    // Until the page says that what is left of the way is past more than the two can take.
    // (The bear that keeps the chute's foot here since the bestiary's draw grew (DR-608) is let be elsewhere:
    // with it between them and the stair, nobody at the stair is led back to, and that is another pin's.)
    c.commitWorld(c.world.apply([{ kind: 'retract', call: ModuleWriter.call('at', 'region__s1_ud_haulage_chute_foot_dwellers',
      'region__s1_ud_haulage_chute_foot') }]));
    const deep: string[] = [], job = f.screen.aims!.find(a => a.followed)!.places![0]!;
    const waits = () => { const at = f.leaf.glance?.continuance; return at && 'said' in at && at.need ? at.said : undefined; };
    expect(job).toMatch(/^region__s1_ud_haulage_/);
    for (let acts = 0; acts < 30 && f.screen.place.id !== job && !/more than (the company|you) can take/.test(waits() ?? ''); acts++) {
      const rows = GoldFollower.rows(f), gilt = rows.filter(x => x.tone === 'gold');
      const gold = gilt.find(x => x.row.command && !x.row.command.startsWith('focus:page'))?.row
        ?? gilt.flatMap(x => x.row.children ?? []).find(k => k.command);
      const pick = gold ?? GoldFollower.leave(f);
      if (!pick?.command) { break; }
      deep.push(pick.command);
      // A fight met is fought through (Walked.fought), so that one the gold led into fails here, not at the timeout.
      f = await Walked.fought(host, pick.command);
    }
    expect(deep.filter(x => x.startsWith('risk('))).toEqual([]);
    expect(deep).toEqual(expect.arrayContaining([
      expect.stringMatching(/^change_thing\(region__s1_ud_adit_crossing_snare/),
      'go(region__s1_ud_adit_adit__s1_ud_adit_crossing,region__s1_ud_adit_crossing)']));
    // To the shaft bottom, whose one way on to the job is the hall the haulers hold (more than the two can take;
    // OR-11175): said there, before the hall is gone into, and led home for more hands (OR-11106). (Until 25 December
    // nobody stood in that hall; then the gold led in to them, and they warned the two off.) Whoever waits at the
    // stair, met on the way in, is said and led to, no more the town at large (OR-11544).
    expect(f.screen.place.id).toBe('region__s1_ud_haulage_shaft_bottom');
    expect(waits()).toContain(' lies past more than the company can take as it stands: ');
    expect(waits()).toEndWith(', at the stair under the fallen stones, is looking for work.');
  }, 120000);
});

// World › The leave carries the aim on (OR-9501). A talk the gold had led into, its topic put, had nothing gold on it:
// the leave bore nothing, the aim's next step out at the place, and the gold-follower left only because it leaves a
// talk with nothing gold (the oubliette's builder had made Wenna's plan an act of the pit for it). Where the place's
// gold carries the aim on, the talk's page has it as a row, and the leave only where it is no one row's.
describe('World › The leave carries the aim on', () => {
  it('leaves the priest at the shrine by gold, the aim followed, on pufopude', async () => {
    const priest = 'region__s1_priest', talks: { who: string | undefined; gold: string[] }[] = [];
    await GoldFollower.walk('pufopude', 'order', 12, (f: Frame) => {
      const talk = f.question?.talk;
      if (!talk || !f.screen.aims?.some(a => a.followed)) { return; }
      talks.push({ who: talk.talk.subject.id, gold: GoldFollower.rows(f).filter(x => x.tone === 'gold')
        .map(x => x.row.command ?? x.row.id) });
    });
    expect(talks.map(t => t.who)).toContain(priest);
    expect(talks.filter(t => !t.gold.length)).toEqual([]);
    // (The aim's next step itself, a row of his page: DR-332, OR-13285.) Beside him in the church stands the one who
    // copies its names, likeliest to know of the writing the aim is for: she is asked after it first, and her page has
    // the way down (OR-13470, 29 December; his own had it, until then: DR-510). She is somebody else, so she is met on
    // the church's page, and the gold is the leaving of his talk (DR-591, the same day; her row stood in it till then).
    expect(talks.find(t => t.who === priest)!.gold).toEqual(['focus:place']);
    expect(talks.at(-1)!.gold).toEqual(['travel:region__s1_ud']);
  }, 60000);
});

// The impatient presser's first run (impatient-presser-v3-1), replayed to the shrine (ImpatientWalk: OR-10190,
// OR-10191): what the banner claims there, of the deep and of a healer, the world bears out.
describe('World › The banner said true, back at the shrine', () => {
  it('claims no seasoning nor want of a healer the world does not bear out, back at the shrine', async () => {
    // The rows led first bring her home by herself, with all she can carry, to who buys it: the banner says so at the
    // shrine too, and that her errand will wait (OR-13340). Sold, the way back in is led from there, to the
    // sister herself (OR-12835), by the crypt under the church, which opens on the workings (DR-510, 28 December; by
    // the air shaft Wenna went in by, until then), whole to the vault beyond it, which she has walked (OR-13489). The
    // priest is led to for the dressing itself, at one press (OR-12946; for a talk that held it, until then).
    const { called, ...read } = await ImpatientWalk.shrine();
    expect(read).toEqual({ at: 'region__s1_shop',
      sale: called.say('You can carry no more: {merchant} at the gate of Grovewatch buys such things, and your errand will wait.'),
      back: ['travel:region__s1_crypt_vault', []],
      down: [{ kind: 'gilded', witness: 'region__s1_priest/0:Ask for a dressing, and a prayer said over it — 2 coin',
        need: true, said: called.say(ImpatientWalk.tended) }, []] });
  }, 120000);
});

// A lens's mark has a witness the lens shows: never a row the page draws already (the careful reader's seventh cold
// run, P35, OR-10305). In the pit, Wenna's plan heard, "Bank the fire under the straw" stood gold first among the four,
// and Look, whose rows it is among, was gold for it too: pressed, Look opened on nothing new, the rows reshuffling.
// Look's mark (and the diamond's, which folds it) is the fold of what Look would open that the question does not draw.
it('marks Look by what it opens, not by the gold row the four already draw', async () => {
  const j = await ImpatientWalk.tam();
  for (const [step, roll] of [['Turn your back to the draught', 'pass'], ['Strike a match', 'pass'],
    ...refused.map(r => [r, undefined] as const), ['Ask Wenna how to get out', 'pass']] as const) {
    j.roll(roll); await j.play(step); j.roll();
  }
  const host = new EngineHost(() => undefined), frame = host.adopt(j.session), place = frame.question!.place!;
  const four = place.rows.slice(0, place.promoted).map(r => r.label);
  expect(four[0]).toMatch(/^Bank the fire/);
  expect(Fold.mark(place.marks[place.rows[0]!.id] ?? [], true)?.tone).toBe('gold');
  const look = RailMarks.drawn(frame, 'things') ?? [];
  expect(look.map(l => l.id).filter(id => four.some(f => id.endsWith(f)))).toEqual([]);
  expect(Fold.mark(look, true)?.tone).not.toBe('gold');
  await host.letGo();
}, 20_000);
