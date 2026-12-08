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
// Three matches struck against the draught (none can beat twenty-five unsheltered), and Wenna's whisper lights it.
const dark = ['Strike a match', 'Strike the second match', 'Strike the last match'];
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
  expect(j.screen().observed.some(o => o.id === 'oubliette__dark_noon')).toBe(true);
  await j.play(into[0]!);
  expect(j.holds('knows', 'party', 'oubliette__threat')).toBe(true);
  await j.play(...into.slice(1, 3));
  expect(j.holds('benighted', 'party')).toBe(false);
  await j.play(...into.slice(3, 5));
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
    await j.play('Strike a match');
    expect([n('oubliette__matches', 'party'), j.holds('benighted', 'party')]).toEqual([2, true]);
    expect(j.latest).toContain('Light in the hole');
    await j.play('Strike the second match');
    expect(j.latest).toContain('That’s two');
    expect(press(j, 'Strike the last match'))
      .toMatchObject({ kind: 'hold', ms: Presses.long });
    await j.play('Strike the last match');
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
      await j.play(step);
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
    await j.play(...dark, 'Feel through the straw', 'To the wheel-race cellar', 'Gather up what lies here', 'Wait a while', 'Attack');
  };
  it('changes the yard by the bell-rope: cut, the captain stands alone', async () => {
    const rider = async (cut: boolean) => {
      const j = await begin('s0');
      await armed(j);
      await j.play(...cut ? ['Cut the bell-rope'] : [], 'Up to the mill yard');
      return j.holds('at', 'oubliette__riders', 'region__s1_oubliette_yard');
    };
    expect(await rider(false)).toBe(true);
    expect(await rider(true)).toBe(false);
  }, 60000);
  it("throws the company's gear in a heap in the cellar, to be taken back there in one act", async () => {
    const j = await begin('s0');
    expect(j.holds('at', 'oubliette__held_1', 'region__s1_oubliette_cellar')).toBe(true);
    expect(j.holds('at', 'oubliette__rats', 'region__s1_oubliette_cellar')).toBe(false);
    await j.play(...into.slice(0, 4), 'To the wheel-race cellar');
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
    expect(aims, `${aims.join(' ')}`).toEqual(['o_dark', 'o_rope', 'o_pit', 'o_rats', 'o_gear', 'o_bell', 'o_yard', 'o_morrow']);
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
    await j.play(...into.slice(0, 7), 'Gather up what lies here', 'Cut the bell-rope', 'Up to the mill yard');
    const gold = j.campaign.world.number(ModuleWriter.call('quantity', 'party', 'gold'));
    await j.play('Attack');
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
    await j.play(...into.slice(0, 7), 'Gather up what lies here', 'Cut Aled Hale loose from the wheel-shaft',
      'Cut the bell-rope', 'Up to the mill yard', 'Attack',
      'To the road into Oakhythe', ...['green', 'wood_edge', 'wood_ride', 'wood_stones'].map(x => `>${P(x)}`),
      '?Wait an hour', `>${P('ud')}`, `>${P('taproom')}`, 'Talk to Finnan', 'Ask Finnan for the loft, by the week',
      'Ask Finnan to sell you the loft outright');
    expect(j.holds(P('home'), 'party')).toBe(true);
    await j.play('?Take your leave', ...['ud', 'ud_barrow_mouth', 'ud_barrow_passage'].map(x => `>${P(x)}`), '?Light',
      '?Look closely at the glowing rune', '?pole', `>${P('ud_barrow_chamber')}`,
      `>${P('ud_barrow_back_stone')}`, 'Attack', 'Take', `>${P('room')}`);
    expect(j.holds('dead', P('ud_barrow_back_stone_dwellers'))).toBe(true);
    expect(j.holds('travelsWith', 'oubliette__wenna', 'party')).toBe(true);
    expect(told()).toMatch(/'We put down the vicious beetles and came up with a broken dagger,' Wenna Hale says/);
    expect([n('returns'), n('foes_home'), n('finds_home')]).toEqual([1, 1, 1]);
    expect(j.holds(P('home_remembers'), P('ud_barrow_back_stone_find0'))).toBe(true);
    expect(told()).toContain('past the deepest level you have walked');
    await j.perform(`put_in(${P('ud_barrow_back_stone_find0')},${P('room_shelf')})`);
    expect(told()).toContain('You set a broken dagger on the shelf over the bed.');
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
const road = (j: Journey) => j.choices().some(c => /^go\(/.test(c.command) && c.command.includes('oubliette__exit'));
const watch = (j: Journey) => j.campaign.world.number(ModuleWriter.call('watch', 'clock'));

describe('the contested opening, the oubliette under the mill', () => {
  // The premise before any press: Morrow's threat through the grate in the dark, why the life is down there (its
  // origin's, a fact it knows), the mill Morrow's, noon the hour Aled hangs, and the band the prose counts.
  it('holds its premise as facts, the threat said in the dark before any press', async () => {
    const j = await begin('s0'), w = j.campaign.world;
    const heard = j.screen().observed.map(o => o.id);
    expect(heard).toEqual(expect.arrayContaining(['oubliette__dark_morrow', 'oubliette__dark_noon',
      'oubliette__dark_default']));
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
    await j.play(...dark, 'Feel through the straw', 'To the wheel-race cellar', 'Gather up what lies here', 'Wait a while',
      'Attack', 'Wait an hour', 'Wait an hour', 'Wait an hour');
    expect(watch(j)).toBeLessThan(24);
    expect(j.holds('oubliette__noosed', 'oubliette__miller')).toBe(false);
    await j.play('Wait an hour');
    expect(j.holds('oubliette__noosed', 'oubliette__miller')).toBe(true);
    expect(j.holds('at', 'oubliette__miller', yard(j))).toBe(true);
    expect(j.latest).toContain('drag Aled Hale up to his wheel');
    await j.play('Wait an hour');
    expect(j.holds('dead', 'oubliette__miller')).toBe(true);
    expect(holds(j)).toBe(true);
  }, 60000);
  // The walk-out (the owner's play, 8 December: "we can walk out?"): allowed, at its cost. The ford road is refused
  // while Morrow holds the yard; the wheel-slot is the way past him while the band sleeps. Gone at noon, Aled hangs,
  // the mill stays Morrow's, and Wenna, out with the company, leaves it over him, a grudge the world keeps.
  it('lets the company slip out by the wheel-slot, at its cost: Aled hanged at noon, the mill held, the grudge',
    async () => {
    const j = await begin('pufopude');
    await j.play(...dark, 'Feel through the straw', "Throw the straw rope at Wenna's feet", 'To the wheel-race cellar',
      'Attack', 'Gather up what lies here', 'Slip out through the wheel-slot to the ford');
    expect(j.holds('oubliette__slipped', 'party')).toBe(true);
    expect(j.holds('travelsWith', 'oubliette__wenna', 'party')).toBe(true);
    // Released: the drama is no longer the aim, and the origin's errand is the company's again.
    expect((j.screen().aims ?? []).some(a => a.id.startsWith('oubliette__'))).toBe(false);
    expect(j.holds('dead', 'oubliette__miller')).toBe(false);
    while (watch(j) < 24) { await j.play('Wait an hour'); }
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
    await j.play(...dark, 'Talk to Wenna Hale', 'Ask Wenna about the toll-silver', 'Feel through the straw',
      "Throw the straw rope at Wenna's feet", 'To the wheel-race cellar', 'Attack', 'Gather up what lies here');
    expect(j.holds('knows', 'party', 'oubliette__charter')).toBe(true);
    await j.play('Lift the wheel-pit flags and dig', 'Cut the bell-rope', 'Up to the mill yard');
    // Held, the yard's road is refused.
    expect(road(j)).toBe(false);
    const gold = j.campaign.world.number(ModuleWriter.call('quantity', 'party', 'gold'));
    await j.play('Give Morrow the toll-silver');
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
    expect(j.screen().observed.find(o => o.id === 'oubliette__dark_order')?.text).toContain('the clerk');
    await j.play(...dark, "Make the brothers' sign for Wenna");
    expect(j.holds('travelsWith', 'oubliette__wenna', 'party')).toBe(true);
  }, 60000);
});
