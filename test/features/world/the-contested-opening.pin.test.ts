import { describe, expect, it } from 'bun:test';
import { PlayTool } from '../../../src/cli/play-tool';
import { StockOpenings } from '../../../src/world/stock-openings';
import { FreshSeeds } from '../../../src/world/fresh-seeds';
import type { Journey } from '../../../src/session/journey';
import { EngineHost } from '../../../web/engine/engine-host';
import type { Frame } from '../../../src/creation/protocol';
import { GoldFollower } from '../../support/gold-follower';
import { DangerSense } from '../../../src/presentation/danger-sense';
import { Marks } from '../../../src/presentation/marks';
import type { Campaign } from '../../../src/campaign/campaign';
import { ModuleWriter } from 'kyr-lang';
import { Walked } from '../../support/walked';
import { Runner } from '../../../src/cli/runner';
import { Presses } from '../../../src/presentation/press';
import { ChoiceList } from '../../../src/presentation/choice-list';

// A walker's act through the page's host, a fight it opens fought by the company's tactics (Walked.fought); a fight
// ended, the place drawn again once its page is let go.
const fought = async (host: EngineHost, command: string): Promise<Frame> => {
  const f = await Walked.fought(host, command);
  return GoldFollower.rows(f).length ? f : await host.handle({ kind: 'unbind' }) as Frame;
};

// The contested opening (the owner, 6 December: doc/design/direction-2026-12-06-contested.md; its teleplay,
// doc/design/teleplays/oubliette.md): the oubliette under the mill at the ford, begun on two reference seeds. Its
// properties, never a transcript: the life begins in the pitch dark and the first act offered makes a light; the
// inciting event (the captain's threat through the grate) is heard before any press and known by the first act; Wenna
// is won against her will and joins in the same act; and an untied knot (the alarm-bell rope) puts the band in the
// yard beside the captain, where a cut one leaves him alone. Whole drawn lives, about thirty seconds: CI's suite and
// the night's (test/lanes.json).
const begin = async (world: string): Promise<Journey> =>
  (await PlayTool.start(PlayTool.parse(['--world', world, '--as', 'human/warrior/Aud', '--opening', 'oubliette']))).journey;
const morrow = (c: Campaign) => DangerSense.there(c, 'oubliette__captain')!;
const press = (k: Journey, label: string) => ChoiceList.explore(k.screen()).flatMap(x => x.choices)
  .find(c => c.label.startsWith(label))?.press;
const pit = (j: Journey) => j.holds('at', 'party', 'region__s1_oubliette_pit');
// The grate is forced before the cellar is come to (OR-8092): its rusted bar wrenched until it comes out, a roll of
// brawn each pull; then the steps as written.
const go = async (j: Journey, ...steps: string[]): Promise<void> => {
  for (const step of steps) {
    for (let n = 0; step === 'To the wheel-race cellar' && n < 12 && !j.holds('oubliette__grateForced', 'party'); n++) {
      await j.play('Wrench out the rusted bar');
    }
    await j.play(step);
  }
};
// Three matches struck against the draught (none can beat twenty-five unsheltered), and Wenna's whisper lights it.
const dark = ['Strike a match, three left', 'Strike a match, two left', 'Strike a match, one left'];
const into = [...dark, 'Feel through the straw', "Throw the straw rope at Wenna's feet", 'To the wheel-race cellar',
  'Attack'];

const opened = async (world: string): Promise<void> => {
  const j = await begin(world);
  expect(pit(j)).toBe(true);
  expect(j.holds('benighted', 'party')).toBe(true);
  expect(j.takes('wheel-race')).toBe(false);
  // A prisoner holds nothing: no torch or candle beside the authored flint, and the origin's errand neither offered
  // nor headed until the opening is left for the town.
  expect(j.choices().some(c => /^light_\w*\(|^use_item\(/.test(c.command))).toBe(false);
  expect(j.choices().some(c => c.command?.startsWith('follow:'))).toBe(false);
  // The threat is heard in the dark before any press, through the grate (OR-8022), and known by the first act.
  expect(j.screen().observed.some(o => /Noon, miller, from your own wheel/.test(o.text))).toBe(true);
  await go(j, into[0]!);
  expect(j.holds('knows', 'party', 'oubliette__threat')).toBe(true);
  await go(j, ...into.slice(1, 3));
  expect(j.holds('benighted', 'party')).toBe(false);
  await go(j, ...into.slice(3, 5));
  // Won, she joins in the same act: no second "Ask to join".
  expect(j.holds('travelsWith', 'oubliette__wenna', 'party')).toBe(true);
  expect(j.offers('Ask Wenna Hale to join the company')).toBe(false);
  expect(j.choices().some(c => c.command?.startsWith('follow:'))).toBe(false);
  expect((j.screen().aims ?? []).every(a => a.id.startsWith('oubliette__'))).toBe(true);
};

describe('the contested opening, the oubliette under the mill', () => {
  it('on s0: the threat in the dark, light first, and Wenna won', () => opened('s0'), 60000);
  it('on fresh1: the threat in the dark, light first, and Wenna won', () => opened('fresh1'), 60000);
  // The light, orchestrated (the owner, 6 December: three dry matches, a roll against twenty-five, something pushing
  // back, and a whisper if every roll is flubbed): each failure spends a match and the pit answers; the three spent,
  // Wenna lights it, never a softlock. The draught can be met: a back turned to it brings the roll within reach.
  it("lights the pit by three matches against the draught, and Wenna's whisper when all three fail", async () => {
    const j = await begin('s0'), n = (f: string, ...a: string[]) => j.campaign.world.number(ModuleWriter.call(f, ...a));
    expect(n('oubliette__matches', 'party')).toBe(3);
    expect(n('toBeat', 'dc_draught')).toBe(25);
    await go(j, 'Strike a match');
    expect([n('oubliette__matches', 'party'), j.holds('benighted', 'party')]).toEqual([2, true]);
    expect(j.latest).toContain('Light in the hole');
    await go(j, 'Strike a match, two left');
    expect(j.latest).toContain('That’s two');
    expect(press(j, 'Strike a match, one left'))
      .toMatchObject({ kind: 'hold', ms: Presses.long });
    await go(j, 'Strike a match, one left');
    expect(j.holds('benighted', 'party')).toBe(false);
    expect(j.latest).toMatch(/.Stop\. You.ll wake the whole barn\.. Steel rings on flint/);
    // Morrow's threat is his own speech, for every client (OR-7919): the session records it by him, never narration;
    // and the runner's offer turns to Wenna where her swearing is led (OR-7917), so that what she says can be asked.
    const r = await begin('s0'), runner = new Runner(r.session);
    type Seen = { offer: { primary: { id: string; label: string }[]; rest: { id: string; label: string }[] } };
    let seen = await runner.ask('{"look":true}') as Seen;
    for (const step of dark) {
      const row = [...seen.offer.primary, ...seen.offer.rest].find(o => o.label.startsWith(step))!;
      seen = await runner.ask(JSON.stringify({ act: row.id })) as Seen;
    }
    const said = r.session.said(r.campaign.history.length - 1) ?? [];
    expect(said.some(l => l.by === 'Captain Morrow' && /Hear me, miller.s girl/.test(l.text)))
      .toBe(true);
    expect(said.some(l => !l.by && /Hear me/.test(l.text))).toBe(false);
    // The runner's own Talk to row was reverted (a client inventing a control); OR-7917 asks it of the engine.
    const sheltered = await begin('s0');
    // The presses the three matches teach (OR-7921): a strike a tap, the shelter a hold, the last match the long one.
    expect(press(sheltered, 'Strike a match')).toBeUndefined();
    expect(press(sheltered, 'Turn your back')).toMatchObject({ kind: 'hold', ms: Presses.ms });
    await sheltered.play('Turn your back to the draught');
    expect(sheltered.campaign.world.number(ModuleWriter.call('toBeat', 'dc_draught'))).toBe(16);
  }, 60000);
  // Then, quickly and in this order (the owner: "the next interactions should be a conversation, recruitment,
  // combat"): Wenna in speech, Wenna won, the race rats fought, each within a handful of acts of the first.
  it('comes to a talk, a recruitment and a fight within eight acts, in that order', async () => {
    const j = await begin('s0'), at: Record<string, number> = {};
    const steps = [...dark, 'Talk to Wenna Hale', 'Ask Wenna about the toll-silver', 'Feel through the straw',
      "Throw the straw rope at Wenna's feet", 'To the wheel-race cellar', 'Attack'];
    for (const [i, step] of steps.entries()) {
      await go(j, step);
      if (/Forty years of ford tolls/.test(j.latest) && at.talk === undefined) { at.talk = i + 1; }
      if (j.holds('travelsWith', 'oubliette__wenna', 'party') && at.recruit === undefined) { at.recruit = i + 1; }
      if (j.holds('dead', 'oubliette__rats') || j.holds('routed', 'oubliette__rats')) { at.fight ??= i + 1; }
    }
    expect(at.talk).toBeLessThanOrEqual(5);
    expect(at.talk! < at.recruit! && at.recruit! < at.fight!).toBe(true);
    expect(at.fight).toBeLessThanOrEqual(9);
  }, 60000);
  // The gear Morrow's men took, in a heap in the cellar (the race rats come up once it is back in hand), the rats
  // fought, and to the yard by the cellar's steps.
  const armed = async (j: Journey) => {
    await go(j, ...dark, 'Feel through the straw', 'To the wheel-race cellar', 'Gather up what lies here', 'Wait a while', 'Attack');
  };
  it('changes the yard by the bell-rope: cut, the captain stands alone', async () => {
    const rider = async (cut: boolean) => {
      const j = await begin('s0');
      await armed(j);
      await go(j, ...cut ? ['Cut the bell-rope'] : [], 'Up to the mill yard');
      return j.holds('at', 'oubliette__riders', 'region__s1_oubliette_yard');
    };
    expect(await rider(false)).toBe(true);
    expect(await rider(true)).toBe(false);
  }, 60000);
  it("throws the company's gear in a heap in the cellar, to be taken back there in one act", async () => {
    const j = await begin('s0');
    expect(j.holds('at', 'oubliette__held_1', 'region__s1_oubliette_cellar')).toBe(true);
    expect(j.holds('at', 'oubliette__rats', 'region__s1_oubliette_cellar')).toBe(false);
    await go(j, ...into.slice(0, 4), 'To the wheel-race cellar');
    expect(j.choices().some(c => c.command?.startsWith('take_pile('))).toBe(true);
  }, 60000);
  // The drama is the aim: led by its gold alone, a fight answered by the company's tactics as the page's turns are,
  // from the flint through the gear, the rats, the bell-rope and the yard to Morrow beaten, and the opening let go:
  // the origin's errand the company's again, to be taken up in the town (GoldFollower's walks begin with none).
  const led = async (world: string) => {
    const host = new EngineHost(() => undefined);
    let f = await host.handle({ kind: 'begin', campaign: 'world', seed: world, origin: 'order', opening: 'oubliette',
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] }) as Frame;
    const aims: string[] = [], labels: string[] = [], c = () => host.played!.campaign, w = () => c().world;
    let forecast: ReturnType<typeof morrow> | undefined;
    for (let acts = 0; acts < 30; acts++) {
      const aim = f.screen.aims?.find(a => a.followed)?.id;
      if (!aim?.startsWith('oubliette__')) { break; }
      if (aim === 'oubliette__o_yard') { forecast = morrow(c()); }
      const step = aim.replace('oubliette__', '');
      if (aims.at(-1) !== step) { aims.push(step); }
      const gilt = GoldFollower.rows(f).filter(x => x.tone === 'gold');
      const gold = gilt.find(x => x.row.command)?.row ?? gilt.flatMap(x => x.row.children ?? []).find(c => c.command);
      expect(gold?.command, `nothing gold at ${f.screen.place.name} under ${aim}`).toBeDefined();
      labels.push(gold!.label);
      f = await fought(host, gold!.command!);
    }
    // Never gold on a strike the engine reads beyond the company while the back turned to the draught would bring it
    // within reach (OR-7924): the shelter first, then the match.
    expect(labels[0]).toMatch(/^Turn your back to the draught/);
    expect(labels.filter(l => / · beyond you/.test(l))).toEqual([]);
    expect(aims, `${aims.join(' ')}`).toEqual(['o_dark', 'o_rope', 'o_grate', 'o_pit', 'o_rats', 'o_gear', 'o_bell', 'o_yard', 'o_morrow']);
    // The knots tied by gold alone (OR-7728): Wenna won by the rope, Aled cut loose, the bell-rope cut; the captain a
    // warrior of the second level, as authored (OR-7729); the forecast before the yard reads him beatable (OR-7763).
    const me = c().playerActor!;
    expect(w().test(ModuleWriter.call('travelsWith', 'oubliette__wenna', me))).toBe(true);
    expect(w().test(ModuleWriter.call('oubliette__freed', me))).toBe(true);
    expect(w().test(ModuleWriter.call('state', 'oubliette__bellrope', 'oubliette__cut'))).toBe(true);
    expect(w().test(ModuleWriter.call('oubliette__beaten', me))).toBe(true);
    expect(forecast && Marks.asks(forecast)).toBe(false);
    expect(['slight', 'fair', 'hard']).toContain(forecast!.danger);
    expect(f.screen.aims?.some(a => a.id.startsWith('oubliette__'))).toBeFalsy();
    expect(GoldFollower.rows(f).some(x => x.row.command?.startsWith('follow:'))).toBe(true);
  };
  it('leads every step by gold on s0, the knots tied, to a warrior Morrow beaten and the release', () => led('s0'),
    120000);
  it('leads every step by gold on pufopude, the knots tied, to a warrior Morrow beaten and the release',
    () => led('pufopude'), 120000);
  // Untied (OR-7763): a life alone, the bell-rope left as it is, reads the yard grave (Morrow and the rider the bell
  // wakes), and the fight is asked before it is joined.
  it('reads the yard grave before it with the knots untied', async () => {
    const j = await begin('s0');
    await armed(j);
    expect(j.holds('travelsWith', 'oubliette__wenna', 'party')).toBe(false);
    const forecast = morrow(j.campaign);
    expect(['grave', 'deadly']).toContain(forecast.danger);
    expect(Marks.asks(forecast)).toBe(true);
  }, 60000);
  // What the yard tells of the allies is what the life did (OR-7770): on s0, Wenna won and the bell-rope cut, Aled
  // left bound, the yard is won, and no line has Aled open his chest or speak of Wenna, nor is its coin paid.
  it('tells the yard won without Aled where the life left him bound', async () => {
    const j = await begin('s0');
    await go(j, ...into.slice(0, 7), 'Gather up what lies here', 'Cut the bell-rope', 'Up to the mill yard');
    const gold = j.campaign.world.number(ModuleWriter.call('quantity', 'party', 'gold'));
    await go(j, 'Attack');
    expect([j.holds('oubliette__beaten', 'party'), j.holds('oubliette__freed', 'party')]).toEqual([true, false]);
    expect(j.latest).toContain('splash away over the ford');
    expect(j.latest).not.toMatch(/Aled|toll-chest|Half is yours/);
    expect(j.campaign.world.number(ModuleWriter.call('quantity', 'party', 'gold'))).toBe(gold);
  }, 60000);
  // Home (OR-7792, the owner's basic fantasy: a friend, a home, an adventure with them, home again, and wanting to go
  // again): released with Wenna, down once to the stair, the loft bought of Finnan, down to the back-stone, its band
  // fought and its find taken up, and home. Wenna's line names both from the world's record of the trip, kept and
  // counted; the find goes on the shelf, and the loft points at the level below.
  it('comes home with Wenna to the loft, by what the trip met, and looks to the level below', async () => {
    const j = await begin('s0'), P = (x: string) => `region__s1_${x}`;
    const told = () => j.taken.at(-1)?.told ?? '';
    const n = (x: string) => j.campaign.world.number(ModuleWriter.call(P(x), 'party'));
    await go(j, ...into.slice(0, 7), 'Gather up what lies here', 'Cut Aled Hale loose from the wheel-shaft',
      'Cut the bell-rope', 'Up to the mill yard', 'Attack',
      'To the road into Oakhythe', ...['green', 'wood_edge', 'wood_ride', 'wood_stones'].map(x => `>${P(x)}`),
      '?Wait an hour', `>${P('ud')}`, `>${P('taproom')}`, 'Talk to Finnan', 'Ask Finnan for the loft, by the week',
      'Ask Finnan to sell you the loft outright');
    expect(j.holds(P('home'), 'party')).toBe(true);
    await go(j, '?Take your leave', ...['ud', 'ud_barrow_mouth', 'ud_barrow_passage'].map(x => `>${P(x)}`), '?Light',
      '?Look closely at the glowing rune', '?pole', `>${P('ud_barrow_chamber')}`,
      `>${P('ud_barrow_back_stone')}`, 'Attack', 'Take', `>${P('room')}`);
    expect(j.holds('dead', P('ud_barrow_back_stone_dwellers'))).toBe(true);
    expect(j.holds('travelsWith', 'oubliette__wenna', 'party')).toBe(true);
    expect(told()).toMatch(/'We put down the vicious beetles and came up with a broken dagger,' Wenna Hale says/);
    expect([n('returns'), n('foes_home'), n('finds_home')]).toEqual([1, 1, 1]);
    expect(j.holds(P('home_remembers'), P('ud_barrow_back_stone_find0'))).toBe(true);
    expect(told()).toContain('past the deepest level you have walked');
    await j.perform(`put_in(${P('ud_barrow_back_stone_find0')},${P('room_shelf')})`);
    // Told once, by the act that sets it there (OR-7861).
    expect(told()).toMatch(/sets a broken dagger on the shelf over the bed\./);
    expect(told()).not.toMatch(/in the shelf|You set a broken dagger/);
  }, 120000);
  it('is drawn among the openings for a new life in the reference game, never for a kept or named world', () => {
    expect(StockOpenings.drawable).toContain('oubliette');
    expect(StockOpenings.drawable).not.toContain(undefined);
    expect(StockOpenings.chosen('iscoed')).toBe('adit');
    expect(StockOpenings.chosen('a1')).toBeUndefined();
    // Every reference life on the pool is drawn into it: none begins unconstrained, on the debt or another errand.
    const pool = Array.from({ length: 40 }, (_, i) => `fresh${i}`).filter(s => FreshSeeds.referenced(s));
    expect(pool.length).toBeGreaterThan(10);
    expect(pool.map(s => StockOpenings.chosen(s)).every(o => o === 'oubliette')).toBe(true);
  });
});

// The mill caused (OR-8022; doc/design/proposal-2026-12-08-openings.md §2): the oubliette's premise as facts the world
// holds, noon read from the world's clock, and three ways out, each kept by the world. Morrow beaten is the drama's
// own (the-contested-opening.pin.test.ts); here, the silver dug up and given him, and the wheel-slot slipped through at
// its cost: Aled hanged at noon, the mill Morrow's, Wenna's grudge. Whole drawn lives (about thirty
// seconds).
const life = async (world: string, origin: string): Promise<Journey> =>
  (await PlayTool.start(PlayTool.parse(['--world', world, '--as', 'human/warrior/Aud', '--opening', 'oubliette',
    '--origin', origin]))).journey;
const yard = (j: Journey) => `region__${/s\d+/.exec(j.campaign.module.entities.find(e =>
  /_oubliette_yard$/.test(e.id))!.id)![0]}_oubliette_yard`;
const holds = (j: Journey) => j.holds('holds', 'oubliette__captain', yard(j));
// The ford road out of the yard (the module's own exit, gated by Morrow's holding it), as an act the company can take.
const road = (j: Journey) => j.choices().some(c => /^go\(/.test(c.command)
  && c.command.includes('oubliette__ford_road_down_into'));
const watch = (j: Journey) => j.campaign.world.number(ModuleWriter.call('watch', 'clock'));

describe('the contested opening, the oubliette under the mill', () => {
  // The premise before any press: Morrow's threat through the grate in the dark, why the life is down there (its
  // origin's, a fact it knows), the mill Morrow's, noon the hour Aled hangs, and the band the prose counts.
  it('holds its premise as facts, the threat said in the dark before any press', async () => {
    const j = await begin('s0'), w = j.campaign.world;
    // Said in the script as lines heard through the grate (OR-8097): known by what is said, not by the observes' ids.
    const heard = j.screen().observed.map(o => o.text).join(' ');
    expect(heard).toMatch(/Forty years of ford-pennies/);
    expect(heard).toMatch(/Noon, miller, from your own wheel/);
    expect(heard).toMatch(/That one broke my nose/);
    expect(j.holds('knows', 'party', 'oubliette__why_default')).toBe(true);
    expect(holds(j)).toBe(true);
    expect(w.number(ModuleWriter.call('oubliette__hangsAt', 'oubliette__miller'))).toBe(12);
    // A life begins at eight: noon is four hours off on the world's clock.
    expect(watch(j)).toBe(0);
  }, 60000);
  // Noon on the world's clock: with the company still in the mill, Aled is dragged to the wheel at noon, not before,
  // and hangs within the hour while Morrow holds the yard.
  it('reads noon from the clock: Aled at the wheel at noon, hanged within the hour', async () => {
    const j = await begin('s0');
    await go(j, ...dark, 'Feel through the straw', 'To the wheel-race cellar', 'Gather up what lies here', 'Wait a while',
      'Attack', 'Wait an hour', 'Wait an hour');
    expect(watch(j)).toBeLessThan(24);
    expect(j.holds('oubliette__noosed', 'oubliette__miller')).toBe(false);
    // The grate's pulls took their time: on to noon by the hour.
    while (watch(j) < 24) { await go(j, 'Wait an hour'); }
    expect(j.holds('oubliette__noosed', 'oubliette__miller')).toBe(true);
    expect(j.holds('at', 'oubliette__miller', yard(j))).toBe(true);
    expect(j.latest).toContain('drag Aled Hale up to his wheel');
    await go(j, 'Wait an hour');
    expect(j.holds('dead', 'oubliette__miller')).toBe(true);
    expect(holds(j)).toBe(true);
  }, 60000);
  // The walk-out (the owner's play, 8 December: "we can walk out?"): earned (the owner, 9 December, OR-8092: the
  // grate forced, the slip a roll of stealth past Morrow; the census of its acts, below), at its cost. The ford road is
  // refused while Morrow holds the yard; the wheel-slot is the way past him while the band sleeps. Gone at noon, Aled
  // hangs, the mill stays Morrow's, and Wenna, out with the company, leaves it over him, a grudge the world keeps.
  it('lets the company slip out by the wheel-slot, at its cost: Aled hanged at noon, the mill held, the grudge',
    async () => {
    const j = await begin('pufopude');
    await go(j, ...dark, 'Feel through the straw', "Throw the straw rope at Wenna's feet", 'To the wheel-race cellar',
      'Attack', 'Gather up what lies here', 'Slip out through the wheel-slot to the ford');
    expect(j.holds('oubliette__slipped', 'party')).toBe(true);
    expect(j.holds('travelsWith', 'oubliette__wenna', 'party')).toBe(true);
    // Released: the drama is no longer the aim, and the origin's errand is the company's again.
    expect((j.screen().aims ?? []).some(a => a.id.startsWith('oubliette__'))).toBe(false);
    expect(j.holds('dead', 'oubliette__miller')).toBe(false);
    while (watch(j) < 24) { await go(j, 'Wait an hour'); }
    expect(j.holds('dead', 'oubliette__miller')).toBe(true);
    expect(holds(j)).toBe(true);
    expect(j.holds('oubliette__grudge', 'oubliette__wenna', 'party')).toBe(true);
    expect(j.holds('travelsWith', 'oubliette__wenna', 'party')).toBe(false);
    expect(j.holds('knows', 'party', 'oubliette__hanged')).toBe(true);
  }, 60000);
  // The toll-silver used (OR-7759): the charter known from Wenna, the wheel-pit floor dug in the cellar, the sack given
  // Morrow in the yard. He rides; Aled lives; no chest is shared; the ford road opens.
  it('gives Morrow the toll-silver dug from the wheel-pit floor, and he rides', async () => {
    const j = await begin('s0');
    await go(j, ...dark, 'Talk to Wenna Hale', 'Ask Wenna about the toll-silver', 'Feel through the straw',
      "Throw the straw rope at Wenna's feet", 'To the wheel-race cellar', 'Attack', 'Gather up what lies here');
    expect(j.holds('knows', 'party', 'oubliette__charter')).toBe(true);
    await go(j, 'Lift the wheel-pit flags and dig', 'Cut the bell-rope', 'Up to the mill yard');
    // Held, the yard's road is refused.
    expect(road(j)).toBe(false);
    const gold = j.campaign.world.number(ModuleWriter.call('quantity', 'party', 'gold'));
    await go(j, 'Give Morrow the toll-silver');
    expect([j.holds('oubliette__paid', 'party'), holds(j), j.holds('oubliette__beaten', 'party')])
      .toEqual([true, false, false]);
    expect(j.holds('dead', 'oubliette__miller')).toBe(false);
    expect(j.campaign.world.number(ModuleWriter.call('quantity', 'party', 'gold'))).toBe(gold);
    expect((j.screen().aims ?? []).some(a => a.id.startsWith('oubliette__'))).toBe(false);
    expect(road(j)).toBe(true);
  }, 60000);
  // Why the life came is its origin's, a fact the opening reads: a deed by it wins Wenna, said in the dark first.
  it("reads the life's own reason: the order's scribe wins Wenna by the brothers' sign", async () => {
    const j = await life('s0', 'order');
    expect(j.holds('knows', 'party', 'oubliette__why_order')).toBe(true);
    expect(j.holds('knows', 'party', 'oubliette__why_default')).toBe(false);
    expect(j.screen().observed.some(o => o.text.includes('the clerk'))).toBe(true);
    await go(j, ...dark, "Make the brothers' sign for Wenna");
    expect(j.holds('travelsWith', 'oubliette__wenna', 'party')).toBe(true);
  }, 60000);
});

// Leaving the oubliette is earned, never walked (the owner, 9 December, OR-8092: "it still seems like you can just
// walk out of the oubliette without breaking door or any skill check"). A census of the opening's acts, headless:
// from the lit pit, the rope found and Wenna won, every act offered that earns nothing (no check rolled, no fight, the
// toll-silver not given, nothing handed over) is taken, and every one it then offers, until none is new, the day run
// on past noon; the company never comes out of the pit. Then the same from the cellar, the grate forced and the gear
// back: it never comes down to the road below the mill. The world's gates are each a fact asserted (grateForced,
// slipped, Morrow beaten, paid or the company thrown out): taking every free act in turn holds every fact they could.
// And each way out says what it costs before it is taken.
const whereAt = (j: Journey) => j.campaign.world.one('at', 'party') ?? '';
const earns = new RegExp('^(attack|transfer_item|put_item|hold_here|light_item|oubliette__'
  + '(wrench_out_the_rusted_bar_of_the_grate|slip_out_through_the_wheel_slot_to_the_ford|give_morrow_the_toll_silver))'
  + '\\b');
// Taken in turn until none is new, but for the waits past the first of each; whether a check was rolled, a fight
// fought or the company moved, after each.
const census = async (j: Journey, stays: RegExp): Promise<string[]> => {
  const taken = new Set<string>(), out: string[] = [];
  for (let round = 0; round < 6; round++) {
    const fresh = j.choices().filter(c => !earns.test(c.command) && !taken.has(c.command) && !c.full.startsWith('Pack'));
    if (!fresh.length) { break; }
    for (const c of [...new Map(fresh.map(x => [x.command, x])).values()]) {
      taken.add(c.command);
      if (!j.choices().some(x => x.command === c.command)) { continue; }
      await j.perform(c.command, c.label);
      const told = j.latest, fought = !!j.taken.at(-1)?.event.combat.length;
      expect({ c: c.label, rolled: / check \(d20 /.test(told), fought })
        .toEqual({ c: c.label, rolled: false, fought: false });
      if (!stays.test(whereAt(j))) { out.push(`${c.label} → ${whereAt(j)}`); }
    }
  }
  return out;
};
const wayOut = (j: Journey, label: string): ({ about?: string }) | undefined => ChoiceList.explore(j.screen())
  .flatMap(x => x.choices).find(c => c.label.startsWith(label)) as never;

describe('the contested opening, the oubliette under the mill', () => {
  it('is never left, nor the road below the mill come to, by acts that earn nothing (OR-8092)', async () => {
    const j = await begin('s0');
    await j.play('Strike a match', 'Strike a match, two left', 'Strike a match, one left', 'Feel through the straw',
      "Throw the straw rope at Wenna's feet");
    expect(j.offers('To the wheel-race cellar')).toBe(false);
    // The grate's way says its cost before it is taken: a failed pull heard, and the time toward noon.
    expect(wayOut(j, 'Wrench out the rusted bar')?.about).toMatch(/fails rings over the yard.*noon/);
    expect(await census(j, /oubliette_pit$/)).toEqual([]);
  }, 300000);
  it('is never left for the road below the mill from the cellar by acts that earn nothing, the slip a stealth roll whose cost is said (OR-8092)', async () => {
    const j = await begin('s0');
    await j.play('Strike a match', 'Strike a match, two left', 'Strike a match, one left', 'Feel through the straw',
      "Throw the straw rope at Wenna's feet");
    for (let n = 0; n < 12 && !j.holds('oubliette__grateForced', 'party'); n++) { await j.play('Wrench out the rusted bar'); }
    await j.play('To the wheel-race cellar');
    for (let n = 0; n < 12 && j.offers('Attack'); n++) { await j.play('Attack'); }
    await j.play('Gather up what lies here');
    expect(j.holds('oubliette__gearBack', 'party')).toBe(true);
    const slip = wayOut(j, 'Slip out through the wheel-slot');
    expect(slip?.about).toMatch(/Seen, you are pitched into the ford.*Aled hangs at noon/);
    expect(await census(j, /oubliette_(pit|cellar|yard)$/)).toEqual([]);
  }, 300000);
  it('meets a failed pull and a failed slip: the grate holds, looser, and Morrow sees, and the company is pitched into the ford',
    async () => {
      const j = await begin('s0');
      await j.play('Strike a match', 'Strike a match, two left', 'Strike a match, one left', 'Feel through the straw',
        "Throw the straw rope at Wenna's feet");
      j.roll('fail');
      await j.play('Wrench out the rusted bar');
      expect([j.holds('oubliette__grateForced', 'party'), /oubliette_pit$/.test(whereAt(j))]).toEqual([false, true]);
      expect(j.latest).toContain('The bar groans and holds');
      // Loosened, never held at the grate: each failed pull makes the next easier.
      expect(j.campaign.world.number(ModuleWriter.call('toBeat', 'dc_grate'))).toBe(8);
      j.roll('pass');
      await j.play('Wrench out the rusted bar', 'To the wheel-race cellar', 'Attack', 'Gather up what lies here',
        'Cut the bell-rope');
      j.roll('fail');
      await j.play('Slip out through the wheel-slot');
      j.roll();
      expect([j.holds('oubliette__slipped', 'party'), j.holds('oubliette__seen', 'party')]).toEqual([false, true]);
      // Met as a lost bout is: hauled out and pitched into the ford, the opening left, Aled to hang at noon.
      expect(j.holds('oubliette__thrown', 'party')).toBe(true);
      expect(/oubliette_(pit|cellar|yard)$/.test(whereAt(j))).toBe(false);
      expect(j.latest).toContain('Rats in my wheel');
      expect((j.screen().aims ?? []).some(a => a.id.startsWith('oubliette__'))).toBe(false);
    }, 300000);
  // A bout lost in the yard leaves it: Morrow's men pitch the company into the ford, the opening left, and the
  // attack on him offered no more (OR-7771: a company at 1 HP had been offered it again, bout after bout).
  it('pitches the company into the ford after a bout lost in the yard, and offers the attack on Morrow no more',
    async () => {
      const j = await begin('s0');
      await j.play('Strike a match', 'Strike a match, two left', 'Strike a match, one left', 'Feel through the straw',
        "Throw the straw rope at Wenna's feet");
      j.roll('pass');
      await j.play('Wrench out the rusted bar', 'To the wheel-race cellar', 'Attack', 'Gather up what lies here',
        'Cut the bell-rope', 'Up to the mill yard');
      j.roll();
      expect(/oubliette_yard$/.test(whereAt(j))).toBe(true);
      expect(j.offers('Attack')).toBe(true);
      // The bout lost: the company come up at 1 HP, its first fall the bout's decision (a-bout-fall-stands).
      for (const x of j.campaign.readout.creatures.filter(x => j.campaign.readout.partyIds.includes(x.id))) {
        x.state.hp = 1;
      }
      await j.play('Attack');
      expect(j.holds('yielded', 'party', 'oubliette__captain') || j.holds('yielded', 'party', 'oubliette__riders'))
        .toBe(true);
      expect(j.holds('oubliette__thrown', 'party')).toBe(true);
      expect(/oubliette_(pit|cellar|yard)$/.test(whereAt(j))).toBe(false);
      expect(j.latest).toContain('pitch you into the ford');
      expect(j.choices().filter(c => /Morrow|captain/i.test(c.label) && /^Attack|^Fight/.test(c.label))).toEqual([]);
      expect((j.screen().aims ?? []).some(a => a.id.startsWith('oubliette__'))).toBe(false);
    }, 300000);
});
