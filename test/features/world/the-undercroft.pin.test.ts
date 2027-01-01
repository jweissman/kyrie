import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { Tiny } from '../../support/tiny';
import { Grounds } from '../../../src/presentation/grounds';
import { Surfaces } from '../../../src/presentation/surfaces';
import { Pursuit } from '../../../src/session/pursuit';
import { ModuleWriter } from 'kyr-lang';
import { GoldBreach } from '../../support/gold-breach';

// The first opening (OR-2320; doc/design/direction-2026-11-28-openings.md (archived: docs-prune-2026-12-28)): shut in
// under a shrine in a storm, staged
// by a shrine's own Kyr with its roles bound (data/situations/undercroft), on the kernel alone, every glance in the
// strict Atlas grounds (each colour a ground the company has). Its beats, each by act: the dark (one sentence heard,
// nothing drawn the company cannot perceive, a light made by touch); by the light five things, one for each promise,
// the way out gold once its aim is taken up; the companion beside you; the old way through the far wall, out into the
// barrow; and the chain closed in the first loop: the fight there pays and gives the gear's mark, the mark makes the
// undertaking, and the gear set back in the orrery teaches astronomy and shows the Wandering Star coming back.
describe('the undercroft, staged', () => {
  const shrine = (given = '') => `Module t "A shrine in a storm" {
  Place cellar "the undercroft" is room underground.
  Place shrine "the shrine" is room indoors.
  Place passage "the long passage" is room underground.
  Place forecourt "the forecourt" is room underground.
  Passage on "the low way" is passage between passage and forecourt.
  Initially Assert unlit(cellar).
  Company party "You" of 1 at cellar.
  Person samwise "Samwise" at shrine { Role "priestess of Lugh". Peaceable. }
  Person cai "Brother Cai" nowhere { Role "the shrine's novice". Pronouns he. Peaceable. Ancestry human. Calling monk. }
  Stage storm "the night of the storm" of undercroft at cellar {
    above bound to shrine.
    deep bound to passage.
    further bound to forecourt.
    keeper bound to samwise.
    fellow bound to cai.
${given}  }
}`;
  const start = (given = '', seed = 'tiny') => Tiny.start(shrine(given), { horizon: ['conflict'], seed });
  const id = (local: string) => `tstorm__${local}`;
  // The aim taken up, as the page's row does (its id the staging's, not the fragment's own).
  const take = (t: Tiny) => { Pursuit.follow(t.campaign, id('shut_in_out')); t.look(); };
  const aspects = (t: Tiny) => new Set([...t.glance.acts, ...t.glance.offer?.rest ?? []].flatMap(a => a.aspects));
  beforeAll(() => { Grounds.mode = 'strict'; });
  afterAll(() => { Grounds.mode = 'production'; });

  it('begins in the dark: one sentence heard, nothing drawn it cannot perceive, a light made by touch', async () => {
    const t = await start();
    const g = t.glance, told = [g.sight?.text, g.life?.text, g.contents?.text].filter((x): x is string => !!x);
    expect(t.screen.dark).toBe(true);
    // The one sentence heard, alone: not "It is pitch dark" over it (OR-2310's note on the undercroft).
    expect(told).toEqual([expect.stringMatching(/^Overhead the storm drums.*Brother Cai.*a rat/)]);
    expect(g.acts.length).toBeLessThanOrEqual(3);
    expect(g.acts.map(a => a.label)).toEqual(['Feel along the wall for the lamp']);
    expect(t.screen.people.map(p => p.id)).toEqual([]);
    expect(Surfaces.rail(t.screen).lenses).toEqual([]);
    await t.play('Feel along the wall for the lamp');
    expect(t.screen.dark).toBeFalsy();
  }, 10000);

  // A light carried is lit by a rule of the pack's: here the pack is no part of the staging, so none is offered above,
  // in this fragment or in its fellow (OR-2425).
  it('offers the torch carried beside it, where what is carried is in play', async () => {
    const t = await Tiny.start(shrine(), { horizon: ['conflict', 'belongings'] });
    expect(t.glance.acts.map(a => a.label)).toEqual(['Light a torch', 'Feel along the wall for the lamp']);
  }, 10000);

  it('by the light holds five things, one for each promise, each grounded, the way out gold once taken up', async () => {
    const t = await start();
    await t.play('Feel along the wall for the lamp');
    const lit = aspects(t);
    for (const a of ['danger', 'payoff', 'knowledge', 'wonder'] as const) { expect(lit.has(a)).toBe(true); }
    const rows = [...t.glance.acts, ...t.glance.offer?.rest ?? []];
    expect(rows.find(r => r.aspects.includes('danger'))?.command).toBe(`attack(${id('rat')})`);
    expect(rows.find(r => r.aspects.includes('payoff'))?.command).toContain(id('coin'));
    expect(rows.find(r => r.aspects.includes('knowledge'))?.command).toContain(id('words'));
    expect(rows.find(r => r.aspects.includes('wonder'))?.command).toContain(id('orrery'));
    // (Though the life's own errand were held.)
    // The way out is led with as the act it waits on, which takes the aim up as it is done (OR-14233).
    const out = t.glance.acts.find(a => a.aim === id('shut_in_out'));
    expect(['talk_to(t__cai)', 'search(t__cellar)']).toContain(out!.command!);
    take(t);
    // One act in gold, which moves the aim on: the novice talked to, or the undercroft searched for the way out.
    expect(t.gold.length).toBe(1);
    expect(['talk_to(t__cai)', 'search(t__cellar)']).toContain(t.gold[0]!.command!);
    await t.play('Ask Brother Cai to join');
    expect(t.gold.length).toBe(1);
  }, 10000);

  it('goes out by the old way, and closes the chain: a fight that pays and marks, the gear back, the stars', async () => {
    const t = await start();
    const acts: string[] = [];
    const act = async (step: string) => { acts.push(step); await t.play(step); };
    await act('Feel along the wall for the lamp');
    take(t);
    await act('Ask Brother Cai to join');
    expect(t.world.test({ kind: 'call', name: 'travelsWith', args: ['t__cai', 'party'] } as never)).toBe(true);
    await act('Read the words scratched on the wall');
    // The arch found, the rat sits up in it: the first fight, met looking for the way out (OR-8801).
    expect(t.gold.map(a => a.command)).toEqual([`attack(${id('rat')})`]);
    for (let n = 0; n < 12 && t.journey.offers('Attack'); n++) { await act('Attack'); }
    expect(t.gold.map(a => a.command)).toEqual([`go(${id('oldway')},t__passage)`]);
    await act('To the long passage');
    expect(t.where()).toBe('t__passage');
    const coin = t.world.number({ kind: 'call', name: 'quantity', args: ['party', 'gold'] } as never);
    expect(t.gold.map(a => a.command)).toEqual([`attack(${id('brood')})`]);
    await act('Attack');
    expect(t.world.number({ kind: 'call', name: 'quantity', args: ['party', 'gold'] } as never)).toBe(coin + 5);
    expect(t.journey.holds('knows', 'party', id('gear_mark'))).toBe(true);
    expect(t.gold.map(a => a.command)).toEqual([`go(t__on,t__forecourt)`]);
    await act('To the forecourt');
    await act('^Take$');
    await act('To the long passage');
    await act('To the undercroft');
    expect(t.gold.map(a => a.subject ?? a.command)).toEqual([id('orrery')]);
    await act("Set the brass gear in the orrery's gap");
    expect(t.journey.holds('state', id('orrery'), id('turning'))).toBe(true);
    expect(t.world.test({ kind: 'call', name: 'capable', args: ['party', 'astronomy'] } as never)).toBe(true);
    expect(t.journey.holds('knows', 'party', id('star'))).toBe(true);
    expect(acts.length).toBeLessThanOrEqual(12);
  }, 10000);

  it('draws its storm, its coin and its instrument by the country, the same for the same staging', async () => {
    const name = (t: Tiny, local: string) => t.campaign.module.entities.find(e => e.id === id(local))?.name;
    const forest = await start(), again = await start(), frost = await start('    Given terrain "frost".\n');
    for (const local of ['storm', 'coin', 'orrery']) { expect(name(again, local)).toBe(name(forest, local)!); }
    expect(['the blizzard', 'the ice-storm']).toContain(name(frost, 'storm')!);
    expect(name(frost, 'star')).toBe('the Wandering Star');
  }, 10000);
});

// The undercroft's knot (the owner, 19 December, OR-8801, to the oubliette's standard, OR-8733): why the company is
// held is a fact said at the trapdoor (the keeper has wedged the fallen beam over it and salted its edge against the
// dead, who walk the old way on a storm night); the keeper resolved three ways, each a contested act, each a change the
// world keeps: talked round through the boards (she lifts the beam, owning her fright), answered with the shrine's
// office (she lifts it and blesses the company), or left, the company out by the old way past the rat in its broken
// arch (the first fight, met looking for the way out), the keeper come round to in the shrine. At every move the gold
// keeps its contract (GoldBreach). Staged contested, as every opening is in play (StockOpenings): there the opening's
// own drama leads, and how the keeper is answered is no fork left unled (OR-11112).
describe("the undercroft's knot", () => {
  const shrine = `Module t "A shrine in a storm" {
  Place cellar "the undercroft" is room underground.
  Place shrine "the shrine" is room indoors.
  Place passage "the long passage" is room underground.
  Place forecourt "the forecourt" is room underground.
  Passage on "the low way" is passage between passage and forecourt.
  Passage lane "the lane up to the shrine" is passage between forecourt and shrine.
  Initially Assert unlit(cellar). Initially Assert contested(cellar).
  Company party "You" of 1 at cellar.
  Person samwise "Samwise" at shrine { Role "priestess of Lugh". Peaceable. }
  Person cai "Brother Cai" nowhere { Role "the shrine's novice". Pronouns he. Peaceable. Ancestry human. Calling monk. }
  Stage storm "the night of the storm" of undercroft at cellar {
    above bound to shrine.
    deep bound to passage.
    further bound to forecourt.
    keeper bound to samwise.
    fellow bound to cai.
  }
}`;
  const id = (local: string) => `tstorm__${local}`;
  const has = (t: Tiny, flag: string) => t.journey.holds(id(flag), 'party');
  const knows = (t: Tiny, fact: string) => t.journey.holds('knows', 'party', id(fact));
  const open = (t: Tiny) => t.journey.holds('state', id('trapdoor'), id('open'));
  // Each step by its words, a check's outcome forced where one is given, the gold's contract read after it.
  const played = async (t: Tiny, broken: string[], ...steps: (string | [string, 'pass' | 'fail'])[]) => {
    for (const step of steps) {
      const [words, roll] = typeof step === 'string' ? [step, undefined] : step;
      t.journey.roll(roll);
      try { await t.play(words); } finally { t.journey.roll(); }
      const b = GoldBreach.of(t.campaign, t.glance, t.screen);
      if (b) { broken.push(`${words}: ${b}`); }
    }
  };
  // Lit, the novice kept by you, the trapdoor tried: the keeper heard over it, and why the company is held known.
  const held = async (broken: string[]) => {
    const t = await Tiny.start(shrine, { horizon: ['conflict'], seed: 'tiny' });
    await played(t, broken, 'Feel along the wall for the lamp');
    Pursuit.follow(t.campaign, id('shut_in_out'));
    t.look();
    await played(t, broken, 'Ask Brother Cai to join', 'Put your shoulder to the trapdoor');
    expect(knows(t, 'held')).toBe(true);
    return t;
  };

  it('says why the company is held, and leads first to the talk: the keeper talked round lifts the beam', async () => {
    const broken: string[] = [], t = await held(broken);
    expect(t.gold.map(a => a.command)).toEqual([`${id('talk_keeper')}(party,t__cellar)`]);
    expect(t.journey.offers('Say the shrine\'s evening office')).toBe(true);
    await played(t, broken, ['Tell Samwise through the boards', 'pass']);
    expect([has(t, 'keeperTalked'), knows(t, 'keeper_let'), open(t)]).toEqual([true, true, true]);
    expect(t.gold.map(a => a.command)).toEqual([`go(${id('hatch')},t__shrine)`]);
    await played(t, broken, 'Up to the shrine');
    expect(t.where()).toBe('t__shrine');
    expect(broken).toEqual([]);
  }, 10000);

  it('is answered with the office where the talk fails: the keeper lifts the beam and blesses the company',
    async () => {
      const broken: string[] = [], t = await held(broken);
      await played(t, broken, ['Tell Samwise through the boards', 'fail']);
      expect([has(t, 'keeperDeaf'), t.journey.offers('Tell Samwise through the boards'), open(t)])
        .toEqual([true, false, false]);
      expect(t.gold.map(a => a.command)).toEqual([`${id('office_keeper')}(party,t__cellar)`]);
      await played(t, broken, ['Say the shrine\'s evening office', 'pass']);
      expect([has(t, 'keeperAnswered'), knows(t, 'keeper_blessed'), open(t)]).toEqual([true, true, true]);
      expect(broken).toEqual([]);
    }, 10000);

  it('is left where both fail: out by the old way past the rat in its arch, the keeper come round to in the shrine',
    async () => {
      const broken: string[] = [], t = await held(broken);
      await played(t, broken, ['Tell Samwise through the boards', 'fail'], ['Say the shrine\'s evening office', 'fail']);
      expect([has(t, 'keeperDeaf'), has(t, 'keeperUnsure'), open(t)]).toEqual([true, true, false]);
      await played(t, broken, 'Read the words scratched on the wall');
      // The first fight is met looking for the way out: the rat sits up in the arch, and it does not open.
      expect(t.journey.offers('To the long passage')).toBe(false);
      for (let n = 0; n < 16 && t.journey.offers('Attack'); n++) { await played(t, broken, 'Attack'); }
      await played(t, broken, 'To the long passage');
      expect([t.where(), t.journey.holds(id('gotOut'), 'party'), open(t)]).toEqual(['t__passage', true, false]);
      // Come round to the shrine, the keeper owns she salted the living in, and lifts the beam herself.
      t.campaign.commitWorld(t.campaign.world.apply([{ kind: 'assert', call: ModuleWriter.call('routed', id('brood')) }]));
      t.look();
      await played(t, broken, 'To the forecourt', 'Up to the shrine');
      expect([t.where(), knows(t, 'keeper_shamed'), open(t)]).toEqual(['t__shrine', true, true]);
      expect(broken).toEqual([]);
    }, 10000);
});
