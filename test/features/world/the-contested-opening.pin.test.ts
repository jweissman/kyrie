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
import type { CreatureStore } from '../../../src/creature-store';
import { ModuleWriter } from 'kyr-lang';
import { Walked } from '../../support/walked';
import { Runner } from '../../../src/cli/runner';
import { ChoiceList } from '../../../src/presentation/choice-list';
import { MenuTree } from '../../../src/frame/menu-tree';

// A walker's act through the page's host, a fight it opens fought by the company's tactics (Walked.fought); a fight
// ended, the place drawn again once its page is let go.
// seen: the fight's last frame, before it is let go.
const fought = async (host: EngineHost, command: string, seen?: (raw: Frame) => void): Promise<Frame> => {
  const f = await Walked.fought(host, command);
  seen?.(f);
  return GoldFollower.rows(f).length ? f : await host.handle({ kind: 'unbind' }) as Frame;
};

// The contested opening (the owner, 6 December: doc/design/direction-2026-12-06-contested.md), as rebuilt for the
// situation it is (the owner, 12 December: doc/design/oubliette-situation-2026-12-12.md): the toll-pit under the mill
// at the ford, begun on reference seeds. Its properties, never a transcript: the life wakes in the pitch dark to
// Wenna's whisper from the wet pen, the threat said there before any press, and the first act offered makes a light;
// Wenna's plan is the way out of the pit (Kell taken off the ladder, or the grate climbed to when he gets away); she
// is won by rescue from below (OR-8733: the race rats fought, the first fight, and Aled's iron bar under the
// race-grating); and an untied knot (the alarm-bell rope) puts the band in the yard beside the captain, where a cut
// one leaves him alone. Whole drawn lives, about thirty seconds: CI's suite and the night's. The knot's three
// resolutions of Morrow are test/opening-players' (the oubliette's knot).
const begin = async (world: string): Promise<Journey> =>
  (await PlayTool.start(PlayTool.parse(['--world', world, '--as', 'human/warrior/Aud', '--opening', 'oubliette']))).journey;
const morrow = (c: Campaign) => DangerSense.there(c, 'oubliette__captain')!;
const press = (k: Journey, label: string) => ChoiceList.explore(k.screen()).flatMap(x => x.choices)
  .find(c => c.label.startsWith(label))?.press;
const pit = (j: Journey) => j.holds('at', 'party', 'region__s1_oubliette_pit');
const has = (j: Journey, flag: string) => j.holds(`oubliette__${flag}`, 'party');
// A check's outcome forced for the steps that need it (Journey.roll), the die let fall again after.
const rolled = async (j: Journey, outcome: 'pass' | 'fail', ...steps: string[]): Promise<void> => {
  j.roll(outcome);
  try { await j.play(...steps); } finally { j.roll(); }
};
// Three matches struck against the draught (none can beat twenty-five unsheltered), and Wenna's flint lights it.
const dark = ['Strike a match, three left', 'Strike a match, two left', 'Strike a match, one left'];
// Lit, and Wenna asked how to get out: her plan is hers to tell when she is asked, the pit lit (OR-8721).
const lit = [...dark, 'Ask Wenna how to get out'];
// Lit (Wenna tells her plan through the bars), the fire banked and Kell taken off the ladder, the grate open.
const freed = async (j: Journey): Promise<void> => {
  await j.play(...lit, 'Bank the fire under the straw');
  await rolled(j, 'pass', 'Take Kell as he steps off the ladder');
};
// Out of the pit into the cellar, the gear taken back, the rats fought (OR-8733: the first fight, Wenna still below).
const below = async (j: Journey): Promise<void> => {
  await freed(j);
  await j.play('To the wheel-race cellar', 'Gather up what lies here');
  for (let n = 0; n < 12 && j.offers('Attack'); n++) { await j.play('Attack'); }
};
// And Wenna freed from under the race-grating by Aled's iron bar.
const armed = async (j: Journey): Promise<void> => {
  await below(j);
  await j.play('Take the iron bar off the wheel-shaft', 'Lever up the race-grating');
};

// The company's hit points set, written through the store, a lease committed: a record lent lies frozen (OR-10220).
const hurt = (j: Journey, hp: number): void => {
  const ours = j.campaign.readout.creatures.filter(x => j.campaign.readout.partyIds.includes(x.id)).map(x => x.id);
  const lease = (j.campaign as unknown as { creatures: CreatureStore }).creatures.acquire(ours);
  try { lease.creatures.forEach(x => { x.state.hp = hp; }); lease.commit(lease.creatures); } finally {
    lease.release();
  }
};
// The check's row names who of the company makes it (OR-10272, Checks.maker): Wenna on s0, Aled on pufopude.
const maker = { pass: 'Wenna', fail: 'Aled' } as const;

// The fight's last frame, the page's to go on from, asks the scene's telling too (OR-9932): Morrow's yield and what
// came of it had been told nowhere after Go on.
const told = (raw: Frame): string[] => (MenuTree.question(raw, { kind: 'place' }).told ?? [])
  .flatMap(p => p.kind === 'happened' ? p.lines.map(l => l.text) : []);
// Each fights with what the script says they hold (OR-9900): Aled his flail, Wenna the handaxe she took from the wall,
// never a warrior's battleaxe drawn over it.
// ended: what the fights' last frames told, where Morrow was fought.
const arms = (c: Campaign, ended?: string[]): void => {
  if (ended) { expect(ended.join(' ')).toMatch(/Take your mill.*splash away over the ford/); }
  const held = (name: string) => c.readout.creatures.find(x => x.name === name)?.state.inventory
    ?.filter(i => i.equipped).map(i => i.definition) ?? [];
  expect([held('Aled Hale'), held('Wenna Hale')]).toEqual([expect.arrayContaining(['light_flail']),
    expect.arrayContaining(['handaxe'])]);
  expect([...held('Aled Hale'), ...held('Wenna Hale')]).not.toContain('battleaxe');
};
const opened = async (world: string): Promise<void> => {
  const j = await begin(world);
  expect(pit(j)).toBe(true);
  expect(j.holds('benighted', 'party')).toBe(true);
  expect(j.takes('wheel-race')).toBe(false);
  // A prisoner holds nothing: no torch or candle beside the authored flint, and the origin's errand neither offered
  // nor headed until the opening is left for the town.
  expect(j.choices().some(c => /^light_\w*\(|^use_item\(/.test(c.command))).toBe(false);
  expect(j.choices().some(c => c.command?.startsWith('follow:'))).toBe(false);
  // The threat is said in the dark before any press (OR-8022), by Wenna's whisper from the wet pen, heard not seen;
  // and known once the pit is lit. Why the life is down here is hers to tell when asked (OR-8721), never in the dark
  // unasked.
  const heard = j.screen().observed.map(o => o.text).join(' ');
  expect(heard).toMatch(/Morrow hangs my father at noon/);
  expect(heard).toMatch(/says Wenna, a fierce whisper/);
  expect(heard).not.toMatch(/the lord's clerk|our loft|dead man's map|your sister/);
  await j.play(...dark);
  expect(j.holds('benighted', 'party')).toBe(false);
  expect(j.holds('knows', 'party', 'oubliette__threat')).toBe(true);
  // Won by rescue from below (OR-8733): her plan told through the bars when she is asked, the rats fought, the iron
  // bar found, the race-grating levered up, and she joins in that act; no "Ask to join".
  expect(j.holds('knows', 'party', 'oubliette__plan')).toBe(false);
  await j.play('Ask Wenna how to get out');
  expect(j.holds('knows', 'party', 'oubliette__plan')).toBe(true);
  expect(j.holds('travelsWith', 'oubliette__wenna', 'party')).toBe(false);
  await j.play('Bank the fire under the straw');
  await rolled(j, 'pass', 'Take Kell as he steps off the ladder');
  await j.play('To the wheel-race cellar', 'Gather up what lies here');
  for (let n = 0; n < 12 && j.offers('Attack'); n++) { await j.play('Attack'); }
  expect(j.holds('travelsWith', 'oubliette__wenna', 'party')).toBe(false);
  await j.play('Take the iron bar off the wheel-shaft', 'Lever up the race-grating');
  expect(j.holds('travelsWith', 'oubliette__wenna', 'party')).toBe(true);
  expect(j.campaign.readout.creatures.some(x => j.campaign.readout.partyIds.includes(x.id) && x.name === 'Wenna Hale'))
    .toBe(true);
  expect(j.holds('knows', 'party', 'oubliette__plan')).toBe(true);
  expect(j.offers('Ask Wenna Hale to join the company')).toBe(false);
  expect(j.choices().some(c => c.command?.startsWith('follow:'))).toBe(false);
  expect((j.screen().aims ?? []).every(a => a.id.startsWith('oubliette__'))).toBe(true);
};

// OR-8722, 19 December: the first country's places named in Common, its names re-pinned on purpose (Oakhythe is
// Streamhold).
// Once the mill lets the company go, its drama followed unchosen, nothing had been followed, and the yard had led
// nothing and said nothing: the gold walk on the deployed page stopped there (OR-9648). The life's own errand is
// followed on, and the gold goes on with it: the aim followed and the glance's continuance.
const released = (f: Frame) => [f.screen.aims?.find(a => a.followed)?.id, !!f.leaf.glance?.continuance];
describe('the contested opening, the oubliette under the mill', () => {
  it('on s0: the threat in the dark, light first, and Wenna won by rescue', () => opened('s0'), 60000);
  it('on fresh1: the threat in the dark, light first, and Wenna won by rescue', () => opened('fresh1'), 60000);
  // The light, orchestrated (the owner, 6 December: three dry matches, a roll against twenty-five, something pushing
  // back, and a whisper if every roll is flubbed): each failure spends a match and Wenna answers it; the three spent,
  // her flint comes through the bars, never a softlock. The draught can be met: a back turned to it brings the roll
  // within reach, and hides the flame from Kell on the grate.
  it("lights the pit by three matches against the draught, and Wenna's flint when all three fail", async () => {
    const j = await begin('s0'), n = (f: string, ...a: string[]) => j.campaign.world.number(ModuleWriter.call(f, ...a));
    expect(n('oubliette__matches', 'party')).toBe(3);
    expect(n('toBeat', 'dc_draught')).toBe(25);
    await j.play('Strike a match');
    expect([n('oubliette__matches', 'party'), j.holds('benighted', 'party')]).toEqual([2, true]);
    expect(j.latest).toContain('Not in the open! Kell’s on the grate');
    await j.play('Strike a match, two left');
    expect(j.latest).toContain('That’s two');
    // Taken at a press, the last match too: a hold is asked in play only of a grave act (OR-10023, superseding
    // OR-7921's taught presses: the careful reader's second run read the held rows as doing nothing).
    expect(press(j, 'Strike a match, one left')).toBeUndefined();
    await j.play('Strike a match, one left');
    expect(j.holds('benighted', 'party')).toBe(false);
    expect(j.latest).toMatch(/Reach through the bars.*Steel rings on flint/);
    // Morrow's threat is his own speech, for every client (OR-7919): the session records it by him, never narration.
    const r = await begin('s0'), runner = new Runner(r.session);
    type Seen = { offer: { primary: { id: string; label: string }[]; rest: { id: string; label: string }[] } };
    let seen = await runner.ask('{"look":true}') as Seen;
    for (const step of dark) {
      const row = [...seen.offer.primary, ...seen.offer.rest].find(o => o.label.startsWith(step))!;
      seen = await runner.ask(JSON.stringify({ act: row.id })) as Seen;
    }
    const said = r.session.said(r.campaign.history.length - 1) ?? [];
    expect(said.some(l => l.by === 'Captain Morrow' && /Hear me, miller.s girl/.test(l.text))).toBe(true);
    expect(said.some(l => !l.by && /Hear me/.test(l.text))).toBe(false);
    const sheltered = await begin('s0');
    // Every row of the dark taken at a press, the shelter too (OR-10023, superseding OR-7921's hold and long press).
    expect(press(sheltered, 'Strike a match')).toBeUndefined();
    expect(press(sheltered, 'Turn your back')).toBeUndefined();
    await sheltered.play('Turn your back to the draught');
    expect(sheltered.campaign.world.number(ModuleWriter.call('toBeat', 'dc_draught'))).toBe(12);
  }, 60000);
  // Then, quickly (the owner, 6 December: "the next interactions should be a conversation, recruitment, combat"), in
  // the order the knot asks since 19 December (OR-8733: "Maybe the first combat just comes from wandering the dungeon
  // to find something to free Wenna"): Wenna in speech, the race rats fought below, and Wenna won by the bar found
  // there, each within a handful of acts of the first.
  it('comes to a talk, a fight and a recruitment within twelve acts, in that order', async () => {
    const j = await begin('s0'), at: Record<string, number> = {};
    const steps = [...lit, 'Bank the fire under the straw', 'Take Kell as he steps off the ladder', 'To the wheel-race cellar',
      'Gather up what lies here', 'Attack', 'Take the iron bar off the wheel-shaft', 'Lever up the race-grating'];
    for (const [i, step] of steps.entries()) {
      // The matches as the die falls (none can beat the draught unsheltered); the checks after them made.
      j.roll(i >= dark.length ? 'pass' : undefined);
      await j.play(step);
      if (/Kell wants the silver more than Morrow does/.test(j.latest) && at.talk === undefined) { at.talk = i + 1; }
      if (j.holds('travelsWith', 'oubliette__wenna', 'party') && at.recruit === undefined) { at.recruit = i + 1; }
      if (j.holds('dead', 'oubliette__rats') || j.holds('routed', 'oubliette__rats')) { at.fight ??= i + 1; }
    }
    j.roll();
    expect(at.talk).toBeLessThanOrEqual(5);
    expect(at.talk! < at.fight! && at.fight! < at.recruit!).toBe(true);
    expect(at.fight).toBeLessThanOrEqual(10);
    expect(at.recruit).toBeLessThanOrEqual(12);
  }, 60000);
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
    await freed(j);
    await j.play('To the wheel-race cellar');
    expect(j.choices().some(c => c.command?.startsWith('take_pile('))).toBe(true);
  }, 60000);
  // The drama is the aim: led by its gold alone, a fight answered by the company's tactics as the page's turns are,
  // from the flint through the ruse (or the grate climbed to), the gear, the rats, the bar, Wenna, the bell-rope, the
  // yard, to Morrow resolved, and the opening let go: the origin's errand the company's again. In the yard the gold
  // leads to the talk first (OR-8733: "You need to be able to negotiate"), Morrow standing alone with the bell-rope
  // cut; talked round where it comes off (take 'pass'), and beaten where he will not hear it.
  const led = async (world: string, take: 'pass' | 'fail') => {
    const host = new EngineHost(() => undefined);
    let f = await host.handle({ kind: 'begin', campaign: 'world', seed: world, origin: 'order', opening: 'oubliette',
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] }) as Frame;
    const aims: string[] = [], labels: string[] = [], c = () => host.played!.campaign, w = () => c().world;
    const under: [string, string][] = [], ended: string[] = [];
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
      labels.push(gold!.label); under.push([step, gold!.command!]);
      // The ambush by the outcome asked, the climb made; the rest as the die falls.
      c().forced = step === 'o_climb' ? 'pass' : step === 'o_kell' || step === 'o_parley' ? take : undefined;
      f = await fought(host, gold!.command!, raw => ended.push(...raw.combat?.outcome ? told(raw) : []));
      c().forced = undefined;
    }
    // Never gold on a strike the engine reads beyond the company while the back turned to the draught would bring it
    // within reach (OR-7924): the shelter first, then the match.
    expect(labels[0]).toMatch(/^Turn your back to the draught/);
    expect(labels.filter(l => / · beyond you/.test(l))).toEqual([]);
    const [out, yard] = take === 'pass' ? [['o_pit'], ['o_parley']] : [['o_climb', 'o_pit'], ['o_parley', 'o_morrow']];
    // Wenna asked how to get out once the pit is lit (OR-8721): her plan is hers to tell when asked.
    // Aled cut loose under the aim that says so, o_miller, the cellar's first (OR-9180: on s0 the gold had led to him
    // first under the aim to take the gear back, the help the yard's fight wants led under words that named something
    // else).
    expect(aims, `${aims.join(' ')}`).toEqual(['o_dark', 'o_out', 'o_ruse', 'o_kell', ...out, 'o_miller', 'o_gear', 'o_rats',
      'o_bar', 'o_wenna', 'o_bell', 'o_yard', ...yard]);
    expect(under.filter(([, command]) => command === 'oubliette__cut_aled_hale_loose_from_the_wheel_shaft'))
      .toEqual([['o_miller', 'oubliette__cut_aled_hale_loose_from_the_wheel_shaft']]);
    expect(under.find(([aim]) => aim === 'o_gear')?.[1]).toMatch(/^take_pile\(/);
    expect(labels).toContain(`Tell Morrow he has no right to the mill · ${maker[take]} tries it · likely · one try`);
    // The knots tied by gold alone (OR-7728): Wenna won by rescue, the bell-rope cut, Morrow talked round or beaten;
    // the captain a warrior of the fourth level in mail, a real danger (OR-9160), whose way round is the talk: the gold
    // leads to it first, whatever the yard reads; and where it leads into the fight, the forecast before the yard read
    // him beatable (OR-7763).
    const me = c().playerActor!;
    expect(w().test(ModuleWriter.call('travelsWith', 'oubliette__wenna', me))).toBe(true);
    const way = take === 'pass' ? 'oubliette__kellTaken' : 'oubliette__ruseFailed';
    expect(w().test(ModuleWriter.call(way, me))).toBe(true);
    expect(w().test(ModuleWriter.call('state', 'oubliette__bellrope', 'oubliette__cut'))).toBe(true);
    expect(w().test(ModuleWriter.call(take === 'pass' ? 'oubliette__talked' : 'oubliette__beaten', me))).toBe(true);
    expect(forecast).toBeDefined();
    if (take === 'fail') {
      expect(Marks.asks(forecast!)).toBe(false);
      expect(['slight', 'fair', 'hard']).toContain(forecast!.danger);
    }
    expect(f.screen.aims?.some(a => a.id.startsWith('oubliette__'))).toBeFalsy();
    arms(c(), take === 'fail' ? ended : undefined);
    // The origin's errand the company's again, followed on, and the gold with it (OR-9648: see released).
    expect(released(f)).toEqual([expect.stringMatching(/^origin__/), true]);
  };
  it('leads every step by gold on s0, Kell taken off the ladder, to Morrow talked round and the release',
    () => led('s0', 'pass'), 120000);
  it('leads every step by gold on pufopude, the ruse missed and the grate climbed to, the talk refused, to a warrior Morrow beaten and the release',
    () => led('pufopude', 'fail'), 120000);

  // Untied (OR-7763): a life that leaves Wenna below and the bell-rope as it is reads the yard grave (Morrow and the
  // riders the bell wakes), and the fight is asked before it is joined.
  it('reads the yard grave before it with the knots untied', async () => {
    const j = await begin('s0');
    await below(j);
    expect(j.holds('travelsWith', 'oubliette__wenna', 'party')).toBe(false);
    const forecast = morrow(j.campaign);
    expect(['grave', 'deadly']).toContain(forecast.danger);
    expect(Marks.asks(forecast)).toBe(true);
  }, 60000);
  // What the yard tells of the allies is what the life did (OR-7770): on s0, Wenna won and the bell-rope cut, Aled
  // left bound, the yard is won, and no line has Aled open his chest or speak of Wenna, nor is its coin paid. Won by
  // the trick: Morrow, a fourth-level sell-sword in mail (OR-9160), beats a warrior and Wenna without Aled beside them.
  it('tells the yard won without Aled where the life left him bound', async () => {
    const j = await begin('s0');
    await armed(j);
    await j.play('Cut the bell-rope', 'Up to the mill yard');
    const gold = j.campaign.world.number(ModuleWriter.call('quantity', 'party', 'gold'));
    j.roll('pass');
    try { await j.play('Tell Morrow the silver lies in the toll-pit'); } finally { j.roll(); }
    expect([has(j, 'penned'), has(j, 'freed')]).toEqual([true, false]);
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
    await armed(j);
    await j.play('Cut Aled Hale loose from the wheel-shaft', 'Cut the bell-rope', 'Up to the mill yard', 'Attack',
      'To the road into Streamhold', ...['green', 'wood_edge', 'wood_ride', 'wood_stones'].map(x => `>${P(x)}`),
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
    // Told once, by the act that sets it there (OR-7861).
    expect(told()).toMatch(/sets a broken dagger on the shelf over the bed\./);
    expect(told()).not.toMatch(/in the shelf|You set a broken dagger/);
  }, 120000);
});

// A lost yard (OR-8531, OR-8532, the owner, 13 December): a thief who frees Aled and cuts the bell-rope, two of the
// three down before Morrow, and the company yields; never one fall. Back in the pit, Aled roped in the
// cellar again; noon heard from below and Aled hanged; a rider lets the company out on the road (Kell, bound on the
// way out, never: OR-8902), and Wenna stays to cut her father down. Never the town walked into at once, and never
// Aled said hanged while he stands in the company.
describe('the contested opening, the oubliette under the mill', () => {
  it('drops a company that loses the yard back in the pit, to hear the noon hanging and be let out', async () => {
    const j = (await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/thief/Cecily',
      '--opening', 'oubliette']))).journey;
    await armed(j);
    await j.play('Cut Aled Hale loose from the wheel-shaft', 'Cut the bell-rope', 'Up to the mill yard');
    expect(j.latest).not.toMatch(/hangs from the rim/);
    await j.play('Attack');
    // Two of the three down, the thief come up from the rats' bout with a little life among them (OR-8733).
    expect(j.latest).toMatch(/falls\.[\s\S]*falls\.[\s\S]*You are beaten, and yield/);
    expect([pit(j), has(j, 'caged'), j.holds('travelsWith', 'oubliette__miller', 'party')]).toEqual([true, true, false]);
    // Kell, taken and bound with his own belt on the way out, lets no one out: one of Morrow's riders does (OR-8902).
    const out = 'Climb out past Morrow\'s rider';
    // Sat in the straw, the company waits until something comes of it, told as what broke the wait off: noon, and
    // Aled dragged up to the wheel; again, the hanging and the grate opened. Never an hour gone by untold, nothing
    // changed (careful-reader-v3-5, P102, OR-10200), and never noon told again as new (OR-10201).
    await j.play('Sit in the straw and wait');
    expect(j.latest).toMatch(/Noon![\s\S]*drag Aled Hale up to his wheel/);
    expect(j.check('hour(clock) >= 12')).toBe(true);
    await j.play('Sit in the straw and wait');
    expect(j.latest).toMatch(/creaks once under a weight[\s\S]*The bolt scrapes back/);
    expect(j.latest).not.toMatch(/Noon!/);
    // Kell, bound, comes down for no one: the rider who walks the company out does (OR-10203).
    expect(j.latest).toMatch(/one of Morrow.s riders comes down the ladder/);
    expect(j.latest).not.toMatch(/Kell climbs down/);
    expect(j.session.receipts.some(r => r.inert)).toBe(false);
    for (let n = 0; n < 8 && !j.offers(out); n++) { await j.play('Sit in the straw and wait'); }
    expect(j.campaign.world.test(ModuleWriter.call('dead', 'oubliette__miller'))).toBe(true);
    expect(j.offers('Climb out past Kell')).toBe(false);
    await j.play(out);
    expect(j.latest).toMatch(/rubbing his wrists/);
    expect(j.holds('at', 'party', 'region__s1_oubliette_pit')).toBe(false);
    expect(j.latest).toMatch(/cut him down/);
    expect(j.campaign.readout.partyIds.length).toBe(1);
  }, 120000);
});

describe('the contested opening, the oubliette under the mill', () => {
  it('is drawn among the openings for a new life in the reference game, never for a kept or named world', () => {
    expect(StockOpenings.drawable).toContain('oubliette');
    expect(StockOpenings.drawable).not.toContain(undefined);
    expect(StockOpenings.chosen('iscoed')).toBe('adit');
    expect(StockOpenings.chosen('a1')).toBeUndefined();
    // Every reference life on the pool is drawn into the oubliette (the owner, 19 December: "Let's keep to one until
    // we're sure we understand what beats are needed"): none begins unconstrained, on the debt or another errand.
    const pool = Array.from({ length: 40 }, (_, i) => `fresh${i}`).filter(s => FreshSeeds.referenced(s));
    expect(pool.length).toBeGreaterThan(10);
    const drawn = pool.map(s => StockOpenings.chosen(s));
    expect(drawn.every(o => !!o && StockOpenings.drawable.includes(o))).toBe(true);
    expect(new Set(drawn)).toEqual(new Set(['oubliette']));
  });
});

// The mill caused (OR-8022; doc/design/proposal-2026-12-08-openings.md §2): the oubliette's premise as facts the world
// holds, noon read from the world's clock, and three ways out, each kept by the world. Morrow beaten is the drama's
// own (above); here, the silver dug up and given him, and the wheel-slot slipped through at its cost: Aled hanged at
// noon, the mill Morrow's, Wenna's grudge. Whole drawn lives (about thirty seconds).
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
  // The premise before any press: the threat said in the dark by Wenna's whisper, why the life is down there (its
  // origin's, a fact it knows), the mill Morrow's, noon the hour Aled hangs.
  it('holds its premise as facts, the threat said in the dark before any press', async () => {
    const j = await begin('s0');
    // Said in the script as lines heard in the dark (OR-8097): known by what is said, not by the observes' ids.
    const heard = j.screen().observed.map(o => o.text).join(' ');
    expect(heard).toMatch(/Wake up! Kell threw you down himself/);
    expect(heard).toMatch(/Morrow hangs my father at noon/);
    expect(j.holds('knows', 'party', 'oubliette__why_default')).toBe(true);
    // Why the life is down here, known to it, is said by Wenna when she is asked (OR-8721).
    expect(heard).not.toMatch(/You paid a penny to sleep in our loft/);
    await j.play('Ask Wenna how you came to be down here');
    expect(j.latest).toMatch(/You paid a penny to sleep in our loft/);
    expect(holds(j)).toBe(true);
    // A life begins at eight: noon (twelve o'clock, the glossary's words) is four hours off on the world's clock.
    expect(watch(j)).toBe(0);
  }, 60000);
  // Noon on the world's clock: with the company still in the mill, Aled is dragged to the wheel at noon, not before,
  // and hangs within the hour while Morrow holds the yard.
  it('reads noon from the clock: Aled at the wheel at noon, hanged within the hour', async () => {
    const j = await begin('s0');
    await armed(j);
    await j.play('Wait an hour');
    expect(watch(j)).toBeLessThan(24);
    expect(j.holds('oubliette__noosed', 'oubliette__miller')).toBe(false);
    while (watch(j) < 24) { await j.play('Wait an hour'); }
    expect(j.holds('oubliette__noosed', 'oubliette__miller')).toBe(true);
    expect(j.holds('at', 'oubliette__miller', yard(j))).toBe(true);
    expect(j.latest).toContain('drag Aled Hale up to his wheel');
    await j.play('Wait an hour');
    expect(j.holds('dead', 'oubliette__miller')).toBe(true);
    expect(holds(j)).toBe(true);
  }, 60000);
  // The walk-out (the owner's play, 8 December: "we can walk out?"): earned (OR-8092: the slip a roll of stealth past
  // Morrow; the census of its acts, below), at its cost. Gone at noon, Aled hangs, the mill stays Morrow's, and Wenna,
  // out with the company, leaves it over him, a grudge the world keeps.
  it('lets the company slip out by the wheel-slot, at its cost: Aled hanged at noon, the mill held, the grudge',
    async () => {
      const j = await begin('pufopude');
      await armed(j);
      await rolled(j, 'pass', 'Slip out through the wheel-slot to the ford');
      expect(has(j, 'slipped')).toBe(true);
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
    await j.play(...lit, 'Talk to Wenna Hale', 'Ask Wenna about the toll-silver');
    expect(j.holds('knows', 'party', 'oubliette__charter')).toBe(true);
    await j.play('?Take your leave', 'Bank the fire under the straw');
    await rolled(j, 'pass', 'Take Kell as he steps off the ladder');
    await j.play('To the wheel-race cellar', 'Gather up what lies here');
    for (let n = 0; n < 12 && j.offers('Attack'); n++) { await j.play('Attack'); }
    await j.play('Lift the wheel-pit flags and dig', 'Cut the bell-rope', 'Up to the mill yard');
    // Held, the yard's road is refused.
    expect(road(j)).toBe(false);
    const gold = j.campaign.world.number(ModuleWriter.call('quantity', 'party', 'gold'));
    await j.play('Give Morrow the toll-silver');
    expect([has(j, 'paid'), holds(j), has(j, 'beaten')]).toEqual([true, false, false]);
    expect(j.holds('dead', 'oubliette__miller')).toBe(false);
    expect(j.campaign.world.number(ModuleWriter.call('quantity', 'party', 'gold'))).toBe(gold);
    expect((j.screen().aims ?? []).some(a => a.id.startsWith('oubliette__'))).toBe(false);
    expect(road(j)).toBe(true);
  }, 60000);
  // A light of the company's own lights the pit as the straw does (the owner: "you could use the spell Light but the
  // narration and actions never seemed to really get this"): a mage's Light cast in the dark, no match struck, the
  // pit's lit page and Wenna's plan offered, her word on it, and the light as plain from the grate as a match's.
  it('sees the pit by a mage\'s Light, no match struck, and Wenna says so', async () => {
    const j = (await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/mage/Ilse', '--opening',
      'oubliette']))).journey;
    expect(j.holds('benighted', 'party')).toBe(true);
    const light = j.choices().find(c => /^field_spell\([^,]+,conjure_light,/.test(c.command))!;
    await j.perform(light.command, light.label);
    expect(j.holds('benighted', 'party')).toBe(false);
    expect(j.campaign.world.number(ModuleWriter.call('oubliette__matches', 'party'))).toBe(3);
    expect(j.latest).toContain('Witchlight? Shade it. Kell’s on the grate.');
    expect(j.latest).toContain('A witch, then. Good.');
    expect(j.offers('Strike a match')).toBe(false);
    expect(j.offers('Ask Wenna how to get out')).toBe(true);
    expect(has(j, 'kellStirred')).toBe(true);
  }, 60000);
  // Why the life came is its origin's, a fact the opening reads and says in the dark, in Wenna's whisper.
  it("says the life's own reason when Wenna is asked: the order's scribe came with the brothers' sealed letter", async () => {
    const j = await life('s0', 'order');
    expect(j.holds('knows', 'party', 'oubliette__why_order')).toBe(true);
    expect(j.holds('knows', 'party', 'oubliette__why_default')).toBe(false);
    await j.play('Ask Wenna how you came to be down here');
    expect(j.latest).toMatch(/You came over the ford at dusk with a sealed letter/);
    expect(j.latest).not.toMatch(/You paid a penny to sleep in our loft/);
  }, 60000);
});

// Leaving the oubliette is earned, never walked (the owner, 9 December, OR-8092: "it still seems like you can just
// walk out of the oubliette without breaking door or any skill check"). A census of the opening's acts, headless:
// from the lit pit, every act offered that earns nothing (no check rolled, no fight, the toll-silver not given, nothing
// handed over) is taken, and every one it then offers, until none is new, the day run on past noon; the company never
// comes out of the pit. Then the same from the cellar, the grate forced and the gear back: it never comes down to the
// road below the mill. The world's gates are each a fact asserted (Kell taken, the grate climbed to, slipped, Morrow
// beaten, paid, talked round or penned, or the company thrown out). And each way out says what it costs before it is
// taken.
const whereAt = (j: Journey) => j.campaign.world.one('at', 'party') ?? '';
const earns = new RegExp('^(attack|transfer_item|put_item|hold_here|light_item|oubliette__'
  + '(take_kell_as_he_steps_off_the_ladder|climb_to_the_grate_and_wrench_at_its_rusted_bar'
  + '|slip_out_through_the_wheel_slot_to_the_ford|give_morrow_the_toll_silver|tell_morrow_he_has_no_right_to_the_mill'
  + '|tell_morrow_the_silver_lies_in_the_toll_pit))\\b');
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
      // A fight's record, not a thing gained (the straw rope taken, OR-9933, is a gain in the same record).
      const told = j.latest, fought = !!j.taken.at(-1)?.event.combat.some(e => e.type !== 'gain');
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
    await j.play(...dark);
    expect(j.offers('To the wheel-race cellar')).toBe(false);
    expect(await census(j, /oubliette_pit$/)).toEqual([]);

  }, 300000);
  it('is never left for the road below the mill from the cellar by acts that earn nothing, the slip a stealth roll whose cost is said (OR-8092)', async () => {
    const j = await begin('s0');
    await armed(j);
    expect(has(j, 'gearInHeap')).toBe(false);
    const slip = wayOut(j, 'Slip out through the wheel-slot');
    expect(slip?.about).toMatch(/Seen, you are pitched into the ford.*Aled is left to Morrow.s noose/);
    expect(await census(j, /oubliette_(pit|cellar|yard)$/)).toEqual([]);
  }, 300000);
  // Wenna's plan, taken: the fire banked, her call up to Kell, and Kell down under you off the ladder; the grate open
  // above, the ladder with it, the way to the cellar the ford-keepers' own.
  it('takes Kell off the ladder by Wenna’s plan, and the grate stands open', async () => {
    const j = await begin('s0');
    await freed(j);
    expect([has(j, 'banked'), has(j, 'kellTaken'), has(j, 'grateForced'), has(j, 'ruseFailed')])
      .toEqual([true, true, true, false]);
    expect(j.latest).toContain('Kell goes down under you');
    expect(j.offers('To the wheel-race cellar')).toBe(true);
    expect(j.offers('Climb to the grate')).toBe(false);
  }, 60000);
  // The ruse missed: Kell is back up the ladder with the key, the grate bolted, Morrow told, and the grate left
  // unwatched; the second way, climbed to and its rusted bar wrenched out (brawn, each failure loosening it), and up
  // into the cellar.
  it('misses Kell, and climbs to the grate and wrenches it open into the cellar', async () => {
    const j = await begin('s0');
    await j.play(...lit, 'Bank the fire under the straw');
    await rolled(j, 'fail', 'Take Kell as he steps off the ladder');
    expect([has(j, 'ruseFailed'), has(j, 'grateForced')]).toEqual([true, false]);
    expect(j.latest).toContain('They’re loose in the hole');
    expect(j.offers('To the wheel-race cellar')).toBe(false);
    await rolled(j, 'pass', 'Climb to the grate');
    expect(has(j, 'grateForced')).toBe(true);
    await j.play('To the wheel-race cellar');

    expect(j.holds('at', 'party', 'region__s1_oubliette_cellar')).toBe(true);
  }, 60000);
  it('meets a failed slip: Morrow sees, and the company is pitched into the ford', async () => {
    const j = await begin('s0');
    await armed(j);
    await j.play('Cut the bell-rope');
    await rolled(j, 'fail', 'Slip out through the wheel-slot');
    expect([has(j, 'slipped'), has(j, 'seen')]).toEqual([false, true]);
    // Met as a lost bout is: hauled out and pitched into the ford, the opening left, Aled to hang at noon.
    expect(has(j, 'thrown')).toBe(true);
    expect(/oubliette_(pit|cellar|yard)$/.test(whereAt(j))).toBe(false);
    expect(j.latest).toContain('Rats in my wheel');
    expect((j.screen().aims ?? []).some(a => a.id.startsWith('oubliette__'))).toBe(false);
  }, 300000);
  // A bout lost in the yard puts the company back in the pit (OR-8532, the owner, 13 December: it had been pitched into
  // the ford, the town walked into at once), and the attack on Morrow is offered no more (OR-7771: a company at 1 HP
  // had been offered it again, bout after bout).
  it('drops the company back in the pit after a bout lost in the yard, and offers the attack on Morrow no more',
    async () => {
      const j = await begin('s0');
      await armed(j);
      await j.play('Cut the bell-rope', 'Up to the mill yard');
      expect(/oubliette_yard$/.test(whereAt(j))).toBe(true);
      expect(j.offers('Attack')).toBe(true);
      // The bout lost: the company come up at 1 HP, lost once more than half of it is down (a-bout-fall-stands).
      hurt(j, 1);
      await j.play('Attack');
      expect(j.holds('yielded', 'party', 'oubliette__captain') || j.holds('yielded', 'party', 'oubliette__riders'))
        .toBe(true);
      expect([has(j, 'caged'), has(j, 'thrown'), pit(j)]).toEqual([true, false, true]);
      expect(j.latest).toContain('drop you through the grate');
      expect(j.choices().filter(c => /Morrow|captain/i.test(c.label) && /^Attack|^Fight/.test(c.label))).toEqual([]);
    }, 300000);
});

describe('the oubliette\'s yard, as told', () => {
  // Each line of the yard said once as the company comes up into it (OR-9182: Morrow's "Cut loose, miller?" had been
  // told twice, with the arrival's lines and again after the yard's description): Aled cut loose in his turn, the
  // bell-rope cut; and cut loose first, alone, the bell left to ring.
  it('tells each line of the yard once on arrival, Aled cut loose', async () => {
    const once = (text: string) => {
      const lines = [...text.matchAll(/‘[^’]*’|'[^']*'/g)].map(m => m[0]);
      expect(lines.some(l => /Cut loose, miller/.test(l)), text).toBe(true);
      expect(lines.filter((l, i) => lines.indexOf(l) !== i), text).toEqual([]);
    };
    const j = await begin('s0');
    await armed(j);
    await j.play('Cut Aled Hale loose', 'Cut the bell-rope', 'Up to the mill yard');
    once(j.latest.split('\n').at(-1)!);
    const k = await begin('s0');
    await freed(k);
    await k.play('To the wheel-race cellar', 'Cut Aled Hale loose', 'Up to the mill yard');
    once(k.latest.split('\n').at(-1)!);
  }, 60000);
});
