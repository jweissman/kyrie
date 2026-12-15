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
    for (const step of result.steps) { await s.leg(step.command); }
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
    const yard = await Yard.reached();
    expect(yard).toBeDefined();
    expect(yard!.filter(r => Yard.parley.test(r.does ?? r.id)).map(r => r.label)).toEqual([]);
    expect(yard!.some(r => /Morrow/.test(r.label))).toBe(true);
  }, 120_000);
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
  const g = Glanced.of(j.session);
  return GoldRounds.breach(j.campaign, g.glance, g.screen);
};
// Each step played by its words, a check's outcome forced where one is given, the gold's contract read after it.
const played = async (j: Journey, steps: (string | [string, 'pass' | 'fail'])[], broken: string[]) => {
  for (const step of steps) {
    const [words, roll] = typeof step === 'string' ? [step, undefined] : step;
    j.roll(roll);
    try { await j.play(words); } finally { j.roll(); }
    const b = breach(j);
    if (b) { broken.push(`${words}: ${b}`); }
  }
};
const fight = async (j: Journey, broken: string[]) => {
  for (let n = 0; n < 16 && j.offers('Attack'); n++) { await played(j, ['Attack'], broken); }
};
const lit: [string, 'pass'][] = [['Turn your back to the draught', 'pass'], ['Strike a match', 'pass']];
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
// Resolved: Morrow gone from the yard, the mill let go, the ford road open, and no aim of the opening's left.
const resolved = (j: Journey) => {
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
    expect([has(j, 'talked'), has(j, 'beaten'), has(j, 'penned')]).toEqual([true, false, false]);
    expect(at(j, 'oubliette__captain')).not.toBe('region__s1_oubliette_yard');
    expect(j.holds('knows', 'party', 'oubliette__reeve')).toBe(true);
    resolved(j);
    expect(broken).toEqual([]);
  }, 60000);
  it('is outwitted: Morrow penned in his own toll-pit, the ladder drawn up after him', async () => {
    const j = await begin(), broken: string[] = [];
    await yard(j, broken);
    await played(j, [['Tell Morrow the silver lies in the toll-pit', 'pass']], broken);
    expect([has(j, 'penned'), has(j, 'talked'), has(j, 'beaten')]).toEqual([true, false, false]);
    expect(at(j, 'oubliette__captain')).toBe('region__s1_oubliette_pit');
    expect(has(j, 'caged', 'oubliette__captain')).toBe(true);
    resolved(j);
    expect(broken).toEqual([]);
  }, 60000);
  it('is fought where talk and the trick fail: Morrow beaten, his band sworn to remember the company', async () => {
    const j = await begin(), broken: string[] = [];
    await yard(j, broken);
    // A contested act failed is met: Morrow hears no more of it, and the knot stays open by the other ways.
    await played(j, [['Tell Morrow he has no right to the mill', 'fail']], broken);
    expect([has(j, 'rebuffed'), j.offers('Tell Morrow he has no right')]).toEqual([true, false]);
    expect(j.offers('Attack')).toBe(true);
    await fight(j, broken);
    expect(has(j, 'beaten')).toBe(true);
    expect(has(j, 'feud', 'oubliette__captain', 'party')).toBe(true);
    resolved(j);
    expect(broken).toEqual([]);
  }, 60000);
  it('climbs out where Kell gets away, the grate wrenched open by a roll that each failure eases', async () => {
    const j = await begin(), broken: string[] = [];
    await played(j, [...lit, 'Bank the fire', ['Take Kell as he steps off the ladder', 'fail']], broken);
    expect(has(j, 'ruseFailed')).toBe(true);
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
