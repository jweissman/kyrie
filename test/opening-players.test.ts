import { beaten, round, roundFromBelow } from './support/mill-journey';
import { inspected, script, written } from './support/oubliette-lines';
import { describe, expect, it } from 'bun:test';
import { PlayTool } from '../src/cli/play-tool';
import { Runner, type Said } from '../src/cli/runner';
import type { Journey } from '../src/session/journey';
import { Glanced } from './support/glanced';
import { GoldWatch } from './support/gold-watch';
import { HonestPlayer } from './support/honest-player';
import { ModuleWriter } from 'kyr-lang';
import { Narrator } from '../src/presentation/narrator';
import { ScreenModel } from '../src/ui/screen-model';
import { DangerSense } from '../src/presentation/danger-sense';
import { PlaySession } from '../src/session/play-session';
import { FightBegun } from '../src/presentation/fight-begun';
import { Creation } from '../web/engine/creation';
import { ToldWalk } from './support/told-walk';
import { Wounded } from './support/wounded';
import { Kept } from './support/kept';
import { Called } from './support/called';

// The oubliette's yard is no place to talk Morrow round (the owner's playtest, 12 December, night, OR-8376): the band's
// generic parleys (inhabitants.kyr: ask them to let you by, warn them off, say you are after the same thing) had been
// offered there, and one that succeeded made Morrow tolerate the company while the ford road stayed shut "while Morrow
// holds the yard", with nothing to do. The opening says the band already spoken to (spokenTo, opening.kyr), so no
// parley is offered; the yard is the opening's own to resolve (OR-11019: turned by his debt, read his charter, penned
// in his own pit, paid, or fought), or left by the wheel-slot or the ford gate. Played as the gold leads, from the pit.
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
  // 28 December (DR-390, OR-11019): the owner asked for the complexity ("the situation isn't complex, doesn't involve
  // any knots … not even a complex topology to worm your way out of"), and each is what it now costs. The companion
  // comes sooner (8 to 6: Morrow's word opens the grate, and Aled is cut loose the act after). The open country comes
  // two acts later (17 to 19), within the owner's twenty: the water is let off by the sluice, past the loft. And the
  // first fight comes three later (10 to 13), further from the owner's five: the rats come up the race once it is dry,
  // and nothing before them need be fought (OR-8428, open). Morrow is met at the match (OR-7922: his first word had
  // been said through a hatch, and he was met in the yard at the last).
  static readonly kept = { met: 2, fight: 13, companion: 6, open: 19 };
  static readonly promised = { met: 4, fight: 5, companion: 10, open: 20 };
  static async promises(as: string): Promise<Partial<Record<keyof typeof Yard.kept, number>>> {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', '7', '--as', as,
      '--opening', 'oubliette']));
    const runner = new Runner(journey.session), at: Partial<Record<keyof typeof Yard.kept, number>> = {};
    let said = await Yard.ask(runner, '{"look":true}');
    const done = () => !!(at.fight && at.companion && at.open);
    for (let n = 1; n <= 40 && said && journey.session.campaign.running && !done(); n++) {
      const id = said.led?.[0] ?? Yard.rows(said)[0]?.id;
      if (!id) { break; }
      said = await Yard.ask(runner, JSON.stringify({ act: id }));
      if (journey.holds('witnessed', 'oubliette__captain', 'oubliette__gleam')) { at.met ??= n; }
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
// company; what stands is said. The way up is the mill door now, off the grinding floor, the cellar steps being roped,
// so that is where a flight goes back to; and a blow struck at him ends his word (OR-11081), so that the yard is a
// danger again.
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
  it('goes back the way it came, says who is down, and never carries Aled up into a Morrow it could lose to', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 'talirawe', '--as', 'human/ranger/Gytha',
      '--origin', 'debt', '--opening', 'oubliette']));
    const r = new Runner(journey.session), c = journey.session.campaign;
    const at = () => c.world.one('at', c.playerActor!), yard = 'region__s1_oubliette_yard';
    const floor = 'region__s1_oubliette_stones', word = () => journey.holds('admits', 'oubliette__captain', 'party');
    let s = r.said('look');
    for (let n = 0; n < 40 && at() !== yard; n++) {
      s = await fought(r, await ask(r, s.led?.[0] ?? s.offer.primary[0]!.id), false);
    }
    expect([at(), word()]).toEqual([yard, true]);
    journey.roll('fail');
    try { await ask(r, 'oubliette__turn_him'); } finally { journey.roll(); }
    s = await ask(r, 'attack(oubliette__captain)');
    expect(s.moment).toBe('fight');
    s = await fought(r, s, true);
    expect([at(), word()]).toEqual([floor, false]);
    expect(s.scene.lines.join(' ')).toMatch(/You are clear of the fight\. You\b[^.]* down\b/);
    // Then as the run stood after its rout (made so, not fought for: its dice are the page's): Gytha at 4 of 12,
    // Aled down, and Morrow whole (on the SRD's blows, OR-11018, this bout leaves him a hit point, no match for them).
    // Aled tended, the gold never leads up into a Morrow the company reckons it could lose to (grave, or worse: "A
    // fight: beyond you"), and says what stands in its place.
    Wounded.company(c, m => m.name === 'Gytha' ? 4 : /Aled/.test(m.name) ? 0 : m.state.hp);
    Wounded.whole(c, 'oubliette__captain');
    s = r.said('look');
    expect(DangerSense.grave.has(DangerSense.there(c, 'oubliette__captain')!.danger)).toBe(true);
    for (let n = 0; n < 4 && s.going?.kind === 'gilded' && s.going.act !== `exit:${yard}`; n++) {
      s = await ask(r, s.led![0]!);
    }
    expect(at()).toBe(floor);
    expect(s.going).toMatchObject({ kind: 'frontier', said: expect.stringMatching(
      /^Aled Hale is down, and the way to a healer lies through the mill yard.*, past Captain Morrow\.$/) });
  }, 240000);
});

// The constrained opening's promises measured (the owner's playtest, 12 December, night, OR-8377: "a fight within 5
// acts, a companion within 10, the open world within 20"): acts from the oubliette's first page, the gold followed, to
// Morrow at the grate, to the first fight, to the first companion, and out into the open country. Each held at what it
// is (13 December: the fight at 12, the companion at 6, the open world at 17), so that each only falls; the fight is
// not yet within its promise (OR-8428). Re-pinned 19 December for the knot (OR-8733), and on 28 December for the mill
// made good (DR-390).
describe('the oubliette\'s promises', () => {
  it('come to Morrow, a fight, a companion and the open country in no more acts than kept', async () => {
    const at = await Yard.promises('human/fighter/Odo'), { promised } = Yard;
    console.log(`the oubliette: Morrow met at ${at.met}, a fight at ${at.fight}, a companion at ${at.companion}, the open`
      + ` country at ${at.open} (promised ${promised.met}, ${promised.fight}, ${promised.companion}, ${promised.open})`);
    expect(at.met).toBeLessThanOrEqual(Yard.kept.met);
    expect(at.fight).toBeLessThanOrEqual(Yard.kept.fight);
    expect(at.companion).toBeLessThanOrEqual(Yard.kept.companion);
    expect(at.open).toBeLessThanOrEqual(Yard.kept.open);
    const kept = [at.met! <= promised.met, at.companion! <= promised.companion, at.open! <= promised.open];
    expect(kept).toEqual([true, true, true]);
  }, 120_000);
});

// The oubliette's knot (the owner, 19 December, OR-8733: "there should be at least three things to do to resolve the
// situation … You need to be able to negotiate. Maybe the first combat just comes from wandering the dungeon to find
// something to free Wenna. There should be contested actions here"; OR-8734: a situation as interlocking incidents;
// made good on 28 December, DR-390, OR-11019). Its incidents interlock, each held by the acts' own conditions: the
// grate forced (Kell taken by Wenna's ruse, Morrow's word taken, or the drain swum past it) before the cellar; the
// water let off, or Aled's iron bar, before Wenna; what is learned below before what can be said above; Morrow before
// the ford road. Morrow is resolved four ways besides the silver: turned by the pay he owes (he rides off whole), read
// his own charter (the lord's share left for the reeve), outwitted (penned in his own toll-pit), or fought (his band
// sworn to remember the company), each a contested act played by its words, each a change the world keeps, never prose
// alone. At every turn of every path the gold keeps its contract (GoldWatch.breach). Whole drawn lives: CI's suite and
// the night's.
const begin = async (as = 'human/warrior/Aud'): Promise<Journey> =>
  Kept.asked(['--world', 's0', '--as', as, '--opening', 'oubliette']);
const at = (j: Journey, who: string) => j.campaign.world.one('at', who);
const breach = (j: Journey) => {
  const g = Glanced.of(j.session); return GoldWatch.breach(j.campaign, g.glance, g.screen);
};
// Each step played by its words, a check's outcome forced where one is given, the gold's contract read after it.
type Step = string | [string, 'pass' | 'fail'];
const played = async (j: Journey, steps: Step[], broken: string[]) => {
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
// A light made, and Morrow, whom it brings to the grate, told who holds it and refused; then Wenna asked for the way
// out.
const answered = (who: string): Step[] => [['Turn your back to the draught', 'pass'], ['Strike a match', 'pass'], who,
  'Tell him to find it himself', 'Ask Wenna how to get out'];
const lit = answered('Say nothing');
// Out of the pit by Wenna's ruse, what Morrow owes learned of Kell, the gear taken back, with Wenna still below.
const below = async (j: Journey, broken: string[], how: { lit?: Step[]; asked?: string[] } = {}) => {
  await played(j, [...how.lit ?? lit, ...how.asked ?? [], 'Bank the fire', ['Take Kell as he steps off the ladder', 'pass'],
    'Ask Kell what Morrow pays him', 'To the wheel cellar', 'Gather up what lies here'], broken);
  expect(at(j, 'oubliette__wenna')).toBe('region__s1_oubliette_pen');
};
// Aled cut loose, Wenna freed by the bar he was roped beside, and round by the ladder into the yard, the bell unrung.
const yard = async (j: Journey, broken: string[], how: { lit?: Step[]; asked?: string[] } = {}) => {
  await below(j, broken, how);
  await played(j, ['Cut Aled Hale loose', 'Draw the iron bar', 'To the wheel-pit', "Lever up Wenna's grating",
    ...roundFromBelow], broken);
  expect(j.holds('travelsWith', 'oubliette__wenna', 'party')).toBe(true);
  expect(at(j, 'party')).toBe('region__s1_oubliette_yard');
};
// Up there on Morrow's word till noon instead, which he keeps whatever is said to him, until a blow is struck at him.
const onHisWord = async (j: Journey, broken: string[]) => {
  await played(j, [...lit.slice(0, 3), 'Take his word', 'To the wheel cellar', 'Ask Kell what Morrow pays him',
    'Gather up what lies here', 'Cut Aled Hale loose', 'Draw the iron bar', 'To the wheel-pit',
    "Lever up Wenna's grating", ...roundFromBelow], broken);
  expect(j.holds('admits', 'oubliette__captain', 'party')).toBe(true);
};
// The water let off by the sluice, past the loft, and the race rats that come up it for the first fight.
const shut = ['Up to the grinding floor', 'To the sack loft', 'To the sluice bank', 'Wind the sluice shut'];
// Whom Morrow answers to: the town's store-keeper, bound to the opening (OR-9160); turned, they will not deal with
// the company.
const backer = 'region__s1_merchant';
const turned = (j: Journey) => j.holds('refusesService', backer, 'party');
// Resolved: Morrow gone from the yard, the mill let go, the ford road open, and no aim of the opening's left.
const resolved = (j: Journey) => {
  expect(j.holds('holds', 'oubliette__captain', 'region__s1_oubliette_yard')).toBe(false);
  expect(j.holds('knows', 'party', 'oubliette__freed_mill')).toBe(true);
  expect(j.takes('ford road') || j.offers('To the road into')).toBe(true);
  expect((j.screen().aims ?? []).some(a => a.id.startsWith('oubliette__'))).toBe(false);
};
const debt = 'Tell Morrow there is no pay in this mill', trick = 'Tell Morrow Kell has gone down for the silver';

describe("the oubliette's knot", () => {
  it('meets its first fight below, looking for the means to free Wenna, and frees her only by it', async () => {
    const j = await begin(), broken: string[] = [];
    // Who holds the company, and who pays him, is said when she is asked.
    await below(j, broken, { asked: ['Ask Wenna about Morrow'] });
    expect([j.holds('knows', 'party', 'oubliette__band'), j.holds('knows', 'party', 'oubliette__backer')])
      .toEqual([true, true]);
    await played(j, ['To the wheel-pit'], broken);
    expect([j.offers("Lever up Wenna's grating"), j.offers("Lift Wenna's grating")]).toEqual([false, false]);
    await played(j, ['To the wheel cellar', ...shut, 'To the wheel-pit'], broken);
    await fight(j, broken);
    expect(j.holds('dead', 'oubliette__rats') || j.holds('routed', 'oubliette__rats')).toBe(true);
    await played(j, ["Lift Wenna's grating"], broken);
    expect(j.holds('travelsWith', 'oubliette__wenna', 'party')).toBe(true);
    expect(broken).toEqual([]);
  }, 60000);
  it('is talked round: turned by what he owes, Morrow rides off whole before his six wake', async () => {
    const j = await begin(), broken: string[] = [];
    await yard(j, broken);
    // Each way with him that was learned below stands open together.
    expect([j.offers(debt), j.offers(trick), j.offers('Attack'), j.offers('Read Morrow his charter')])
      .toEqual([true, true, true, false]);
    await played(j, [[debt, 'pass']], broken);
    expect([j.holds('knows', 'party', 'oubliette__turned'), beaten(j.campaign.world), j.holds('captured', 'party', 'oubliette__captain')]).toEqual([true, false, false]);
    expect(at(j, 'oubliette__captain')).not.toBe('region__s1_oubliette_yard');
    // Talked round, he rides off whole, and the one who paid for his ride still deals with the company.
    expect([turned(j), j.holds('knows', 'party', 'oubliette__backer')]).toEqual([false, true]);
    resolved(j);
    await inspected(j);
    expect(broken).toEqual([]);
  }, 60000);
  it('is read his own charter by one he took for a clerk: the lord\'s share left for the reeve', async () => {
    const j = await begin(), broken: string[] = [];
    await yard(j, broken, { lit: answered("Say you are the lord's clerk") });
    await played(j, [['Read Morrow his charter', 'pass']], broken);
    expect([j.holds('knows', 'party', 'oubliette__reeve'), beaten(j.campaign.world), turned(j)]).toEqual([true, false, false]);
    resolved(j);
    expect(broken).toEqual([]);
  }, 60000);
  it('is outwitted: Morrow penned in his own toll-pit, the ladder drawn up after him', async () => {
    const j = await begin(), broken: string[] = [];
    await yard(j, broken);
    await played(j, [[trick, 'pass']], broken);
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
    await onHisWord(j, broken);
    // A contested act failed is met: Morrow hears no more of it, and the knot stays open by the other ways.
    await played(j, [[debt, 'fail']], broken);
    expect([j.holds('toldBy', 'oubliette__captain', 'party', 'oubliette__debt'), j.offers(debt)]).toEqual([true, false]);
    expect(j.offers('Attack')).toBe(true);
    Wounded.at(j.campaign, 'oubliette__captain');
    await fight(j, broken);
    expect(beaten(j.campaign.world)).toBe(true);
    expect(j.holds('toldBy', backer, 'oubliette__riders', 'oubliette__freed_mill')).toBe(true);
    resolved(j);
    expect(broken).toEqual([]);
    // Whom he answers to (OR-9160): the trader of the first settlement, who paid for the ride, will not deal with the
    // company there until the loss is made good, at the gate they trade at (DR-510, 28 December), at its price; then
    // deals with it again.
    expect([turned(j), j.holds('knows', 'party', 'oubliette__shut')]).toEqual([true, true]);
    await j.play('To the road into', '^To .* green$', '^To the gate of ');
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
    await played(j, [...round], broken);
    await fight(j, broken);
    expect([beaten(j.campaign.world), j.holds('captured', 'oubliette__captain', 'party'), at(j, 'party')]).toEqual([false, true, 'region__s1_oubliette_pit']);
    expect(turned(j)).toBe(false);
  }, 60000);
  // Paid with the toll-silver, Morrow rides off with it, and the one who paid for his ride has a third: the company
  // stands the better with him (bonds.kyr's standingWith, a fact the world keeps). The Hales do not, whose miller was
  // loose already (OR-11019).
  it('is paid: Morrow rides off with the silver, and whom he answers to thinks the better of the company', async () => {
    const j = await begin(), broken: string[] = [];
    await below(j, broken);
    await played(j, ['Cut Aled Hale loose', ...shut, 'To the wheel-pit'], broken);
    await fight(j, broken);
    await played(j, ["Lift Wenna's grating", 'Lift the loose flag', 'the toll-silver: Take', ...roundFromBelow,
      'Give Morrow the toll-silver'], broken);
    expect(j.holds('carries', 'oubliette__captain', 'oubliette__tollsack')).toBe(true);
    expect([turned(j), j.campaign.world.number(ModuleWriter.call('standingWith', backer, 'party'))]).toEqual([false, 1]);
    expect(j.holds('travelsWith', 'oubliette__miller', 'party')).toBe(false);
    resolved(j);
    expect(broken).toEqual([]);
  }, 60000);
  // Lives by their own dice: of these he comes off worse to one, and the better of another, whom he drops back under
  // his grate, with the drain left to try (since DR-608 no more the human warrior, once
  // named here as the loser).
  it('meets Kell\'s knife where the ruse misses: tied with his grate open, or the company back under it', async () => {
    const missed = async (j: Journey, broken: string[]) => {
      await played(j, [...lit, 'Bank the fire'], broken);
      Wounded.at(j.campaign, 'oubliette__kell');
      await played(j, [['Take Kell as he steps off the ladder', 'fail']], broken);
      return j.holds('captured', 'party', 'oubliette__kell');
    };
    const broken: string[] = [];
    let won: Journey | undefined, lost: Journey | undefined;
    for (const as of ['human/warrior/Aud', 'human/mage/Aud', 'dwarf/cleric/Aud', 'human/thief/Aud', 'dwarf/warrior/Aud']) {
      if (won && lost) { break; }
      const j = await begin(as);
      if (await missed(j, broken)) { won ??= j; } else { lost ??= j; }
    }
    if (!won || !lost) { throw new Error(`Kell ${won ? 'beaten' : 'the better'} every time`); }
    await played(won, ['To the wheel cellar'], broken);
    expect(at(won, 'party')).toBe('region__s1_oubliette_cellar');
    expect([lost.takes('To the wheel cellar'), lost.offers('Bank the fire'), lost.offers('Swim the drain')])
      .toEqual([false, false, true]);
    expect(broken).toEqual([]);
  }, 60000);
  // Led by the page alone (HonestPlayer), from the dark to the yard: the gold never breaks its contract, and the yard
  // offers the talk and the fight together, the talk in gold. (The trick beside them wants Kell taken, and the gold
  // comes up on Morrow's word: the three stand together above, in "is talked round".)
  it('is led by its gold from the dark to the yard, where the talk leads and the fight stands beside it', async () => {
    const j = await begin(), h = new HonestPlayer(j.session), broken: string[] = [];
    for (let n = 0; n < 40 && at(j, 'party') !== 'region__s1_oubliette_yard'; n++) {
      const b = GoldWatch.breach(j.campaign, h.glanced.glance, h.glanced.screen);
      if (b) { broken.push(`move ${n}: ${b}`); }
      if (!await h.step()) { break; }
    }
    expect(at(j, 'party'), h.log.join('\n')).toBe('region__s1_oubliette_yard');
    expect(broken).toEqual([]);
    const rows = j.choices().map(c => c.label);
    expect(rows.some(l => l.startsWith(debt)), rows.join(' | ')).toBe(true);
    expect(rows.some(l => l.startsWith('Attack'))).toBe(true);
    // And the gold leads to the talk first, Morrow standing alone with his six asleep: never the fight as the one
    // golden path.
    expect(h.glanced.glance.acts.find(a => a.continues)?.label).toMatch(/^Tell Morrow there is no pay in this mill/);
  }, 60000);
});

// The oubliette's cold plays mended (open-1219's three blind bots on the runner, doc/architecture/mission-22/beta/cold/
// results/2026-12-19-*-knot), each where a life the bots played met it, a woodcraft-poor thief's: what is said of noon
// holds by the world's clock (OR-8803); the match, sheltered, within reach (OR-8804); the rats heard before the act
// that brings them, and a life they beat told how it mends, and mended (OR-8805).
const thief = async (): Promise<Journey> =>
  Kept.asked(['--world', 's0', '--as', 'human/thief/Nest', '--opening', 'oubliette']);
const hp = (j: Journey) => j.screen().party.map(m => [m.hp, m.maxHp]);
describe("the oubliette's cold plays", () => {
  it('says noon as to come only before it, and the hanging as done after it (OR-8803)', async () => {
    const j = await thief(), seen = () => j.screen().observed.map(o => o.text).join(' ');
    expect(seen()).toMatch(/hangs my father at noon/);
    // Morrow's round breaks a wait off each hour (OR-11019), and the hanging is an hour after noon.
    for (let n = 0; n < 12 && !j.holds('dead', 'oubliette__miller'); n++) { await j.play('Wait an hour'); }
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
  it('lets the rats be heard before the way down that brings them, and tells a life they beat how it mends (OR-8805)',
    async () => {
      const j = await thief(), broken: string[] = [];
      await played(j, [...lit, 'Bank the fire', ['Take Kell as he steps off the ladder', 'pass'],
        'To the wheel cellar', 'Gather up what lies here', ...shut], broken);
      expect(at(j, 'oubliette__rats')).not.toBe('region__s1_oubliette_wheelpit');
      expect(j.latest).toMatch(/squeal/);
      await played(j, ['To the wheel-pit'], broken);
      expect(at(j, 'oubliette__rats')).toBe('region__s1_oubliette_wheelpit');
      // Met hurt, as the gold-ignorer met them (7 to 1 in three misses): at one hit point, the rats' first bite fells
      // it.
      Wounded.company(j.campaign, () => 1);
      const yielded = () => j.holds('yielded', 'party', 'oubliette__rats');
      for (let n = 0; n < 12 && !yielded() && j.offers('Attack'); n++) { await j.play('Attack'); }
      expect(yielded()).toBe(true);
      expect(hp(j)[0]![0]).toBeLessThan(hp(j)[0]![1]!);
      expect(j.latest).toMatch(/straw/);
      // The pit's straw a bed: lain up on (the rest broken while Aled is taken up to the wheel and hanged), the life
      // comes up whole.
      await played(j, ['To the wheel cellar', 'To the oubliette'], broken);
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
      ['Take Kell as he steps off the ladder', 'pass'], 'To the wheel cellar', 'Gather up what lies here',
      'Cut Aled Hale loose', 'Draw the iron bar'], broken);
    expect(gear()).toContain('crowbar');
    await played(j, ['To the wheel-pit', "Lever up Wenna's grating", ...roundFromBelow], broken);
    Wounded.company(j.campaign, m => m.name === 'Aled Hale' ? 0 : m.state.hp);
    await played(j, ['To the grinding floor'], broken);
    const aled = j.holds('travelsWith', 'oubliette__miller', 'party');
    expect([aled, /hangs from his own wheel|creaks once|Cut ropes/.test(shown())])
      .toEqual([true, false]);
    // The silver lies under the race: the sluice wound shut, and the rats that come up it driven off.
    await played(j, [...shut.slice(1), 'To the wheel-pit'], broken);
    Wounded.at(j.campaign, 'oubliette__rats');
    await fight(j, broken);
    await played(j, ['Lift the loose flag', 'the toll-silver: Take'], broken);
    expect(gear()).toContain('toll_silver');
    await played(j, roundFromBelow, broken);
    expect(shown()).not.toMatch(/hangs from his own wheel/);
    await played(j, ['Give Morrow the toll-silver'], broken);
    expect([gear().includes('toll_silver'), /Aled cuts the noose/.test(j.latest), /You lay Aled by his mill/.test(j.latest)])
      .toEqual([false, false, true]);
    // The creditor says what the debt is for, asked (OR-9891).
    await played(j, ['To the gate of Grovewatch', Called.town(j).say('Ask {merchant} what you owe')], broken);
    expect(j.latest).toMatch(/Fifty coin, for .+ you lost at the ford/);
  }, 60000);
});

// Feature pins: see test/features/choice/consequence.pin.test.ts. World › Wenna's knowledge, paced (OR-8721, the
// owner's playtest of 18 December: "Wenna just gives you all this exposition at once; but it needs to be processed
// more gradually than that"; the architecture review of 21 December, item 7). The condemned's life begins there.
// What Wenna says comes when the company has grounds to hear it, and each telling says why she says it now:
// - woken, in the dark, she says what she needs (a light: the life lies on the only dry straw) and why (Morrow hangs
//   her father at noon), and nothing else;
// - asked, she says who she is and why she is in the water; and, his threat being known, who Morrow is and who sleeps
//   in her barn;
// - seen (the pit lit), Morrow comes to the light and asks who holds it: how the life came to be down here is its own
//   to say to him (its origin's reason, a fact it knows from the start), and she says nothing while he stands there
//   (OR-11019);
// - asked how to get out, once he has gone back up and she can see the one she is trusting, her plan (Kell, who wants
//   the silver for himself, brought down the ladder by her word);
// - where the silver lies is never hers to say: her father has not told her.
// The walk is the oubliette's own (begin: a warrior on s0), its lines read from what each act told. And each act
// and each line it told, as the command's result keeps them by their ids, names the script line it was written at
// (StockOpenings.written; item 7: "preserve source identity into the command result"), the words told found there.
// What Wenna says on the screen as it stands (heard in the dark), or in the act just taken.
const hers = (text: string): string[] => [...text.matchAll(/'[^']*'(?:,? says Wenna[^']*'[^']*')?/g)].map(m => m[0]);
const knows = (j: Journey, fact: string) => j.holds('knows', 'party', `oubliette__${fact}`);
const told = ['plan', 'charter', 'band', 'backer', 'debt'];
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
      // (A question put is said by the rule that puts it, written where the question is: PutQuestions.)
      const at = written[l.id.split('@')[0]!.replace(/_put$/, '')];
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
    expect(dark[1]).toMatch(/Morrow hangs my father at noon.*only dry straw.*Have you a light\?/);
    expect(dark.join(' ')).not.toMatch(/loft|clerk|map|sister|sellsword|Kell wants|silver|forty years/i);
    expect(known(j)).toEqual([]);
    // What she can be asked in the dark: who she is, and then about the man she has named; never the way out, which
    // waits on a light.
    const asked = () => ['Ask Wenna who she is', 'Ask Wenna about Morrow', 'Ask Wenna how to get out'].map(a => j.offers(a));
    expect(asked()).toEqual([true, false, false]);

    // Asked: why she is in the water.
    await sourced(j, 'Ask Wenna who she is');
    expect(j.latest).toMatch(/I spat in Morrow.s face\. He put me in here to cool off/);
    expect([known(j), asked()]).toEqual([[], [false, true, false]]);

    // Seen: the pit lit, Morrow comes to it and asks who holds the light; Wenna says nothing of her own, and her way
    // out is not to be asked for under his ear.
    await sourced(j, 'Strike a match, three left', 'Strike a match, two left', 'Strike a match, one left');
    expect(j.holds('benighted', 'party')).toBe(false);
    expect(j.latest).toMatch(/A light, under my floor\. Who.s holding it\?/);
    expect(j.latest).not.toMatch(/Kell wants the silver/);
    expect([knows(j, 'threat'), known(j)]).toEqual([true, []]);
    expect(j.offers('Ask Wenna how to get out')).toBe(false);
    // Asked: the life's own reason, a fact it knew (the wanderer's: the loft), told to him or kept.
    expect(knows(j, 'why_default')).toBe(true);
    await sourced(j, 'Say you paid a penny for a bed');
    expect(j.latest).toMatch(/A penny\. Then you were robbed twice tonight/);
    await sourced(j, 'Tell him to find it himself');

    // Asked how to get out, he being gone: her plan, two lines, and the knowledge it is.
    await sourced(j, 'Ask Wenna how to get out');
    const plan = hers(j.latest).filter(l => /Kell|fire|ladder/.test(l));
    expect(plan.length).toBeLessThanOrEqual(2);
    expect(j.latest).toMatch(/Kell wants the silver for himself/);
    expect(known(j)).toEqual(['plan']);
    expect(j.offers('Bank the fire')).toBe(true);
    expect(j.offers('Ask Wenna how to get out')).toBe(false);

    // Asked: Morrow, his band, and who paid his ride. Where the silver lies, she is never asked.
    await sourced(j, 'Talk to Wenna Hale', 'Ask Wenna about Morrow');
    expect(j.latest).toMatch(/A sellsword\. .+ the trader paid his ride\. His six are asleep in our barn/);
    expect(known(j)).toEqual(['plan', 'band', 'backer']);
    expect(j.choices().some(c => /Wenna .*silver/.test(c.label))).toBe(false);
  }, 60000);
});

// The careful reader's third cold run (2026-12-25-careful-reader-v3-3: talirawe, Gytha, a hero ranger of the Fox, of
// the debt origin, begun in the oubliette), replayed headless on its path from the yard on, where every failure was:
// - OR-10122: the debt is told over the dark as the life begins (its premise named the creditor by an import the
//   world fills, so the origin's opening was never made and the dark told every life Wenna's whisper alone);
// - OR-10120: the try at Morrow that failed into his fight opens it on its roll (no roll had been said);
// - OR-10123: Aled, standing, stays at his mill in words that say so (he had been "laid by his mill");
// - OR-10124: the toll-silver's half counted into the company's hand, the sack Aled's;
// - OR-10125: the riders' word comes to the one who paid for their ride, and Wenna claims nothing the world keeps not;
// - OR-10126: Garrick's wolves, twelve coin, kept among the aims; OR-10129: what she gathers told to her;
// and at every turn the telling's contract holds (ToldContract, OR-10066: a roll, a bargain). The life: ToldWalk.gytha.
describe('the careful reader\'s third run, replayed', () => {
  it('tells the debt over the dark as the life begins', async () => {
    const debt = (await new Creation().generate('talirawe')).origins?.find(o => o.id === 'debt');
    const owed = Called.town(await ToldWalk.gytha())
      .like(/^You owe {merchant}, who trades here, fifty coin for .+ you lost at the ford last spring\./);
    expect(debt?.opening?.beats[0]).toMatch(owed);
  }, 60000);
  it('says the roll, the silver, Aled, the riders and Garrick\'s wolves, the telling\'s contract held', async () => {
    const j = await ToldWalk.gytha(), c = j.campaign, walk = new ToldWalk(j), played = walk.played.bind(walk);
    await played(['Turn your back to the draught', 'pass'], ['Strike a match', 'pass'],
      'Say nothing', 'Tell him to find it himself', ['Ask Wenna how to get out', 'pass'], 'Bank the fire',
      ['Take Kell as he steps off the ladder', 'pass'], 'Ask Kell what Morrow pays him', 'To the wheel cellar',
      'Cut Aled Hale loose', 'Gather up what lies here');
    // She is the one who plays: "you gather", never "Gytha gathers" (OR-10129, OR-10936).
    expect([/You gather \w/.test(j.latest), /Gytha gathers/.test(j.latest)]).toEqual([true, false]);
    await played('Draw the iron bar', 'To the wheel-pit', "Lever up Wenna's grating", ...roundFromBelow);
    // Morrow gives one with no word of his a few minutes; a try at him that fails spends them, and brings him on: the
    // fight opens on its roll.
    let opened: string[] | undefined;
    const since = c.history.length;
    await walk.fought(trick, battle => {
      opened ??= FightBegun.lines(c, since, trick);
      return PlaySession.auto(battle);
    }, 'fail');
    expect(opened?.[0]).toMatch(/fails the deception check \(d20 1 /);
    expect([j.holds('assumesFalse', 'oubliette__captain', 'oubliette__decoy'), j.offers(trick)]).toEqual([true, false]);
    expect([/Aled cuts the noose down, and stays by his mill/.test(j.latest),
      /You lay Aled by his mill/.test(j.latest), j.holds('travelsWith', 'oubliette__miller', 'party'),
      /Forty years of tolls\. Half is yours/.test(j.latest), /see where they stop/.test(j.latest)])
      .toEqual([true, false, false, true, false]);
    await played('To the gate of Grovewatch');
    expect(j.latest).toMatch(/Morrow’s riders came through\. Fifteen, or you buy nothing/);
    // Garrick lives in the country's town now, and is gone to there (DR-510, 28 December).
    const garrick = c.module.entities.find(e => e.name.startsWith('Garrick Thorne, '))!.id;
    await played(...Called.town(j).all('Pay {merchant} your debt', 'To Grovewatch green', "To {innkeeper}'s house"), `>${garrick}`,
      ["Watch Garrick Thorne's sword hand", 'pass'], 'Ask Garrick Thorne about his hand', 'Say you will kill it for him');
    expect(j.screen().aims?.map(a => a.text)).toContain("Kill the hollow's wolf for Garrick Thorne: twelve coin.");
    expect(walk.breaches).toEqual([]);
  }, 120000);
});

// The fourth (2026-12-26-careful-reader-v3-4: Gytha again, born under the Lantern), replayed on the branch no run had
// reached: the bout with Morrow lost, the company dropped back in the pit, Aled hanged at noon, Kell's release. Each
// failure it met (OR-10150..OR-10159) said where it was mended, and the telling's contract held at every turn; and
// the fifth's (careful-reader-v3-5) told leads, on the same road.
describe("the careful reader's fourth run, replayed", () => {
  it('keeps the pit, Aled, Wenna, the hanging and the release true, the telling\'s contract held', async () => {
    const j = await ToldWalk.gytha(), walk = new ToldWalk(j), saw = walk.saw.bind(walk), called = Called.town(j);
    await walk.played(['Turn your back to the draught', 'pass'], ['Strike a match', 'pass'], 'Say nothing',
      'Tell him to find it himself', 'Ask Wenna how to get out', 'Bank the fire',
      ['Take Kell as he steps off the ladder', 'pass']);
    // Kell told as he lies, and the grate no longer said to be out of reach, open (OR-10155, OR-10153).
    saw(/Kell lies in the straw, tied/, !/beyond your reach/.test(j.seen()), j.takes('To the wheel cellar'));
    await walk.played('Ask Kell what Morrow pays him', 'To the wheel cellar', 'Cut Aled Hale loose',
      'Gather up what lies here', ...shut, 'To the wheel-pit');
    // The sluice shut, and the wheel standing for what hangs from it at noon.
    for (let n = 0; n < 12 && j.offers('Attack'); n++) { await walk.played('Attack'); }
    await walk.played("Lift Wenna's grating", 'Ask Aled about Morrow');
    // Aled cut loose speaks, and is named as he stands (OR-10150).
    saw(/fights for pay/, !j.screen().people.some(p => /roped/.test(p.name)));
    await walk.played('Up to the sluice bank', 'Draw the gate-bolt', 'To the mill yard');
    await walk.fought(debt, ToldWalk.idle, 'fail');
    // Dropped back in the pit: the one aim says the frontier (OR-10156).
    saw(j.holds('captured', 'oubliette__captain', 'party'), /^You are bolted in[^|]*$/.test(j.screen().aims!.map(a => a.text).join('|')));
    // Searched as it is thrown back, it has nothing left on it; Kell, thrown back past, is loosed (OR-10876).
    const [hero] = j.campaign.readout.partyIds;
    const has = () => j.campaign.readout.creatures.find(x => x.id === hero)!.state.inventory!.map(i => i.id);
    saw(/All you were carrying is taken from you/, /Kell they haul up, and cut loose/, !has().length);
    await walk.played('Wait and watch', 'Sit in the straw and wait', 'Climb out past Kell');
    saw(/You have your own things back/, has().length > 3, !has().some(i => /bar$/.test(i)));
    // Wenna's word and grief and no hour the clock denies (OR-10156, OR-10159; a rest wants the food Morrow took); set
    // down where the line says, the debt told as it binds, the hanging's word (OR-10154).
    saw(/He was asked\. So were you|Overhead, the wheel creaks/, /Father!/, /Wenna turns her face/, !/Late in the day/
      .test(j.page), /marches you to the gate of Grovewatch/, called.like(/You owe {merchant} fifty coin/),
      /They hanged Aled Hale/, j.at('party') === 'region__s1_shop', !j.takes('To the mill yard'));
    // And the fifth run's (careful-reader-v3-5, OR-10202): the creditor names only the house where work is heard of,
    // and come into the market the way there is among the four, beside the aim to take up; no act did nothing
    // (OR-10200).
    await walk.played(...called.all('Talk to {merchant}', 'Ask {merchant} what you owe',
      'Ask {merchant} where a person finds fifty coin', 'Tell {merchant} you will have it by market day'));
    saw(!/notice by the well|the inn\b/.test(j.page), called.like(/Ask at {innkeeper}.s house/));
    await walk.played('Take your leave', 'To Grovewatch green');
    const four = (new Runner(j.session).said() as Said).offer.primary.map(o => o.label);
    saw(four.includes(called.say('To {innkeeper}\'s house')), !j.session.receipts.some(r => r.inert));
    // Told not to come back, the company is turned back at the ford (OR-10152); Wenna is never in the water there.
    j.put('party', 'oubliette__yard');
    saw(!/black water/i.test(j.seen()));
    expect([walk.seen.length, walk.seen.every(Boolean) || walk.seen.map((x, i) => x ? "" : i).join(" "), walk.breaches]).toEqual([27, true, []]);
  }, 120000);
});

