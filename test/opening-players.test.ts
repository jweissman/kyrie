import { beaten } from './support/mill-journey';
import { inspected, script, written } from './support/oubliette-lines';
import { describe, expect, it } from 'bun:test';
import { AutoplayRun } from '../src/autoplay/run';
import { VisitedPlaces } from '../src/presentation/visited-places';
import { PlayTool } from '../src/cli/play-tool';
import { Runner, type Said } from '../src/cli/runner';
import { RunnerFight } from '../src/cli/runner-fight';
import type { Journey } from '../src/session/journey';
import { Glanced } from './support/glanced';
import { GoldRounds } from './support/gold-rounds';
import { HonestPlayer } from './support/honest-player';
import { ModuleWriter } from 'kyr-lang';
import { Played } from './support/played';
import { Narrator } from '../src/presentation/narrator';
import { ScreenModel } from '../src/ui/screen-model';
import { DangerSense } from '../src/presentation/danger-sense';
import type { CreatureStore } from '../src/creature-store';
import { PlaySession } from '../src/session/play-session';
import { FightBegun } from '../src/presentation/fight-begun';
import { Creation } from '../web/engine/creation';
import { ToldWalk } from './support/told-walk';

// The opening's successive revelations (OR-441) played by the cheap players of the acceptance ladder, out of the adit:
// the gold-follower (the autoplay laboratory's gold temper, every step checked by its invariants), and a cold walk that
// takes whatever the page leads with, first, each turn, as one who has never seen it would, fighting through what it
// meets. Both come out at the drift's mouth, with no softlock and no broken invariant, in a few dozen steps.
const mouth = 'region__s1_adit_mouth';
describe('the opening, played cold', () => {
  it('is walked out of by the gold-follower, every step within the invariants', async () => {
    const result = await AutoplayRun.run({ seed: 'iscoed', origin: 'drove', opening: 'adit', policy: 'gold', steps: 40,
      protagonist: { name: 'Wenna', raceId: 'human', classId: 'warrior' }, frontier: false });
    expect(result.failure).toBeUndefined();
    const s = await AutoplayRun.start({ seed: 'iscoed', origin: 'drove', opening: 'adit', policy: 'gold', steps: 0,
      protagonist: { name: 'Wenna', raceId: 'human', classId: 'warrior' }, frontier: false });
    for (const step of result.steps) { await Played.leg(s, step.command); }
    expect(VisitedPlaces.of(s.campaign, s.campaign.playerActor!).has(mouth)).toBe(true);
  }, 240000);
  it('is walked out of by taking the first row the page leads with, each turn', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 'iscoed', '--as', 'elf/mage/Ilse', '--opening',
      'adit']));
    const r = new Runner(journey.session);
    let s: Said = r.said('look'), turns = 0;
    for (; turns < 30 && journey.session.campaign.world.one('at', 'party') !== mouth; turns++) {
      const first = s.offer.primary.find(o => !o.id.startsWith('follow:')) ?? s.offer.primary[0]!;
      const next = await r.ask(JSON.stringify({ act: first.id }));
      if ('error' in next) { throw new Error(`${first.label}: ${next.error}`); }
      s = next.moment === 'fight' ? await r.ask(JSON.stringify({ act: RunnerFight.through })) as Said : next;
    }
    expect(journey.session.campaign.world.one('at', 'party')).toBe(mouth);
    console.log(`the cold walk: out of the adit in ${turns} turns`);
  }, 240000);
});

// The oubliette's yard is no place to talk Morrow round (the owner's playtest, 12 December, night, OR-8376): the band's
// generic parleys (inhabitants.kyr: ask them to let you by, warn them off, say you are after the same thing) had been
// offered there, and one that succeeded made Morrow tolerate the company while the ford road stayed shut "while Morrow
// holds the yard", with nothing to do. The opening says the band already spoken to (spokenTo, opening.kyr), so no
// parley is offered; the yard is the opening's own to resolve (OR-8733: talked round by the charter, outwitted into the
// toll-pit, paid, or fought), or left by the wheel-slot. Played as the gold leads, from the pit.
class Yard {
  static readonly parley = /^(talk_round|face_down|pass_off)\(/;
  static rows(s: Said): Said['offer']['primary'] { return [...s.offer.primary, ...s.offer.rest]; }
  static async reached(): Promise<Said['offer']['primary'] | undefined> {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', '7', '--as', 'human/fighter/Odo',
      '--opening', 'oubliette']));
    const runner = new Runner(journey.session);
    let said = await Yard.ask(runner, '{"look":true}');
    for (let n = 0; n < 30 && said && journey.session.campaign.running; n++) {
      if (said.at === 'region__s1_oubliette_yard' && said.moment !== 'fight') { return Yard.rows(said); }
      const id = said.led?.[0] ?? Yard.rows(said)[0]?.id;
      if (!id) { return undefined; }
      said = await Yard.ask(runner, JSON.stringify({ act: id }));
      while (said?.moment === 'fight') { said = await Yard.ask(runner, '{"act":"fight:through"}'); }
    }
    return undefined;
  }
  static async ask(runner: Runner, line: string): Promise<Said | undefined> {
    const said = await runner.ask(line);
    return 'error' in said ? undefined : said;
  }
  // 19 December (OR-8733): the first fight comes sooner, the rats met below (12 to 10), and the first companion later
  // (6 to 8: Wenna is freed from below by the bar found past the rats, and the gold asks Aled along first), within the
  // owner's ten.
  static readonly kept = { fight: 10, companion: 8, open: 17 };
  static readonly promised = { fight: 5, companion: 10, open: 20 };
  static async promises(as: string): Promise<{ fight?: number; companion?: number; open?: number }> {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', '7', '--as', as,
      '--opening', 'oubliette']));
    const runner = new Runner(journey.session), at: { fight?: number; companion?: number; open?: number } = {};
    let said = await Yard.ask(runner, '{"look":true}');
    const done = () => !!(at.fight && at.companion && at.open);
    for (let n = 1; n <= 40 && said && journey.session.campaign.running && !done(); n++) {
      const id = said.led?.[0] ?? Yard.rows(said)[0]?.id;
      if (!id) { break; }
      console.log("R5STEP", n, id, JSON.stringify(said.led), JSON.stringify(said.going));
      said = await Yard.ask(runner, JSON.stringify({ act: id }));
      if (said?.moment === 'fight') { at.fight ??= n; }
      while (said?.moment === 'fight') { said = await Yard.ask(runner, '{"act":"fight:through"}'); }
      if ((said?.company?.length ?? 0) > 0) { at.companion ??= n; }
      if (said && !(said.at ?? '').includes('oubliette')) { at.open ??= n; }
    }
    return at;
  }
}
describe('the oubliette\'s yard', () => {
  it('offers Morrow no generic parley, and goes on by the fight or the wheel-slot', async () => {
    const yard = await Yard.reached(); expect(yard).toBeDefined();
    expect(yard!.filter(r => Yard.parley.test(r.does ?? r.id)).map(r => r.label)).toEqual([]);
    expect(yard!.some(r => /Morrow/.test(r.label))).toBe(true);
  }, 120_000);
});

// The careful reader's second run (2026-12-24-careful-reader-v3-2: talirawe, Gytha, a ranger of the debt), walked as
// the gold leads to Morrow in the yard, his talk failed and the fight taken, the company running once one of it falls.
// OR-10028: a flight goes back the way the company came, down the steps to the cellar, and says who of it is down. A
// replay had stood the company in the pit: that was the bout lost (the opening's own end of a yielded yard), not a
// flight. OR-10022: then, one of it down and bound, the gold had led up into the yard to Morrow ("A fight: beyond you")
// toward the town past him, back down, and up again (P94, P104-109). It leads into no band that would fall on the
// company; what stands is said.
describe('the oubliette\'s yard, run from', () => {
  const ask = async (r: Runner, act: string): Promise<Said> => {
    const s = await r.ask(JSON.stringify({ act }));
    if ('error' in s) { throw new Error(`${act}: ${s.error}`); }
    return s;
  };
  // A fight: the company's blows until one of it falls, then away (run), else fought through.
  const fought = async (r: Runner, said: Said, run: boolean): Promise<Said> => {
    let s = said;
    for (let n = 0; n < 200 && s.moment === 'fight'; n++) {
      const rows = [...s.offer.primary, ...s.offer.rest];
      const fallen = s.scene.lines.some(l => / 0\/\d+/.test(l.split('|')[0]!));
      const row = run && fallen ? rows.find(o => o.id.startsWith('fight:flee'))
        : rows.find(o => /^fight:(melee|ranged|shoot)/.test(o.id));
      s = await ask(r, row?.id ?? 'fight:auto');
    }
    return s;
  };
  it('goes back to the cellar, says who is down, and never carries Aled up into a Morrow it could lose to', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 'talirawe', '--as', 'human/ranger/Gytha',
      '--origin', 'debt', '--opening', 'oubliette']));
    const r = new Runner(journey.session), c = journey.session.campaign;
    const at = () => c.world.one('at', c.playerActor!), yard = 'region__s1_oubliette_yard';
    let s = r.said('look'), met = false;
    for (let n = 0; n < 40 && !met; n++) {
      s = await ask(r, s.led?.[0] ?? s.offer.primary[0]!.id);
      met = s.moment === 'fight' && at() === yard; s = await fought(r, s, met);
    }
    expect(met).toBe(true); expect(at()).toBe('region__s1_oubliette_cellar');
    expect(s.scene.lines.join(' ')).toMatch(/You are clear of the fight\. \w[\w ]* (is|are) down\./);
    // Then as the run stood after its rout (made so, not fought for: its dice are the page's): Gytha at 4 of 12 and
    // Aled down. Aled tended, the gold never leads up into a Morrow the company reckons it could lose to (grave, or
    // worse: "A fight: beyond you"), and says what stands in its place.
    const store = (c as unknown as { creatures: CreatureStore }).creatures;
    const lease = store.acquire([...c.readout.partyIds]);
    try {
      for (const m of lease.creatures) { m.state.hp = m.name === 'Gytha' ? 4 : /Aled/.test(m.name) ? 0 : m.state.hp; }
      lease.commit(lease.creatures);
    } finally { lease.release(); }
    c.refreshProjection(); s = r.said('look');
    expect(DangerSense.grave.has(DangerSense.there(c, 'oubliette__captain')!.danger)).toBe(true);
    for (let n = 0; n < 4 && s.going?.kind === 'gilded' && s.going.act !== `exit:${yard}`; n++) {
      s = await ask(r, s.led![0]!);
    }
    expect(at()).toBe('region__s1_oubliette_cellar');
    expect(s.going).toMatchObject({ kind: 'frontier', said: expect.stringMatching(
      /^Aled Hale is down, and the way to a healer lies through the mill yard.*, past Captain Morrow\.$/) });
  }, 240000);
});

// The constrained opening's promises measured (the owner's playtest, 12 December, night, OR-8377: "a fight within 5
// acts, a companion within 10, the open world within 20"): acts from the oubliette's first page, the gold followed, to
// the first fight, to the first companion, and out into the open country. Each held at what it is (13 December: the
// fight at 12, the companion at 6, the open world at 17), so that each only falls; the fight is not yet within its
// promise (OR-8428). Re-pinned 19 December for the knot (OR-8733): the fight at 10, the companion at 8.
describe('the oubliette\'s promises', () => {
  it('come to a fight, a companion and the open country in no more acts than kept', async () => {
    const at = await Yard.promises('human/fighter/Odo');
    console.log(`the oubliette: a fight at ${at.fight}, a companion at ${at.companion}, the open country at ${at.open}`
      + ` (promised ${Yard.promised.fight}, ${Yard.promised.companion}, ${Yard.promised.open})`);
    expect(at.fight).toBeLessThanOrEqual(Yard.kept.fight);
    expect(at.companion).toBeLessThanOrEqual(Yard.kept.companion);
    expect(at.open).toBeLessThanOrEqual(Yard.kept.open);
    const kept = [at.companion! <= Yard.promised.companion, at.open! <= Yard.promised.open];
    expect(kept).toEqual([true, true]);
  }, 120_000);
});

// The oubliette's knot (the owner, 19 December, OR-8733: "there should be at least three things to do to resolve the
// situation … You need to be able to negotiate. Maybe the first combat just comes from wandering the dungeon to find
// something to free Wenna. There should be contested actions here"; OR-8734: a situation as interlocking incidents).
// Its incidents interlock, each held by the acts' own conditions: the grate forced (Kell taken by Wenna's ruse, or
// climbed to where he gets away) before the cellar; the race rats, the first fight, before Aled's iron bar; the bar
// before Wenna, under the race-grating; Morrow before the ford road. Morrow is resolved three ways besides the silver,
// each a contested act played by its words, each a change the world keeps (never prose alone): talked round (he rides
// off, the lord's share left for the reeve), outwitted (penned in his own toll-pit), or fought (his band sworn to
// remember the company). At every turn of every path the gold keeps its contract (GoldRounds.breach). Whole drawn
// lives: CI's suite and the night's.
const begin = async (): Promise<Journey> =>
  (await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/warrior/Aud', '--opening', 'oubliette']))).journey;
const has = (j: Journey, flag: string, ...args: string[]) => j.holds(`oubliette__${flag}`, ...args.length ? args : ['party']);
const at = (j: Journey, who: string) => j.campaign.world.one('at', who);
const breach = (j: Journey) => {
  const g = Glanced.of(j.session); return GoldRounds.breach(j.campaign, g.glance, g.screen);
};
// Each step played by its words, a check's outcome forced where one is given, the gold's contract read after it.
const played = async (j: Journey, steps: (string | [string, 'pass' | 'fail'])[], broken: string[]) => {
  for (const step of steps) {
    const [words, roll] = typeof step === 'string' ? [step, undefined] : step;
    j.roll(roll);
    try { await j.play(words); } finally { j.roll(); }
    const b = breach(j); if (b) { broken.push(`${words}: ${b}`); }
  }
};
const fight = async (j: Journey, broken: string[]) => {
  for (let n = 0; n < 16 && j.offers('Attack'); n++) { await played(j, ['Attack'], broken); }
};
const lit: [string, 'pass'][] = [['Turn your back to the draught', 'pass'], ['Strike a match', 'pass'],
  ['Ask Wenna how to get out', 'pass']];
// Out of the pit by Wenna's ruse, the gear taken back, the rats fought: the first fight, with Wenna still below.
const below = async (j: Journey, broken: string[], asked: string[] = []) => {
  await played(j, [...lit, ...asked, 'Bank the fire', ['Take Kell as he steps off the ladder', 'pass'],
    'To the wheel-race cellar', 'Gather up what lies here'], broken);
  expect(j.offers('Take the iron bar')).toBe(false);
  await fight(j, broken);
  expect(j.holds('dead', 'oubliette__rats') || j.holds('routed', 'oubliette__rats')).toBe(true);
  expect(at(j, 'oubliette__wenna')).toBe('region__s1_oubliette_pit');
};
// Wenna freed by the bar found below, Aled cut loose, the bell-rope cut, and up into the yard.
const yard = async (j: Journey, broken: string[], asked: string[] = []) => {
  await below(j, broken, asked);
  expect(j.offers('Lever up the race-grating')).toBe(false);
  await played(j, ['Take the iron bar off the wheel-shaft', 'Lever up the race-grating', 'Cut Aled Hale loose',
    'Cut the bell-rope', 'Up to the mill yard'], broken);
  expect(j.holds('travelsWith', 'oubliette__wenna', 'party')).toBe(true);
  expect(at(j, 'party')).toBe('region__s1_oubliette_yard');
};
// Whom Morrow answers to: the town's store-keeper, bound to the opening (OR-9160); turned, they will not deal with
// the company.
const backer = 'region__s1_merchant';
const turned = (j: Journey) => j.holds('refusesService', backer, 'party');
// Resolved: Morrow gone from the yard, the mill let go, the ford road open, and no aim of the opening's left.
const resolved = (j: Journey) => {
  console.log("R5PAID", JSON.stringify(j.campaign.history.at(-1)), JSON.stringify(j.screen().aims));
  expect(j.holds('holds', 'oubliette__captain', 'region__s1_oubliette_yard')).toBe(false);
  expect(j.holds('knows', 'party', 'oubliette__freed_mill')).toBe(true);
  expect(j.takes('ford road') || j.offers('To the road into')).toBe(true);
  expect((j.screen().aims ?? []).some(a => a.id.startsWith('oubliette__'))).toBe(false);
};

describe("the oubliette's knot", () => {
  it('meets its first fight below, looking for the means to free Wenna, and frees her only by it', async () => {
    const j = await begin(), broken: string[] = [];
    // Why the company is held is said, and lawless: a sell-sword's prisoners, by no lord's right.
    await yard(j, broken, ['Ask Wenna about Morrow']);
    expect(j.holds('knows', 'party', 'oubliette__lawless')).toBe(true);
    expect(broken).toEqual([]);
  }, 60000);
  it('is talked round: Morrow rides off whole, the lord\'s share left for the reeve', async () => {
    const j = await begin(), broken: string[] = [];
    await yard(j, broken);
    expect(j.offers('Tell Morrow he has no right to the mill')).toBe(true);
    expect(j.offers('Tell Morrow the silver lies in the toll-pit')).toBe(true);
    expect(j.offers('Attack')).toBe(true);
    await played(j, [['Tell Morrow he has no right to the mill', 'pass']], broken);
    expect([j.holds('knows', 'party', 'oubliette__reeve'), beaten(j.campaign.world), j.holds('captured', 'party', 'oubliette__captain')]).toEqual([true, false, false]);
    expect(at(j, 'oubliette__captain')).not.toBe('region__s1_oubliette_yard');
    expect(j.holds('knows', 'party', 'oubliette__reeve')).toBe(true);
    // Talked round, he rides off whole: the loss is the law's, and whom he answers to still deals with the company.
    expect([turned(j), j.holds('knows', 'party', 'oubliette__backer')]).toEqual([false, true]);
    resolved(j);
    await inspected(j);
    expect(broken).toEqual([]);
  }, 60000);
  it('is outwitted: Morrow penned in his own toll-pit, the ladder drawn up after him', async () => {
    const j = await begin(), broken: string[] = [];
    await yard(j, broken);
    await played(j, [['Tell Morrow the silver lies in the toll-pit', 'pass']], broken);
    expect([j.holds('captured', 'party', 'oubliette__captain'), j.holds('knows', 'party', 'oubliette__reeve'), beaten(j.campaign.world)]).toEqual([true, false, false]);
    expect(at(j, 'oubliette__captain')).toBe('region__s1_oubliette_pit');
    expect(j.holds('captured', 'oubliette__captain', 'party')).toBe(false);
    // His riders carry it to the one who paid for the ride (OR-9160).
    expect([turned(j), j.holds('knows', 'party', 'oubliette__shut')]).toEqual([true, true]);
    resolved(j);
    expect(broken).toEqual([]);
  }, 60000);
  it('is fought where talk and the trick fail: Morrow beaten, his band sworn to remember the company', async () => {
    const j = await begin(), broken: string[] = [];
    await yard(j, broken);
    // A contested act failed is met: Morrow hears no more of it, and the knot stays open by the other ways.
    await played(j, [['Tell Morrow he has no right to the mill', 'fail']], broken);
    expect([j.holds('toldBy', 'oubliette__captain', 'party', 'oubliette__lawless'), j.offers('Tell Morrow he has no right')]).toEqual([true, false]);
    expect(j.offers('Attack')).toBe(true);
    await fight(j, broken);
    expect(beaten(j.campaign.world)).toBe(true);
    expect(has(j, 'feud', 'oubliette__captain', 'party')).toBe(true);
    resolved(j);
    expect(broken).toEqual([]);
    // Whom he answers to (OR-9160): the store-keeper of the town, who paid for the ride, will not deal with the
    // company in the town until the loss is made good, at the store, at its price; then deals with it again.
    expect([turned(j), j.holds('knows', 'party', 'oubliette__shut')]).toEqual([true, true]);
    await j.play('To the road into', 'To the landing at');
    await j.play(j.choices().find(c => /^To .*'s store$/.test(c.label))!.label);
    const buys = () => j.choices().some(c => c.label.startsWith('Buy'));
    expect(buys()).toBe(false);
    await j.play("Pay for Morrow's ride");
    expect([turned(j), buys()]).toEqual([false, true]);
  }, 90000);
  // Morrow is a real danger (OR-9160): a fourth-level sell-sword in mail, beyond a life that comes up to him alone;
  // beaten, it is dropped back in the pit, and the gold had led it back down for help.
  it('beats a life that faces Morrow alone, and drops it back in the pit', async () => {
    const j = await begin(), broken: string[] = [];
    await below(j, broken);
    await played(j, ['Cut the bell-rope', 'Up to the mill yard'], broken);
    console.log("R5YARD", JSON.stringify(j.screen().aims), JSON.stringify(Glanced.of(j.session).glance.acts));
    expect(Glanced.of(j.session).glance.acts.find(a => a.continues)?.label).toMatch(/^Down to the wheel-race cellar/);
    await fight(j, broken);
    expect([beaten(j.campaign.world), j.holds('captured', 'oubliette__captain', 'party'), at(j, 'party')]).toEqual([false, true, 'region__s1_oubliette_pit']);
    expect(turned(j)).toBe(false);
  }, 60000);
  // Paid with the toll-silver, Morrow rides off with it, and the one who paid for his ride has a third: the company
  // stands the better with him (bonds.kyr's standingWith, a fact the world keeps).
  it('is paid: Morrow rides off with the silver, and whom he answers to thinks the better of the company', async () => {
    const j = await begin(), broken: string[] = [];
    await below(j, broken);
    await played(j, ['Take the iron bar off the wheel-shaft', 'Lever up the race-grating', 'Cut Aled Hale loose',
      'Lift the wheel-pit flags and dig', 'Cut the bell-rope', 'Up to the mill yard', 'Give Morrow the toll-silver'],
    broken);
    expect(j.holds('carries', 'oubliette__captain', 'oubliette__tollsack')).toBe(true);
    expect([turned(j), j.campaign.world.number(ModuleWriter.call('standingWith', backer, 'party'))]).toEqual([false, 1]);
    resolved(j);
    expect(broken).toEqual([]);
  }, 60000);
  it('climbs out where Kell gets away, the grate wrenched open by a roll that each failure eases', async () => {
    const j = await begin(), broken: string[] = [];
    await played(j, [...lit, 'Bank the fire', ['Take Kell as he steps off the ladder', 'fail']], broken);
    expect(j.holds('toldBy', 'oubliette__captain', 'oubliette__kell', 'oubliette__alarm')).toBe(true);
    const dc = () => j.campaign.world.number(ModuleWriter.call('toBeat', 'dc_grate'));
    const before = dc();
    await played(j, [['Climb to the grate', 'fail']], broken);
    expect(dc()).toBeLessThan(before);
    await played(j, [['Climb to the grate', 'pass'], 'To the wheel-race cellar'], broken);
    expect(at(j, 'party')).toBe('region__s1_oubliette_cellar');
    expect(broken).toEqual([]);
  }, 60000);
  // Led by the page alone (HonestPlayer), from the dark to the yard: the gold never breaks its contract, and the yard
  // offers the talk, the trick and the fight together, the talk in gold.
  it('is led by its gold from the dark to the yard, where the three ways stand together', async () => {
    const j = await begin(), h = new HonestPlayer(j.session), broken: string[] = [];
    for (let n = 0; n < 40 && at(j, 'party') !== 'region__s1_oubliette_yard'; n++) {
      const b = GoldRounds.breach(j.campaign, h.glanced.glance, h.glanced.screen);
      if (b) { broken.push(`move ${n}: ${b}`); }
      if (!await h.step()) { break; }
    }
    expect(at(j, 'party'), h.log.join('\n')).toBe('region__s1_oubliette_yard');
    expect(broken).toEqual([]);
    const rows = j.choices().map(c => c.label);
    expect(rows.some(l => l.startsWith('Tell Morrow he has no right')), rows.join(' | ')).toBe(true);
    expect(rows.some(l => l.startsWith('Tell Morrow the silver lies'))).toBe(true);
    expect(rows.some(l => l.startsWith('Attack'))).toBe(true);
    // And the gold leads to the talk first, Morrow standing alone with the bell-rope cut: never the fight as the one
    // golden path.
    expect(h.glanced.glance.acts.find(a => a.continues)?.label).toMatch(/^Tell Morrow he has no right to the mill/);
  }, 60000);
});

// The oubliette's cold plays mended (open-1219's three blind bots on the runner, doc/architecture/mission-22/beta/cold/
// results/2026-12-19-*-knot), each where a life the bots played met it, a woodcraft-poor thief's: what is said of noon
// holds by the world's clock (OR-8803); the match, sheltered, within reach (OR-8804); the rats heard before the act
// that brings them, and a life they beat told how it mends, and mended (OR-8805).
const thief = async (): Promise<Journey> =>
  (await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/thief/Nest', '--opening', 'oubliette']))).journey;
const hp = (j: Journey) => j.screen().party.map(m => [m.hp, m.maxHp]);
describe("the oubliette's cold plays", () => {
  it('says noon as to come only before it, and the hanging as done after it (OR-8803)', async () => {
    const j = await thief(), seen = () => j.screen().observed.map(o => o.text).join(' ');
    expect(seen()).toMatch(/hangs my father at noon/);
    await j.play('Wait an hour', 'Wait an hour', 'Wait an hour', 'Wait an hour');
    await j.play('Wait an hour');
    expect(j.holds('dead', 'oubliette__miller')).toBe(true);
    // What is said in the dark after it reads it as done.
    expect(seen()).not.toMatch(/noon/);
    expect(seen()).toMatch(/hanged/);
  }, 60000);
  it('puts the first match within reach of a woodcraft-poor life with its back to the draught (OR-8804)', async () => {
    const j = await thief(), strike = () => j.choices().find(c => c.label.startsWith('Strike a match'))?.label ?? '';
    expect(strike()).toMatch(/beyond you|unlikely/);
    await j.play('Turn your back to the draught');
    expect(strike()).toMatch(/an even chance|likely|sure/);
    expect(strike()).not.toMatch(/unlikely/);
  }, 60000);
  it('lets the rats be heard before the pickup that brings them, and tells a life they beat how it mends (OR-8805)',
    async () => {
      const j = await thief(), broken: string[] = [];
      await played(j, [...lit, 'Bank the fire', ['Take Kell as he steps off the ladder', 'pass'],
        'To the wheel-race cellar'], broken);
      expect(at(j, 'oubliette__rats')).not.toBe('region__s1_oubliette_cellar');
      expect(j.latest).toMatch(/squeal/);
      await played(j, ['@take_item(oubliette__held_2,region__member_party_1)'], broken);
      // Met hurt, as the gold-ignorer met them (7 to 1 in three misses): at one hit point, the rats' first bite fells
      // it.
      type Lease = { creatures: { state: { hp: number } }[]; commit(c: unknown): void; release(): void };
      const lease = (j.campaign as unknown as { creatures: { acquire(ids: string[]): Lease } }).creatures
        .acquire([j.campaign.state.partyIds[0]!]);
      try { lease.creatures[0]!.state.hp = 1; lease.commit(lease.creatures); } finally { lease.release(); }
      const yielded = () => j.holds('yielded', 'party', 'oubliette__rats');
      for (let n = 0; n < 12 && !yielded() && j.offers('Attack'); n++) { await j.play('Attack'); }
      expect(yielded()).toBe(true);
      expect(hp(j)[0]![0]).toBeLessThan(hp(j)[0]![1]!);
      expect(j.latest).toMatch(/straw/);
      // The pit's straw a bed: lain up on (the rest broken while Aled is taken up to the wheel and hanged), the life
      // comes up whole.
      await played(j, ['To the oubliette'], broken);
      for (let n = 0; n < 3 && hp(j)[0]![0]! < hp(j)[0]![1]!; n++) { await played(j, ['Rest six hours'], broken); }
      expect(hp(j)[0]![0]).toBe(hp(j)[0]![1]!);
      expect(broken).toEqual([]);
    }, 60000);
  // The careful reader's second run (careful-reader-v3-2: Gytha, a hero ranger of the debt origin, on talirawe), on its
  // path: the first page tells the gear taken and the threat (OR-10040), the bar and the silver are carried (OR-10042,
  // OR-10043), and Aled, down beside the company after the yard (made so, not fought for), is not hanged (OR-10047).
  it('tells the gear taken first, carries the bar and the silver, and keeps Aled where he is (OR-10040..10047)', async () => {
    const j = (await PlayTool.start(PlayTool.parse(['--world', 'talirawe', '--origin', 'debt', '--as',
      'human/ranger/Gytha', '--standing', 'hero', '--opening', 'oubliette']))).journey, broken: string[] = [];
    const gear = () => j.campaign.readout.creatures.filter(c => j.campaign.readout.partyIds.includes(c.id))
      .flatMap(c => (c.state.inventory ?? []).map(i => i.definition));
    const shown = () => `${j.screen().observed.map(o => o.text).join(' ')} ${j.latest}`;
    const first = Narrator.leaf(j.campaign, ScreenModel.build(j.campaign)).glanced!.situation.join(' ');
    expect([/They took your gear/.test(first), /Morrow hangs my father at noon/.test(first)]).toEqual([true, true]);
    await played(j, ['Feel through the straw', ...lit, 'Bank the fire',
      ['Take Kell as he steps off the ladder', 'pass'], 'To the wheel-race cellar', 'Gather up what lies here'], broken);
    for (let n = 0; n < 12 && j.offers('Attack'); n++) { await j.play('Attack'); }
    await played(j, ['Cut Aled Hale loose', 'Take the iron bar off the wheel-shaft'], broken);
    expect(gear()).toContain('crowbar');
    await played(j, ['Lever up the race-grating', 'Cut the bell-rope', 'Up to the mill yard'], broken);
    type Lease = { creatures: { state: { hp: number } }[]; commit(c: unknown): void; release(): void };
    const lease = (j.campaign as unknown as { creatures: { acquire(ids: string[]): Lease } }).creatures
      .acquire([j.campaign.readout.creatures.find(c => c.name === 'Aled Hale')!.id]);
    try { lease.creatures[0]!.state.hp = 0; lease.commit(lease.creatures); } finally { lease.release(); }
    j.campaign.refreshProjection();
    await played(j, ['To the wheel-race cellar'], broken);
    const aled = j.holds('travelsWith', 'oubliette__miller', 'party');
    expect([aled, /hangs from the rim|creaks once|Cut ropes/.test(shown())])
      .toEqual([true, false]);
    await played(j, ['Lift the wheel-pit flags and dig'], broken);
    expect(gear()).toContain('toll_silver');
    await played(j, ['Up to the mill yard'], broken);
    expect(shown()).not.toMatch(/hangs from the rim/);
    await played(j, ['Give Morrow the toll-silver'], broken);
    expect([gear().includes('toll_silver'), /Aled cuts the noose/.test(j.latest), /You lay Aled by his mill/.test(j.latest)])
      .toEqual([false, false, true]);
    // Myriil says what the debt is for, asked (OR-9891).
    await played(j, ["To Myriil's store", 'Ask Myriil what you owe'], broken);
    expect(j.latest).toMatch(/Fifty coin, for .+ you lost at the ford/);
  }, 60000);
});

// Feature pins: see test/features/choice/consequence.pin.test.ts. World › Wenna's knowledge, paced (OR-8721, the
// owner's playtest of 18 December: "Wenna just gives you all this exposition at once; but it needs to be processed
// more gradually than that"; the architecture review of 21 December, item 7). Every new life begins in the oubliette.
// What Wenna says comes when the company has grounds to hear it, and each telling says why she says it now:
// - woken, in the dark, she says what she needs (a light: her tinder is wet, and the life lies on the only dry straw)
//   and why (Morrow hangs her father at noon), and nothing else;
// - asked, she says who she is and why she is in the water, how the life came to be down here (its origin's reason, a
//   fact it knows from the start), and where it is (the toll-pit, Kell on the grate with the key);
// - seen (the pit lit), Morrow hears the light and says his threat through the grate himself;
// - asked how to get out, once the pit is lit and she can see the one she is trusting, her plan (Kell, who wants the
//   silver more than Morrow does, brought down the ladder by her word);
// - the charter's silver and Morrow's band are hers to tell only once the threat is known.
// The walk is the oubliette's own (begin: a warrior on s0), its lines read from what each act told. And each act
// and each line it told, as the command's result keeps them by their ids, names the script line it was written at
// (StockOpenings.written; item 7: "preserve source identity into the command result"), the words told found there.
// What Wenna says on the screen as it stands (heard in the dark), or in the act just taken.
const hers = (text: string): string[] => [...text.matchAll(/'[^']*'(?:,? says Wenna[^']*'[^']*')?/g)].map(m => m[0]);
const knows = (j: Journey, fact: string) => j.holds('knows', 'party', `oubliette__${fact}`);
const told = ['tollpit', 'plan', 'charter', 'band', 'lawless'];
const known = (j: Journey) => told.filter(f => knows(j, f));
// Each act played (sourced), then its result's act and every line it told of the opening's own: its source line
// named, and the first words told written there or on the lines of its block under it.
const sourced = async (j: Journey, ...acts: string[]): Promise<void> => {
  for (const act of acts) {
    await j.play(act);
    const result = j.campaign.history.at(-1)!, id = result.action.split('(')[0]!;
    // The opening's own (a shared rule's act, talk_to, is the rules' and named by them).
    const lines = [{ id, text: '' }, ...(result.perceptions ?? []).filter(p => p.kind !== 'discovery')]
      .filter(p => p.id.startsWith('oubliette__'));
    for (const l of lines) {
      const at = written[l.id.split('@')[0]!];
      expect(at ?? `${act}: ${l.id} names no source line`).toMatch(/^opening\.scene:\d+$/);
      const n = Number(at!.split(':')[1]), block = script.slice(n - 1, n + 4).join(' ');
      const first = /[A-Za-z][\w’']*(?:\s+[\w’']+){0,2}/.exec(l.text.replace(/^'/, ''))?.[0] ?? '';
      expect(block, `${l.id} at ${at}`).toContain(first);
    }
  }
};

describe("World › Wenna's knowledge, paced", () => {
  it('tells, at each step, only what the company has grounds to hear', async () => {
    const j = await begin();
    // Woken, in the dark: her need and why, in two lines, and nothing she knows besides.
    const dark = j.screen().observed.filter(o => /says Wenna/.test(o.text)).map(o => o.text);
    expect(dark).toHaveLength(2);
    expect(dark[0]).toMatch(/Wake up/);
    expect(dark[1]).toMatch(/Morrow hangs my father at noon.*My tinder.s wet.*only dry straw.*Have you a light\?/);
    expect(dark.join(' ')).not.toMatch(/loft|clerk|map|sister|toll-pit|Kell wants|charter|forty years/i);
    expect(known(j)).toEqual([]);
    // What she can be asked in the dark: who she is, how the life came here, where it is; never the way out, which
    // waits on a light, nor the silver or Morrow, which wait on his threat.
    expect(j.offers('Ask Wenna who she is')).toBe(true);
    expect(j.offers('Ask Wenna how you came to be down here')).toBe(true);
    expect(j.offers('Ask Wenna where you are')).toBe(true);
    expect(j.offers('Ask Wenna how to get out')).toBe(false);
    expect(j.offers('Ask Wenna about the toll-silver')).toBe(false);
    expect(j.offers('Ask Wenna about Morrow')).toBe(false);

    // Asked: why she is in the water.
    await sourced(j, 'Ask Wenna who she is');
    expect(j.latest).toMatch(/Morrow took our mill at midnight, and I spat in his face\. So he threw me in the wet/);
    // Asked: the life's own reason, a fact it knew (the wanderer's: the loft).
    expect(knows(j, 'why_default')).toBe(true);
    await sourced(j, 'Ask Wenna how you came to be down here');
    expect(j.latest).toMatch(/You paid a penny to sleep in our loft/);
    // Asked: where it is, and who holds the key.
    await sourced(j, 'Ask Wenna where you are');
    expect(j.latest).toMatch(/The toll-pit under our mill\. The grate.s bolted from above, and Kell sits on it/);
    expect(known(j)).toEqual(['tollpit']);

    // Seen: the pit lit, Morrow hears it and says his threat himself; Wenna says only what the light asks of her.
    await sourced(j, 'Strike a match, three left', 'Strike a match, two left', 'Strike a match, one left');
    expect(j.holds('benighted', 'party')).toBe(false);
    expect(j.latest).toMatch(/Hear me, miller.s girl!/);
    expect(j.latest).not.toMatch(/Kell wants the silver/);
    expect(knows(j, 'threat')).toBe(true);
    expect(known(j)).toEqual(['tollpit']);
    // Now the silver and Morrow can be asked of her, and the way out, the light being made.
    for (const ask of ['Ask Wenna how to get out', 'Ask Wenna about the toll-silver', 'Ask Wenna about Morrow']) {
      expect(j.offers(ask)).toBe(true);
    }

    // Asked how to get out: her plan, two lines, and the knowledge it is.
    await sourced(j, 'Ask Wenna how to get out');
    const plan = hers(j.latest).filter(l => /Kell|fire|ladder/.test(l));
    expect(plan.length).toBeLessThanOrEqual(2);
    expect(j.latest).toMatch(/Kell wants the silver more than Morrow does/);
    expect(known(j)).toEqual(['tollpit', 'plan']);
    expect(j.offers('Bank the fire under the straw')).toBe(true);
    expect(j.offers('Ask Wenna how to get out')).toBe(false);

    // Asked: the silver (the charter), then Morrow (his band, and his want of right).
    await sourced(j, 'Talk to Wenna Hale', 'Ask Wenna about the toll-silver');
    expect(known(j)).toEqual(['tollpit', 'plan', 'charter']);
    await sourced(j, 'Ask Wenna about Morrow');
    expect(known(j)).toEqual(['tollpit', 'plan', 'charter', 'band', 'lawless']);
  }, 60000);
});

// The careful reader's third cold run (2026-12-25-careful-reader-v3-3: talirawe, Gytha, a hero ranger of the Fox, of
// the debt origin, begun in the oubliette), replayed headless on its path from the yard on, where every failure was:
// - OR-10122: the debt is told over the dark as the life begins (its premise named the creditor by an import the
//   world fills, so the origin's opening was never made and the dark told every life Wenna's whisper alone);
// - OR-10120: the try at Morrow that failed into his fight opens it on its roll ("likely", and no roll said);
// - OR-10123: Aled, standing, stays at his mill in words that say so (he had been "laid by his mill");
// - OR-10124: the toll-silver's half counted into the company's hand, the sack Aled's;
// - OR-10125: the riders' word comes to the one who paid for their ride, and Wenna claims nothing the world keeps not;
// - OR-10126: Garrick's wolves, twelve coin, kept among the aims; OR-10129: one of the company named gathers "the";
// and at every turn the telling's contract holds (ToldContract, OR-10066: a roll, a bargain). The life: ToldWalk.gytha.
describe('the careful reader\'s third run, replayed', () => {
  it('tells the debt over the dark as the life begins', async () => {
    const debt = (await Creation.origins('talirawe'))?.find(o => o.id === 'debt');
    expect(debt?.opening?.beats[0]).toMatch(/^You owe Myriil fifty coin, for .+, lost at the ford last spring\./);
  }, 60000);
  it('says the roll, the silver, Aled, the riders and Garrick\'s wolves, the telling\'s contract held', async () => {
    const j = await ToldWalk.gytha(), c = j.campaign, walk = new ToldWalk(j), played = walk.played.bind(walk);
    await played(['Turn your back to the draught', 'pass'], ['Strike a match', 'pass'],
      ['Ask Wenna how to get out', 'pass'], 'Bank the fire', ['Take Kell as he steps off the ladder', 'pass'],
      'To the wheel-race cellar', 'Cut Aled Hale loose', 'Gather up what lies here');
    // One of the company named gathers "the" things, never "your" (OR-10129).
    expect([/Gytha gathers the \w/.test(j.latest), /gathers your/.test(j.latest)]).toEqual([true, false]);
    for (let n = 0; n < 12 && j.offers('Attack'); n++) { await played('Attack'); }
    await played('Take the iron bar off the wheel-shaft', 'Lever up the race-grating', 'Cut the bell-rope',
      'Lift the wheel-pit flags and dig', 'Up to the mill yard', ['Tell Morrow the silver lies', 'fail']);
    expect(j.holds('assumesFalse', 'oubliette__captain', 'oubliette__decoy')).toBe(true);
    expect(j.offers('Tell Morrow the silver lies')).toBe(false);
    // Morrow's patience spent by the first try, the second, failed, brings him on: the fight opens on its roll.
    let opened: string[] | undefined;
    const since = c.history.length;
    await walk.fought('Tell Morrow he has no right', battle => {
      opened ??= FightBegun.lines(c, since, 'Tell Morrow he has no right to the mill');
      return PlaySession.auto(battle);
    }, 'fail');
    expect(opened?.[0]).toMatch(/fails the persuasion check \(d20 1 /);
    expect([/Aled cuts the noose down from the wheel and stays by his mill/.test(j.latest),
      /You lay Aled by his mill/.test(j.latest), j.holds('travelsWith', 'oubliette__miller', 'party'),
      /Aled counts half the sack into your hand/.test(j.latest), /see where they stop/.test(j.latest)])
      .toEqual([true, false, false, true, false]);
    await played("To Myriil's store");
    expect(j.latest).toMatch(/Morrow’s riders came through\. Fifteen for his horses/);
    await played('Pay Myriil your debt', 'To the market-place', "To Arannis's house",
      ["Watch Garrick Thorne's sword hand", 'pass'], 'Ask Garrick Thorne about his hand');
    expect(j.screen().aims?.map(a => a.text)).toContain("Kill the hollow's wolves for Garrick Thorne: twelve coin.");
    expect(walk.breaches).toEqual([]);
  }, 120000);
});

// The fourth (2026-12-26-careful-reader-v3-4: Gytha again, born under the Lantern), replayed on the branch no run had
// reached: the bout with Morrow lost, the company dropped back in the pit, Aled hanged at noon, Kell's release. Each
// failure it met (OR-10150..OR-10159) said where it was mended, and the telling's contract held at every turn; and
// the fifth's (careful-reader-v3-5) told leads, on the same road.
describe("the careful reader's fourth run, replayed", () => {
  it('keeps the pit, Aled, Wenna, the hanging and the release true, the telling\'s contract held', async () => {
    const j = await ToldWalk.gytha(), walk = new ToldWalk(j), saw = walk.saw.bind(walk);
    await walk.played(['Turn your back to the draught', 'pass'], ['Strike a match', 'pass'], 'Feel through the straw',
      'Ask Wenna how to get out', 'Bank the fire', ['Take Kell as he steps off the ladder', 'pass']);
    // Kell's lantern and key told as they lie; the grate said once, open (OR-10155, OR-10153).
    saw(/lantern lies drowned/, /key in its lock/, !/bolted far above/.test(j.seen()));
    await walk.played('To the wheel-race cellar', 'Cut Aled Hale loose', 'Gather up what lies here');
    for (let n = 0; n < 12 && j.offers('Attack'); n++) { await walk.played('Attack'); }
    await walk.played('Take the iron bar off the wheel-shaft', 'Lever up the race-grating', 'Cut the bell-rope',
      'Ask Aled about Morrow');
    // Aled cut loose speaks, and is named as he stands (OR-10150).
    saw(/fights for pay/, !j.screen().people.some(p => /roped/.test(p.name)));
    await walk.played('Up to the mill yard'); await walk.fought('Tell Morrow he has no right', ToldWalk.idle, 'fail');
    // Dropped back in the pit: the one aim says the frontier (OR-10156).
    saw(j.holds('captured', 'oubliette__captain', 'party'), /^The bolt is shot over the pit[^|]*$/.test(j.screen().aims!.map(a => a.text).join('|')));
    await walk.played('Ask Wenna what now', 'Wait and watch', 'Rest six hours', "Climb out past Morrow's rider");
    // Wenna's word and grief, the rest said broken and no hour the clock denies (OR-10156, OR-10157, OR-10159); set
    // down where the line says, the debt told as it binds, the hanging's word (OR-10154).
    saw(/Nothing\. We listen\./, /Father!/, /Your rest is broken\./, /Wenna turns her face/, !/Late in the day/
      .test(j.page), /leaves you at Myriil.s store/, /You owe Myriil fifty coin/, /I paid for silver/,
      j.at('party') === 'region__s1_shop', !j.takes('To the mill yard'));
    // And the fifth run's (careful-reader-v3-5, OR-10202): Myriil names only the house where work is heard of, and come
    // into the market the way there is among the four, beside the aim to take up; no act did nothing (OR-10200).
    await walk.played('Talk to Myriil', 'Ask Myriil what you owe', 'Ask Myriil where a person finds fifty coin',
      'Tell Myriil you will have it by market day');
    saw(!/notice by the well|the inn\b/.test(j.page), /Ask at Arannis.s house/);
    await walk.played('Take your leave', 'To the market-place');
    const four = (new Runner(j.session).said() as Said).offer.primary.map(o => o.label);
    saw(four.includes('To Arannis\'s house'), !j.session.receipts.some(r => r.inert));
    // Told not to come back, the company is turned back at the ford (OR-10152); Wenna is never in the water there.
    j.put('party', 'oubliette__yard');
    saw(!/black water/.test(j.seen()));
    expect([walk.seen.length, walk.seen.every(Boolean) || walk.seen.join(), walk.breaches]).toEqual([22, true, []]);
  }, 120000);
});

