import { EventDelta } from '../../../src/record/event-delta';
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
import { beaten, escapeMill, ambush, payMorrow, spent, pit, grate, aledFree, has, rolled, dark, refused, lit, freed,
  below, armed, drained, stilled, round, roundFromBelow, millLeft, millRetaken, millByNight } from '../../support/mill-journey';
import { Walked } from '../../support/walked';
import { Wounded } from '../../support/wounded';
import { Runner } from '../../../src/cli/runner';
import { ChoiceList } from '../../../src/presentation/choice-list';
import { MenuTree } from '../../../src/frame/menu-tree';
import { Kept } from '../../support/kept';
import { Called } from '../../support/called';

// A walker's act through the page's host, a fight it opens fought by the company's tactics (Walked.fought); a fight
// ended, the place drawn again once its page is let go.
// seen: the fight's last frame, before it is let go.
const fought = async (host: EngineHost, command: string, seen?: (raw: Frame) => void): Promise<Frame> => {
  const f = await Walked.fought(host, command);
  seen?.(f);
  return GoldFollower.rows(f).length ? f : await host.handle({ kind: 'unbind' }) as Frame;
};

// The contested opening (the owner, 6 December:
// doc/design/direction-2026-12-06-contested.md (archived: docs-prune-2026-12-28)), as made good on 28 December (DR-390,
// OR-11019: Morrow a character, eight rooms tied by the water, two ways into most): the toll-pit under the mill at the
// ford, begun on reference seeds. Its properties, never a transcript: the life wakes in the pitch dark to Wenna's voice
// through the bars, the threat said there before any press, and the first act offered makes a light; the light brings
// Morrow to the grate with his offer; Wenna's plan is a way out of the pit without him; she is won by rescue from below
// (OR-8733: Aled's iron bar under her grating, or the water let off it); and the rope on the cellar steps wakes the
// band, where the way round by the ladder finds the captain alone. Whole drawn lives, about thirty seconds: CI's suite
// and the night's. Each way with Morrow is played in the mill alone (test/mill-endings) and in a drawn world by
// test/opening-players (the oubliette's knot).
const begin = (world: string): Promise<Journey> =>
  Kept.asked(['--world', world, '--as', 'human/warrior/Aud', '--opening', 'oubliette']);
const morrow = (c: Campaign) => DangerSense.there(c, 'oubliette__captain')!;
const press = (k: Journey, label: string) => ChoiceList.explore(k.screen()).flatMap(x => x.choices)
  .find(c => c.label.startsWith(label))?.press;
// The company's hit points set.
const hurt = (j: Journey, hp: number): void => Wounded.company(j.campaign, () => hp);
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
  expect(j.takes('wheel cellar')).toBe(false);
  // A prisoner holds nothing: no torch or candle beside the authored flint, and the origin's errand neither offered
  // nor headed until the opening is left for the town.
  expect(j.choices().some(c => /^light_\w*\(|^use_item\(/.test(c.command))).toBe(false);
  expect(j.choices().some(c => c.command?.startsWith('follow:'))).toBe(false);
  // The threat is said in the dark before any press (OR-8022), by Wenna through the bars, heard not seen; and known
  // once the pit is lit. Why the life is down here is its own to say, to Morrow when he asks who is there (DR-390),
  // never told it in the dark unasked.
  const heard = j.screen().observed.map(o => o.text).join(' ');
  expect(heard).toMatch(/Morrow hangs my father at noon/);
  expect(heard).toMatch(/says Wenna, through the bars/);
  expect(heard).not.toMatch(/the lord's clerk|our loft|dead man's map|your sister/);
  await j.play(...dark);
  expect(j.holds('benighted', 'party')).toBe(false);
  expect(j.holds('knows', 'party', 'oubliette__threat')).toBe(true);
  // Won by rescue from below (OR-8733): her plan told through the bars when she is asked, once Morrow has his answer
  // and has gone; Aled cut loose, his iron bar drawn, her grating levered up, and she joins in that act; no "Ask to
  // join".
  await j.play(...refused);
  expect(j.holds('knows', 'party', 'oubliette__plan')).toBe(false);
  await j.play('Ask Wenna how to get out');
  expect(j.latest).not.toMatch(/on your own|Find someone to go with you/);
  expect(j.holds('knows', 'party', 'oubliette__plan')).toBe(true);
  expect(j.holds('travelsWith', 'oubliette__wenna', 'party')).toBe(false);
  await j.play('Bank the fire');
  await rolled(j, 'pass', 'Take Kell as he steps off the ladder');
  await j.play('To the wheel cellar', 'Gather up what lies here', 'Cut Aled Hale loose');
  expect(j.holds('travelsWith', 'oubliette__wenna', 'party')).toBe(false);
  expect(j.holds('recovered', 'oubliette__bar')).toBe(false);
  await j.play('Draw the iron bar', 'To the wheel-pit', "Lever up Wenna's grating");
  expect(j.holds('recovered', 'oubliette__bar')).toBe(true);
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
// A fight met in the last act: initiative rolled for it.
const met = (j: Journey) => !!j.taken.at(-1)?.event.combat.some(e => e.type === 'initiative');
const rider = async (steps: boolean) => {
  const j = await begin('s0');
  await below(j);
  await j.play(...steps ? ['Up to the mill yard'] : round);
  return j.holds('at', 'oubliette__riders', 'region__s1_oubliette_yard');
};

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
    expect(j.latest).toContain('Not in the open! Turn your back to it');
    await j.play('Strike a match, two left');
    expect(j.latest).toContain('That’s two');
    // Taken at a press, the last match too: a hold is asked in play only of a grave act (OR-10023, superseding
    // OR-7921's taught presses: the careful reader's second run read the held rows as doing nothing).
    expect(press(j, 'Strike a match, one left')).toBeUndefined();
    await j.play('Strike a match, one left');
    expect(j.holds('benighted', 'party')).toBe(false);
    expect(j.latest).toMatch(/Reach through the bars.*Steel rings on flint/);
    // What Morrow asks, come to the grate for the light, is his own speech, for every client (OR-7919): the session
    // records it by him, never narration.
    const r = await begin('s0'), runner = new Runner(r.session);
    type Seen = { offer: { primary: { id: string; label: string }[]; rest: { id: string; label: string }[] } };
    let seen = await runner.ask('{"look":true}') as Seen;
    for (const step of dark) {
      const row = [...seen.offer.primary, ...seen.offer.rest].find(o => o.label.startsWith(step))!;
      seen = await runner.ask(JSON.stringify({ act: row.id })) as Seen;
    }
    const said = r.session.said(r.campaign.history.length - 1) ?? [];
    expect(said.some(l => l.by === 'Captain Morrow' && /A light, under my floor/.test(l.text))).toBe(true);
    expect(said.some(l => !l.by && /under my floor/.test(l.text))).toBe(false);
    const sheltered = await begin('s0');
    // Every row of the dark taken at a press, the shelter too (OR-10023, superseding OR-7921's hold and long press).
    expect(press(sheltered, 'Strike a match')).toBeUndefined();
    expect(press(sheltered, 'Turn your back')).toBeUndefined();
    await sheltered.play('Turn your back to the draught');
    expect(sheltered.offers('Turn your back to the draught')).toBe(false);
    expect(sheltered.campaign.world.number(ModuleWriter.call('toBeat', 'dc_draught'))).toBe(12);
  }, 60000);
  // Then, quickly (the owner, 6 December: "the next interactions should be a conversation, recruitment, combat"), and
  // in that order again (DR-390; from 19 to 28 December the race rats had come between): Morrow at the grate, Aled cut
  // loose with the bar still in his shaft, and the fight the company chooses, with Morrow in his yard. Each is counted
  // as one plays who takes all three matches and hears the plan; the fight is the last of it (OR-8428 stays open).
  it('comes to a talk, a recruitment and a fight within fourteen acts, in that order', async () => {
    const j = await begin('s0'), at: Record<string, number> = {};
    const steps = [...lit, 'Bank the fire', 'Take Kell as he steps off the ladder', 'To the wheel cellar',
      'Cut Aled Hale loose', ...round, 'Attack'];
    for (const [i, step] of steps.entries()) {
      // The matches as the die falls (none can beat the draught unsheltered); the checks after them made.
      j.roll(i >= dark.length ? 'pass' : undefined);
      await j.play(step);
      if (/Is it a bargain\?/.test(j.latest)) { at.talk ??= i + 1; }
      if (j.campaign.readout.partyIds.length > 1) { at.recruit ??= i + 1; }
      if (met(j)) { at.fight ??= i + 1; }
    }
    j.roll();
    expect(at.talk).toBeLessThanOrEqual(5);
    expect(at.talk! < at.recruit! && at.recruit! < at.fight!).toBe(true);
    expect(at.recruit).toBeLessThanOrEqual(10);
    expect(at.fight).toBeLessThanOrEqual(14);
  }, 60000);
  it('changes the yard by the way up to it: past the rope the band is woken, and round by the ladder he is alone',
    async () => {
      expect(await rider(true)).toBe(true);
      expect(await rider(false)).toBe(false);
    }, 60000);
  it("throws the company's gear in a heap in the cellar, to be taken back there in one act", async () => {
    const j = await begin('s0');
    expect(j.holds('at', 'oubliette__held_1', 'region__s1_oubliette_cellar')).toBe(true);
    await freed(j);
    await j.play('To the wheel cellar');
    expect(j.choices().some(c => c.command?.startsWith('take_pile('))).toBe(true);
  }, 60000);
  // The drama is the aim: led by its gold alone, a fight answered by the company's tactics as the page's turns are,
  // from the flint to Morrow's price at the grate, out on his word, Aled, the gear, the water let off past the loft,
  // the rats, Wenna, and round by the ladder to the yard, to Morrow resolved, and the opening let go: the origin's
  // errand the company's again. (The path re-pinned 28 December, DR-390: it had been the ruse, the bar and the
  // bell-rope cut.) In the yard the gold leads to the talk first (OR-8733: "You need to be able to negotiate"), Morrow
  // standing alone with his six asleep, and never into the fight. Talked round where it comes off (take 'pass'); where
  // he will not hear it, struck at there and then, and beaten.
  const led = async (world: string, take: 'pass' | 'fail') => {
    const host = new EngineHost(() => undefined);
    let f = await host.handle({ kind: 'begin', campaign: 'world', seed: world, origin: 'order', opening: 'oubliette',
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] }) as Frame;
    const aims: string[] = [], labels: string[] = [], c = () => host.played!.campaign, w = () => c().world;
    const under: [string, string][] = [], ended: string[] = [], talk = 'oubliette__turn_him';
    const act = async (command: string, roll?: 'pass' | 'fail') => {
      c().forced = roll;
      f = await fought(host, command, raw => ended.push(...raw.combat?.outcome ? told(raw) : []));
      c().forced = undefined;
    };
    let forecast: ReturnType<typeof morrow> | undefined;
    for (let acts = 0; acts < 30 && !(take === 'fail' && under.at(-1)?.[1] === talk); acts++) {
      const aim = f.screen.aims?.find(a => a.followed)?.id;
      if (!aim?.startsWith('oubliette__')) { break; }
      const step = aim.replace('oubliette__', '');
      if (aims.at(-1) !== step) { aims.push(step); }
      const gilt = GoldFollower.rows(f).filter(x => x.tone === 'gold');
      const gold = gilt.find(x => x.row.command)?.row ?? gilt.flatMap(x => x.row.children ?? []).find(c => c.command);
      expect(gold?.command, `nothing gold at ${f.screen.place.name} under ${aim}`).toBeDefined();
      labels.push(gold!.label); under.push([step, gold!.command!]);
      if (gold!.command === talk) { forecast = morrow(c()); }
      await act(gold!.command!, gold!.command === talk ? take : undefined);
    }
    // Never gold on a strike the engine reads beyond the company while the back turned to the draught would bring it
    // within reach (OR-7924): the shelter first, then the match.
    expect(labels[0]).toMatch(/^Turn your back to the draught/);
    expect(labels.filter(l => / · beyond you/.test(l))).toEqual([]);
    // Aled cut loose under the aim that says so, o_miller, the cellar's first (OR-9180: on s0 the gold had led to him
    // first under the aim to take the gear back, the help the yard's fight wants led under words that named something
    // else); the rats driven off between the company and Wenna, and she let out; then what Morrow owes said to him.
    expect(aims, `${aims.join(' ')}`).toEqual(['o_dark', 'o_morrow', 'o_pit', 'o_miller', 'o_gear', 'o_up', 'o_loft',
      'o_bank', 'o_pen', 'o_rats', 'o_pen', 'o_turn']);
    expect(under.filter(([, command]) => command === 'oubliette__cut_aled_hale_loose_from_the_wheel_shaft'))
      .toEqual([['o_miller', 'oubliette__cut_aled_hale_loose_from_the_wheel_shaft']]);
    // (From Aled's own page, back to the place first.)
    expect(under.find(([aim, command]) => aim === 'o_gear' && command !== 'focus:place')?.[1]).toMatch(/^take_pile\(/);
    expect(labels.at(-1)).toMatch(new RegExp(`^Tell Morrow there is no pay in this mill · ${maker[take]} tries it · `
      + '(likely|an even chance) · one try$'));
    // The knots tied by gold alone (OR-7728): Wenna won by rescue, his word taken for the grate, and his six never
    // woken; and nothing sold to him.
    const me = c().playerActor!, holds = (r: string, ...args: string[]) => w().test(ModuleWriter.call(r, ...args));
    expect([holds('travelsWith', 'oubliette__wenna', me), holds('knows', me, 'oubliette__bargain'),
      holds('state', 'oubliette__bellrope', 'oubliette__taut'), holds('knows', me, 'oubliette__sold')])
      .toEqual([true, true, true, false]);
    // The captain a warrior of the fourth level in mail, a real danger (OR-9160), whose way round is the talk; and
    // where he is fought with the knots tied, the forecast before it had read him beatable (OR-7763).
    if (take === 'fail') {
      expect(holds('toldBy', 'oubliette__captain', me, 'oubliette__debt')).toBe(true);
      expect(Marks.asks(forecast!)).toBe(false);
      expect(['slight', 'fair', 'hard']).toContain(forecast!.danger);
      await act('attack(oubliette__captain)');
    }
    expect(take === 'pass' ? holds('knows', me, 'oubliette__turned') : beaten(w())).toBe(true);
    expect(f.screen.aims?.some(a => a.id.startsWith('oubliette__'))).toBeFalsy();
    arms(c(), take === 'fail' ? ended : undefined);
    // The origin's errand the company's again, followed on, and the gold with it (OR-9648: see released).
    expect(released(f)).toEqual([expect.stringMatching(/^origin__/), true]);
  };
  it('leads every step by gold on s0, out on his word and round by the water, to Morrow talked round and the release',
    () => led('s0', 'pass'), 120000);
  it('leads every step by gold on pufopude to the talk, refused, and Morrow fought for it: a warrior Morrow beaten, and the release',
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
  // What the yard tells of the allies is what the life did (OR-7770): on s0, Aled left bound and Wenna in the water,
  // the yard is won, and no line has Aled open his chest or speak of Wenna, nor is its coin paid. Won by the trick:
  // Morrow, a fourth-level sell-sword in mail (OR-9160), beats a warrior without them.
  it('tells the yard won without Aled where the life left him bound', async () => {
    const j = await begin('s0');
    await below(j);
    await j.play(...round);
    const gold = j.campaign.world.number(ModuleWriter.call('quantity', 'party', 'gold'));
    await rolled(j, 'pass', 'Tell Morrow Kell has gone down for the silver');
    await spent(j, 'kell_below');
    expect([j.holds('captured', 'party', 'oubliette__captain'), aledFree(j)]).toEqual([true, false]);
    expect(j.latest).toContain('Morrow shouts himself hoarse');
    expect(j.latest).not.toMatch(/Aled|Half is yours/);
    expect(j.campaign.world.number(ModuleWriter.call('quantity', 'party', 'gold'))).toBe(gold);
  }, 60000);
  // Home (OR-7792, the owner's basic fantasy: a friend, a home, an adventure with them, home, and wanting to go again):
  // released with Wenna, down once to the stair, the loft bought, down to the back-stone, its band fought, its find
  // taken up, and home. Wenna's line names both by the world's own names; the loft points at the level below.
  it('comes home with Wenna to the loft, by what the trip met, and looks to the level below', async () => {
    const j = await begin('s0'), P = (x: string) => `region__s1_${x}`, told = () => j.taken.at(-1)?.told ?? '';
    const n = (x: string) => j.campaign.world.number(ModuleWriter.call(P(x), 'party'));
    await armed(j);
    await j.play(...roundFromBelow);
    Wounded.at(j.campaign, 'oubliette__captain');
    await j.play('Attack', 'To the road into Streamhold', ...['green', 'wood_edge', 'wood_ride', 'wood_stones'].map(x => `>${P(x)}`),
      '?Wait an hour', `>${P('ud')}`, `>${P('taproom')}`, ...Called.town(j).all('Talk to {innkeeper}',
      'Ask {innkeeper} for the loft, by the week', 'Ask {innkeeper} to sell you the loft outright'));
    expect(j.holds('ownsHome', 'party', P('house'))).toBe(true);
    await j.play('?Take your leave', ...['ud', 'ud_barrow_mouth', 'ud_barrow_passage'].map(x => `>${P(x)}`), '?Light',
      '?Look closely at the shimmering glyph', '?pole', ...['chamber', 'back_stone'].map(x => `>${P(`ud_barrow_${x}`)}`));
    // At a wound's edge: on the SRD's blows (OR-11018) this seed's put down whoever held the torch, the find unseen.
    Wounded.at(j.campaign, P('ud_barrow_back_stone_dwellers'));
    await j.play('Attack', 'Take', `>${P('room')}`);
    // Dead, or broken when the first of them fell, as a wary band of beasts is (Morale.wary, 28 December).
    expect(['dead', 'routed'].some(x => j.holds(x, P('ud_barrow_back_stone_dwellers')))).toBe(true);
    expect(j.holds('travelsWith', 'oubliette__wenna', 'party')).toBe(true);
    const [band, found, beside] = ['dwellers', 'find0', 'dwellers_beside'].map(x => j.campaign.module.entities.find(e =>
      e.id === P(`ud_barrow_back_stone_${x}`))?.name.split(', ')[0]);
    expect(told()).toContain(`We put down ${band} and came up with ${found}.`);
    expect([n('returns'), n('foes_home'), n('finds_home')]).toEqual([1, beside ? 2 : 1, 1]);
    expect(j.holds(P('home_remembers'), P('ud_barrow_back_stone_find0'))).toBe(true);
    expect(told()).toContain('past the deepest level you have walked');
    await j.perform(`put_in(${P('ud_barrow_back_stone_find0')},${P('room_shelf')})`);
    // Told once, by the act that sets it there (OR-7861).
    expect(told().split(`You set ${found} on the shelf over the bed.`).length).toBe(2);
  }, 120000);
});

// A lost yard (OR-8531, OR-8532, the owner, 13 December): a thief who frees Aled and Wenna, two of the three down
// before Morrow, and the company yields; never one fall. Back in the pit, Aled roped in the
// cellar again; noon heard from below and Aled hanged; Kell, loosed as the company is
// thrown back past him, lets it out on the road (OR-8902, OR-10876), and Wenna stays to cut her father down. Never the
// town walked into at once, and never Aled said hanged while he stands in the company.
describe('the contested opening, the oubliette under the mill', () => {
  it('drops a company that loses the yard back in the pit, to hear the noon hanging and be let out', async () => {
    const j = (await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/thief/Cecily',
      '--opening', 'oubliette']))).journey;
    await stilled(j);
    expect(aledFree(j)).toBe(true);
    expect(j.latest).not.toMatch(/hangs from his own wheel/);
    await j.play('Attack');
    expect([grate(j, 'raised'), grate(j, 'rebolted'), aledFree(j)]).toEqual([false, true, false]);
    // Two of the three down, each told of once: beaten, and yielding (OR-12601).
    expect(j.latest).toMatch(/You are beaten, and yield\. Wenna Hale is beaten, and yields\./);
    expect(j.latest).not.toMatch(/\bfalls?\./);
    expect([pit(j), j.holds('captured', 'oubliette__captain', 'party'), j.holds('travelsWith', 'oubliette__miller', 'party')]).toEqual([true, true, false]);
    // Searched, it has nothing left on it, and Kell, bound with his own belt on the way out, is loosed as it is thrown
    // back past him: it is he who lets it out (OR-10876; a bound man walks no one out, OR-8902).
    const read = j.campaign.readout;
    const has = () => j.campaign.readout.creatures.find(c => c.id === read.partyIds[0])!.state.inventory!.length;
    expect([has(), j.holds('captured', 'party', 'oubliette__kell')]).toEqual([0, false]);
    expect(j.latest).toMatch(/Kell they haul up, and cut loose/);
    const out = 'Climb out past Kell';
    // Sat in the straw, the company waits until something comes of it, told as what broke the wait off: noon, and
    // Aled dragged up to the wheel; again, the hanging and the grate opened. Never an hour gone by untold, nothing
    // changed (careful-reader-v3-5, P102, OR-10200), and never noon told again as new (OR-10201).
    await j.play('Sit in the straw and wait');
    expect(j.latest).toMatch(/drag Aled Hale up to his wheel/);
    expect(j.check('hour(clock) >= 12')).toBe(true);
    await j.play('Sit in the straw and wait');
    expect(j.latest).toMatch(/creaks once under a weight[\s\S]*The bolt scrapes back/);
    expect(j.latest).not.toMatch(/drag Aled Hale up/);
    expect([grate(j, 'raised'), grate(j, 'rebolted')]).toEqual([true, false]);
    expect(j.latest).toMatch(/Kell comes down, a knife in his fist/);
    expect(j.session.receipts.some(r => r.inert)).toBe(false);
    for (let n = 0; n < 8 && !j.offers(out); n++) { await j.play('Sit in the straw and wait'); }
    expect(j.campaign.world.test(ModuleWriter.call('dead', 'oubliette__miller'))).toBe(true);
    // The one way out is the gold's (OR-10912): the page had led it plain, no aim standing and nothing said.
    const runner = new Runner(j.session); runner.said();
    expect(runner.leaf!.glance!.acts.filter(a => a.continues).map(a => a.choice)).toEqual([`company/0:${out}`]);
    await j.play(out);
    expect(j.holds('captured', 'oubliette__captain', 'party')).toBe(false);
    expect([has() > 2, /drops your gear/.test(j.latest)]).toEqual([true, true]);
    expect(j.holds('at', 'party', 'region__s1_oubliette_pit')).toBe(false);
    expect(j.latest).toMatch(/cut him down/);
    expect(j.campaign.readout.partyIds.length).toBe(1);
    // Let out into a country where the mill is Morrow's still (OR-8532), with somewhere to go: never a softlock.
    expect([holds(j), j.choices().some(c => /^(go|travel)\b/.test(c.command))]).toEqual([true, true]);
  }, 120000);
});

describe('the contested opening, the oubliette under the mill', () => {
  it('is begun by the perk that means it, and by no other new life', () => {
    expect(StockOpenings.chosen('s0', undefined, 'condemned')).toBe('oubliette');
    expect(StockOpenings.chosen('iscoed')).toBe('adit');
    // No reference life on the pool is drawn into it (the owner, 28 December: "Get rid of oubliette opening (ideally:
    // it stays but is gated by perks)"; DR-376): each begins on the way into its town.
    const pool = Array.from({ length: 40 }, (_, i) => `fresh${i}`).filter(s => FreshSeeds.referenced(s));
    expect(pool.length).toBeGreaterThan(10);
    expect(pool.filter(s => StockOpenings.chosen(s))).toEqual([]);
  });
});

// The mill caused (OR-8022; doc/design/proposal-2026-12-08-openings.md (archived: docs-prune-2026-12-28) §2): the
// oubliette's premise as facts the world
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
    expect(heard).toMatch(/Wake up!.*Kell threw you down himself/);
    expect(heard).toMatch(/Morrow hangs my father at noon/);
    expect(j.holds('knows', 'party', 'oubliette__why_default')).toBe(true);
    // Why the life is down here, known to it, is its own to say when Morrow asks who holds the light (DR-390), and by
    // nobody before.
    expect(heard).not.toMatch(/loft|penny/);
    expect(holds(j)).toBe(true);
    // A life begins at eight: noon (twelve o'clock, the glossary's words) is four hours off on the world's clock.
    expect(watch(j)).toBe(0);
  }, 60000);
  // Noon on the world's clock: with the company still in the mill, Aled is dragged to the wheel at noon, not before,
  // and hangs within the hour while Morrow holds the yard. The hours are waited out in the pit, his bargain refused.
  it('reads noon from the clock: Aled at the wheel at noon, hanged within the hour', async () => {
    const j = await begin('s0');
    await j.play(...dark, ...refused, 'Wait an hour');
    expect(watch(j)).toBeLessThan(24);
    expect(j.holds('at', 'oubliette__miller', yard(j))).toBe(false);
    while (watch(j) < 24) { await j.play('Wait an hour'); }
    expect(j.holds('at', 'oubliette__miller', yard(j))).toBe(true);
    expect(aledFree(j)).toBe(false);
    expect(j.latest).toContain('drag Aled Hale up to his wheel');
    // Refused, he says who was asked (DR-390).
    expect(j.latest).toMatch(/He was asked\. So were you\./);
    for (let n = 0; n < 2 && !j.holds('dead', 'oubliette__miller'); n++) { await j.play('Wait an hour'); }
    expect(watch(j)).toBeLessThanOrEqual(24 + 7);
    expect(j.holds('dead', 'oubliette__miller')).toBe(true);
    expect(holds(j)).toBe(true);
  }, 60000);
  // The walk-out (the owner's play, 8 December: "we can walk out?"): earned (OR-8092: the slip a roll of stealth past
  // Morrow; the census of its acts, below), at its cost. Gone at noon, Aled hangs, the mill stays Morrow's, and Wenna,
  // out with the company, leaves it over him, a grudge the world keeps.
  it('lets the company slip out by the wheel-slot, at its cost: Aled hanged at noon, the mill held, the grudge',
    async () => {
      const j = await begin('pufopude');
      await drained(j);
      await escapeMill(j, true);
      expect(j.holds('travelsWith', 'oubliette__wenna', 'party')).toBe(true);
      // Released: the drama is no longer the aim, and the origin's errand is the company's again.
      // The mill it left Morrow in stays an aim to be taken up (OR-10480).
      millLeft(j);
      expect(j.holds('dead', 'oubliette__miller')).toBe(false);
      while (watch(j) < 24) { await j.play('Wait an hour'); }
      expect([j.holds('dead', 'oubliette__miller'), holds(j)]).toEqual([true, true]);
      expect(j.holds('toldBy', 'party', 'oubliette__wenna', 'oubliette__hanged')).toBe(true);
      expect(j.holds('travelsWith', 'oubliette__wenna', 'party')).toBe(false);
      expect(j.holds('knows', 'party', 'oubliette__hanged')).toBe(true);
      await millRetaken(j);
    }, 60000);
  // The toll-silver used (OR-7759): Aled tells where it lies, unasked, once his girl is out of the water; the loose
  // flag is lifted where the race has run off it, and the sack given Morrow in the yard. He rides; Aled lives; none of
  // it is shared; the ford road opens.
  it('gives Morrow the toll-silver dug from the wheel-pit floor, and he rides', async () => {
    const j = await begin('s0');
    await drained(j);
    expect(j.holds('knows', 'party', 'oubliette__charter')).toBe(false);
    await j.play('To the wheel cellar');
    expect([/It.s under the loose flag in the wheel-pit/.test(j.latest), j.holds('knows', 'party', 'oubliette__charter')])
      .toEqual([true, true]);
    await j.play('To the wheel-pit', 'Lift the loose flag', 'the toll-silver: Take', ...roundFromBelow);
    // Held, the yard's road is refused.
    expect(road(j)).toBe(false);
    const gold = j.campaign.world.number(ModuleWriter.call('quantity', 'party', 'gold'));
    await payMorrow(j);
    expect([holds(j), beaten(j.campaign.world)]).toEqual([false, false]);
    expect(j.holds('dead', 'oubliette__miller')).toBe(false);
    expect(j.campaign.world.number(ModuleWriter.call('quantity', 'party', 'gold'))).toBe(gold);
    // Nothing of it is left to do but the miller, roped below still.
    expect((j.screen().aims ?? []).filter(a => a.id.startsWith('oubliette__')).map(a => a.id)).toEqual(['oubliette__o_miller']);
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
    expect(j.latest).toContain('Witchlight? Good.');
    expect(j.offers('Strike a match')).toBe(false);
    // And it brings Morrow as a match does; answered, he goes, and Wenna can be asked.
    await j.play(...refused);
    expect(j.offers('Ask Wenna how to get out')).toBe(true);
    for (const who of ['wenna', 'captain']) {
      expect(j.holds('witnessed', 'oubliette__' + who, 'oubliette__gleam')).toBe(true);
    }
  }, 60000);
  // Why the life came is its origin's, a fact the opening reads, and the life's own answer to who is there.
  it("has the life say its own reason when Morrow asks: the order's scribe carries the brothers' sealed letter", async () => {
    const j = await life('s0', 'order');
    expect(j.holds('knows', 'party', 'oubliette__why_order')).toBe(true);
    expect(j.holds('knows', 'party', 'oubliette__why_default')).toBe(false);
    await j.play(...dark);
    expect([j.offers('Say you carry a letter to the brothers'), j.offers('Say you paid a penny')]).toEqual([true, false]);
    await j.play('Say you carry a letter to the brothers');
    expect(j.latest).toMatch(/Under a seal/);
  }, 60000);
});

// Leaving the oubliette is earned, never walked (the owner, 9 December, OR-8092: "it still seems like you can just
// walk out of the oubliette without breaking door or any skill check"). A census of the opening's acts, headless:
// from the lit pit, every act offered that earns nothing (no check rolled, no fight, the toll-silver not given, nothing
// handed over) is taken, and every one it then offers, until none is new, the day run on past noon; the company never
// comes out of the pit. Then the same from the cellar, the grate forced and the gear back: it never comes down to the
// road below the mill. The world's gates are each a fact asserted (Morrow's word taken, Kell taken, the drain swum,
// slipped, Morrow beaten, paid, turned, read to or penned, or the company thrown out). And each way out says what it
// costs before it is taken.
const whereAt = (j: Journey) => j.campaign.world.one('at', 'party') ?? '';
const earns = new RegExp('^(attack|transfer_item|put_item|hold_here|light_item|oubliette__'
  + '(captain_take|captain_girl|captain_yes|take_kell_as_he_steps_off_the_ladder|swim_the_drain'
  + '|slip_out_by_the_wheel_slot_to_the_ford|walk_out_by_the_ford_gate|give_morrow_the_toll_silver|turn_him'
  + '|tell_the_six|read_it|kell_below))\\b');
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
      // Nor a night slept whole, whose hurts are bound (Morrow's boots on the steps ask nothing of a company asleep,
      // and break its rest no more: OR-12523).
      const told = j.latest, fought = !!j.taken.at(-1)?.event.combat.some(e => e.type !== 'gain'
        && !(e.type === 'action' && e.command.ability === 'camp_recovery'));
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
    expect(j.offers('To the wheel cellar')).toBe(false);
    expect(await census(j, /oubliette_pit$/)).toEqual([]);
  }, 300000);
  it('is never left for the road below the mill from the cellar by acts that earn nothing, the slip a stealth roll whose cost is said (OR-8092)', async () => {
    const j = await begin('s0');
    await armed(j);
    expect(has(j, 'gearInHeap')).toBe(false);
    const slip = wayOut(j, 'Slip out by the wheel-slot');
    expect(slip?.about).toMatch(/still roped hangs at noon/i);
    expect(await census(j, /oubliette_(pit|cellar|wheelpit|pen|stones|loft|bank|yard)$/)).toEqual([]);
  }, 300000);
  // Wenna's plan, taken: the fire banked, her call up to Kell, and Kell down under you off the ladder; the grate open
  // above, the ladder with it, the way to the cellar the ford-keepers' own.
  it('takes Kell off the ladder by Wenna’s plan, and the grate stands open', async () => {
    const j = await begin('s0');
    await freed(j);
    await ambush(j, true);
    expect(j.latest).toContain('Kell goes down');
    expect(j.offers('To the wheel cellar')).toBe(true);
  }, 60000);
  // The ruse missed: a bout with Kell at the foot of his own ladder (DR-390), won or lost by the dice of it. Lost, the
  // grate is bolted over the company again, and two ways out of the pit are left it: the drain, and Morrow's price.
  it('misses Kell, and is met by his knife; bolted in again, it has the drain and Morrow', async () => {
    const j = await begin('s0');
    await j.play(...lit, 'Bank the fire');
    hurt(j, 1);
    await rolled(j, 'fail', 'Take Kell as he steps off the ladder');
    expect(met(j)).toBe(true);
    await ambush(j, false);
    expect([pit(j), grate(j, 'bolted'), j.offers('To the wheel cellar')]).toEqual([true, true, false]);
    expect([j.offers('Swim the drain'), j.offers('Call up to Morrow'), j.offers('Bank the fire')])
      .toEqual([true, true, false]);
  }, 60000);
  it('meets a failed slip: Morrow sees, and the company is pitched into the ford', async () => {
    const j = await begin('s0');
    await armed(j);
    await escapeMill(j, false);
    expect(/oubliette_\w+$/.test(whereAt(j))).toBe(false);
    expect(j.latest).toContain('Rats in my wheel');
    await millByNight(j);
  }, 300000);
  // A bout lost in the yard puts the company back in the pit (OR-8532, the owner, 13 December: it had been pitched into
  // the ford, the town walked into at once), and the attack on Morrow is offered no more (OR-7771: a company at 1 HP
  // had been offered it again, bout after bout).
  it('drops the company back in the pit after a bout lost in the yard, and offers the attack on Morrow no more',
    async () => {
      const j = await begin('s0');
      await armed(j);
      await j.play(...roundFromBelow);
      expect(/oubliette_yard$/.test(whereAt(j))).toBe(true);
      expect(j.offers('Attack')).toBe(true);
      // The bout lost: the company come up at 1 HP, lost once more than half of it is down (a-bout-fall-stands).
      hurt(j, 1);
      await j.play('Attack');
      expect(j.holds('yielded', 'party', 'oubliette__captain') || j.holds('yielded', 'party', 'oubliette__riders'))
        .toBe(true);
      expect([j.holds('captured', 'oubliette__captain', 'party'), j.holds('knows', 'oubliette__captain', 'oubliette__ban'), pit(j)]).toEqual([true, false, true]);
      expect(j.latest).toContain('drop you through the grate');
      expect(j.choices().filter(c => /Morrow|captain/i.test(c.label) && /^Attack|^Fight/.test(c.label))).toEqual([]);
    }, 300000);
});

describe('the oubliette\'s yard, as told', () => {
  // Each line of the yard said once as the company comes into it (OR-9182: what Morrow says of Aled cut loose had been
  // told twice, with the arrival's lines and again after the yard's description): Wenna freed too; and Aled alone, by
  // the steps, the bell left to ring.
  it('tells each line of the yard once on arrival, Aled cut loose', async () => {
    const once = (text: string) => {
      const lines = [...text.matchAll(/‘[^’]*’|'[^']*'/g)].map(m => m[0]);
      expect(lines.some(l => /Get off my mill, Morrow/.test(l)), text).toBe(true);
      expect(lines.filter((l, i) => lines.indexOf(l) !== i), text).toEqual([]);
    };
    const j = await begin('s0');
    await below(j);
    await j.play('Cut Aled Hale loose');
    const rescue = await spent(j, 'cut_aled_hale_loose_from_the_wheel_shaft');
    expect(rescue.lineage?.resolved?.map(r => r.incident)).toContain('miller');
    expect(EventDelta.of(rescue).changes).toContainEqual({ sign: '+', name: 'freedBy',
      args: ['oubliette__miller', 'party'] });
    expect(aledFree(j)).toBe(true);
    await j.play('Draw the iron bar', 'To the wheel-pit', "Lever up Wenna's grating", ...roundFromBelow);
    once(j.latest.split('\n').at(-1)!);
    const k = await begin('s0');
    await freed(k);
    await k.play('To the wheel cellar', 'Cut Aled Hale loose', 'Up to the mill yard');
    once(k.latest.split('\n').at(-1)!);
  }, 60000);
});
