import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { Tiny } from '../../support/tiny';
import { Grounds } from '../../../src/presentation/grounds';
import { Surfaces } from '../../../src/presentation/surfaces';
import { Pursuit } from '../../../src/session/pursuit';
import { ModuleWriter } from 'kyr-lang';
import { GoldBreach } from '../../support/gold-breach';

// The second opening (OR-2310; doc/design/direction-2026-11-28-openings.md (archived: docs-prune-2026-12-28)): "it
// began the morning an army appeared on
// the hills", hiding in a farm's hole as the army rushes over, staged by a farm's own Kyr with its roles bound
// (data/situations/hole), on the kernel alone, every glance in the strict Atlas grounds. Its beats, each by act: the
// dark (one sentence heard, nothing drawn the company cannot perceive, a light let in through the hurdle); by the
// light five things, one for each promise, the way out gold once its aim is taken up; the drummer beside you; the
// creep the dog came in by, out into the burned farm; and the chain closed in the first loop: the straggler there
// pays and gives the standard's tassel, the tassel makes the undertaking, and the standard's head set back on its
// staff teaches wayfinding and shows where the army is going.
describe('the hole, staged', () => {
  const farm = (given = '') => `Module t "A farm the army came over" {
  Place hole "the hole" is room underground.
  Place yard "the yard" is room outdoors.
  Place ridge "the ridge road" is room outdoors.
  Initially Assert unlit(hole).
  Company party "You" of 1 at hole.
  Person wat "Wat" nowhere { Role "a drummer run from the army". Pronouns he. Peaceable. Ancestry human. Calling thief. }
  Stage army "the morning of the army" of hole at hole {
    farm bound to yard.
    road bound to ridge.
    fellow bound to wat.
${given}  }
}`;
  const start = (given = '', seed = 'tiny') => Tiny.start(farm(given), { horizon: ['conflict'], seed });
  const id = (local: string) => `tarmy__${local}`;
  // The aim taken up, as the page's row does (its id the staging's, not the fragment's own).
  const take = (t: Tiny) => { Pursuit.follow(t.campaign, id('hidden_out')); t.look(); };
  const aspects = (t: Tiny) => new Set([...t.glance.acts, ...t.glance.offer?.rest ?? []].flatMap(a => a.aspects));
  beforeAll(() => { Grounds.mode = 'strict'; });
  afterAll(() => { Grounds.mode = 'production'; });

  it('begins in the dark: one sentence heard, nothing drawn it cannot perceive, a light let in', async () => {
    const t = await start();
    const g = t.glance, told = [g.sight?.text, g.life?.text, g.contents?.text].filter((x): x is string => !!x);
    expect(t.screen.dark).toBe(true);
    // The one sentence heard, alone: not "It is pitch dark" over it (OR-2310's note on the undercroft).
    expect(told).toEqual([expect.stringMatching(/^Overhead the army goes over.*Wat.*a dog/)]);
    // Three acts by the senses at most: a light carried, lit, and the gap in the hurdle.
    expect(g.acts.length).toBeLessThanOrEqual(3);
    expect(g.acts.every(a => /: light a|gap in the hurdle/.test(a.label))).toBe(true);
    expect(g.acts.map(a => a.label)).toContain('Put your eye to the gap in the hurdle');
    expect(t.screen.people.map(p => p.id)).toEqual([]);
    expect(Surfaces.rail(t.screen).lenses).toEqual([]);
    await t.play('Put your eye to the gap in the hurdle');
    expect(t.screen.dark).toBeFalsy();
  }, 10000);

  // A light carried is lit by a rule of the pack's: here the pack is no part of the staging, so none is offered above,
  // in this fragment or in its fellow (OR-2425).
  it('offers the torch carried beside it, where what is carried is in play', async () => {
    const t = await Tiny.start(farm(), { horizon: ['conflict', 'belongings'] });
    expect(t.glance.acts.map(a => a.label)).toEqual(['Light a torch', 'Put your eye to the gap in the hurdle']);
  }, 10000);

  it('by the light holds five things, one for each promise, each grounded, the way out gold once taken up', async () => {
    const t = await start();
    await t.play('Put your eye to the gap in the hurdle');
    const lit = aspects(t);
    for (const a of ['danger', 'payoff', 'knowledge', 'wonder'] as const) { expect(lit.has(a)).toBe(true); }
    const rows = [...t.glance.acts, ...t.glance.offer?.rest ?? []];
    expect(rows.find(r => r.aspects.includes('danger'))?.command).toBe(`attack(${id('dog')})`);
    expect(rows.find(r => r.aspects.includes('payoff'))?.command).toContain(id('crock'));
    expect(rows.find(r => r.aspects.includes('knowledge'))?.command).toContain(id('names'));
    expect(rows.find(r => r.aspects.includes('wonder'))?.command).toContain(id('standard'));
    // The way out is led with as the act it waits on, which takes the aim up as it is done (OR-14233).
    const out = t.glance.acts.find(a => a.aim === id('hidden_out'));
    expect(['talk_to(t__wat)', 'search(t__hole)']).toContain(out!.command!);
    take(t);
    expect(t.gold.length).toBe(1);
    expect(['talk_to(t__wat)', 'search(t__hole)']).toContain(t.gold[0]!.command!);
    await t.play('Ask Wat to join');
    expect(t.gold.length).toBe(1);
  }, 10000);

  it('goes out by the creep past the dog, and closes the chain: a fight that pays, the head back, the roads', async () => {
    const t = await start();
    const acts: string[] = [];
    const act = async (step: string) => { acts.push(step); await t.play(step); };
    await act('Put your eye to the gap in the hurdle');
    take(t);
    await act('Ask Wat to join');
    expect(t.world.test({ kind: 'call', name: 'travelsWith', args: ['t__wat', 'party'] } as never)).toBe(true);
    await act('Read the names cut in the roof-post');
    // The creep found, the army's dog stands in its mouth: the first fight, met looking for the way out (OR-7913).
    expect(t.gold.map(a => a.command)).toEqual([`attack(${id('dog')})`]);
    for (let n = 0; n < 12 && t.journey.offers('Attack'); n++) { await act('Attack'); }
    expect(t.gold.map(a => a.command)).toEqual([`go(${id('creep')},t__yard)`]);
    await act('To the yard');
    expect(t.where()).toBe('t__yard');
    const coin = t.world.number({ kind: 'call', name: 'quantity', args: ['party', 'gold'] } as never);
    // Hob in the yard: a bout now (he yields), led as the fight that pays; his words beside it.
    expect(t.gold.map(a => a.command)).toEqual([`attack(${id('straggler')})`]);
    expect(t.journey.offers('Let Wat speak to the straggler')).toBe(true);
    for (let n = 0; n < 12 && t.journey.offers('Attack'); n++) { await act('Attack'); }
    expect(t.world.number({ kind: 'call', name: 'quantity', args: ['party', 'gold'] } as never)).toBe(coin + 5);
    expect(t.journey.holds('knows', 'party', id('head_mark'))).toBe(true);
    // Hurt by the bout, the company rests before it goes on into what it has not seen (OR-10194, AimHurt): the gold
    // leads the camp first, then the ruts.
    expect(t.gold.map(a => a.command)).toEqual(['camp(t__yard)']);
    await act(t.gold[0]!.label);
    expect(t.gold.map(a => a.command)).toEqual([`go(${id('ruts')},t__ridge)`]);
    await act('To the ridge road');
    await act('^Take$');
    await act('To the yard');
    await act('To the hole');
    expect(t.gold.map(a => a.subject ?? a.command)).toEqual([id('standard')]);
    await act("Set the bronze hand back on the standard's staff");
    expect(t.journey.holds('state', id('standard'), id('raised'))).toBe(true);
    expect(t.world.test({ kind: 'call', name: 'capable', args: ['party', 'wayfinding'] } as never)).toBe(true);
    expect(t.journey.holds('knows', 'party', id('beyond'))).toBe(true);
    expect(acts.length).toBe(12);
  }, 10000);

  // Hob a bout (yields, OR-7913), the fight cannot fell the one who plays, and is led (OR-2091's ground is gone); the
  // drummer's sure word stands beside it (OR-2661), and taken, gives the tassel as the talk does.
  it('offers a mage the drummer\'s word beside the bout with Hob', async () => {
    const t = await Tiny.start(farm(), { horizon: ['conflict'], seed: 'tiny',
      party: [{ name: 'Odo', raceId: 'human', classId: 'mage' }] });
    await t.play('Put your eye to the gap in the hurdle');
    take(t);
    await t.play('Ask Wat to join');
    await t.play('Search here');
    for (let n = 0; n < 12 && t.journey.offers('Attack'); n++) { await t.play('Attack'); }
    await t.play('To the yard');
    expect(t.glance.acts.map(a => a.label)).toContain('Let Wat speak to the straggler');
    await t.play('Let Wat speak to the straggler');
    expect(t.journey.holds('knows', 'party', id('head_mark'))).toBe(true);
    expect(t.gold.map(a => a.command)).toEqual([`go(${id('ruts')},t__ridge)`]);
  }, 10000);

  // OR-8844, OR-8847: the dog, told gone into the roots, had still been "here" on coming back down, and Hob, whose
  // talk, trick and price are the hole's own, had been offered any band's parleys, each failure of them a fight.
  it('has no dog where it was told gone, and no band\'s parley for Hob beside his own', async () => {
    const t = await start();
    await t.play('Put your eye to the gap in the hurdle', 'Search here');
    expect(t.world.one('at', id('dog'))).toBe('t__hole');
    for (let n = 0; n < 12 && t.journey.offers('Attack'); n++) { await t.play('Attack'); }
    expect(t.journey.latest).toContain('gone into the roots');
    expect(t.world.one('at', id('dog'))).toBeUndefined();
    await t.play('To the yard');
    const said = t.campaign.offered().map(o => o.schema);
    expect(said).toContain('attack');
    expect(said.filter(s => /^(talk_round|face_down|pass_off)$/.test(s!))).toEqual([]);
    await t.play('To the hole');
    expect(t.journey.latest).not.toContain('dog');
  }, 10000);

  it('talked round, the straggler gives up the tassel and where the head went, without the coins', async () => {
    const t = await start();
    await t.play('Put your eye to the gap in the hurdle');
    take(t);
    await t.play('Ask Wat to join');
    await t.play('Search here');
    for (let n = 0; n < 12 && t.journey.offers('Attack'); n++) { await t.play('Attack'); }
    await t.play('To the yard');
    const coin = t.world.number({ kind: 'call', name: 'quantity', args: ['party', 'gold'] } as never);
    // As a persuasion that went his way leaves him (talk_round's success: he tolerates the company).
    t.campaign.commitWorld(t.campaign.world.apply([{ kind: 'assert',
      call: ModuleWriter.call('tolerates', id('straggler'), 'party') }]));
    t.look();
    await t.play('Wait a while');
    expect(t.journey.holds('knows', 'party', id('head_mark'))).toBe(true);
    expect(t.world.number({ kind: 'call', name: 'quantity', args: ['party', 'gold'] } as never)).toBe(coin);
  }, 10000);

  it('draws its army, its crock and where the roads run by the country, the same for the same staging', async () => {
    const name = (t: Tiny, local: string) => t.campaign.module.entities.find(e => e.id === id(local))?.name;
    const forest = await start(), again = await start(), frost = await start('    Given terrain "frost".\n');
    for (const local of ['army', 'crock', 'beyond']) { expect(name(again, local)).toBe(name(forest, local)!); }
    expect(['the army', 'the host off the snow-road']).toContain(name(frost, 'army')!);
    expect(['the Muster Stone', 'the Ring under the Snow']).toContain(name(frost, 'beyond')!);
  }, 10000);
});

// The hole's knot (the owner, 19 December, OR-7913, to the oubliette's standard, OR-8733): why the company is held is a
// fact said at the hurdle (a dead horse on it, and Hob of the drummer's company sitting on the horse to sell him to the
// army's provost); Hob resolved four ways, each a contested act or a price, each a change the world keeps: talked off
// the horse (he goes home), bought off with the farm's crock (he goes with it), tricked over the ridge (the horse left
// on the hurdle, heaved off from below by a roll each failure eases), or met in the yard by the creep, past the army's
// dog standing in its mouth (the first fight, met looking for the way out), and fought (sworn to tell the provost);
// won, he takes the drummer. At every move the gold keeps its contract (GoldBreach).
describe("the hole's knot", () => {
  const farm = (given = '') => `Module t "A farm the army came over" {
  Place hole "the hole" is room underground.
  Place yard "the yard" is room outdoors.
  Place ridge "the ridge road" is room outdoors.
  Initially Assert unlit(hole).
  Company party "You" of 1 at hole.
  Person wat "Wat" nowhere { Role "a drummer run from the army". Pronouns he. Peaceable. Ancestry human. Calling thief. }
  Stage army "the morning of the army" of hole at hole {
    farm bound to yard.
    road bound to ridge.
    fellow bound to wat.
${given}  }
}`;
  const id = (local: string) => `tarmy__${local}`;
  const has = (t: Tiny, flag: string, ...args: string[]) =>
    t.journey.holds(id(flag), ...args.length ? args : ['party']);
  const knows = (t: Tiny, fact: string) => t.journey.holds('knows', 'party', id(fact));
  const coin = (t: Tiny) => t.world.number({ kind: 'call', name: 'quantity', args: ['party', 'gold'] } as never);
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
  const fight = async (t: Tiny, broken: string[]) => {
    for (let n = 0; n < 16 && t.journey.offers('Attack'); n++) { await played(t, broken, 'Attack'); }
  };
  // Lit, the drummer kept by you, the hurdle tried: Hob heard on the horse, and why the company is held known.
  const held = async (broken: string[]) => {
    const t = await Tiny.start(farm(), { horizon: ['conflict'], seed: 'tiny' });
    await played(t, broken, 'Put your eye to the gap in the hurdle');
    Pursuit.follow(t.campaign, id('hidden_out'));
    t.look();
    await played(t, broken, 'Ask Wat to join', 'Put your shoulder to the hurdle');
    expect(knows(t, 'held')).toBe(true);
    expect(t.where(id('straggler'))).toBe('t__yard');
    return t;
  };

  it('says why the company is held, and leads first to the talk: Hob talked off the horse goes home', async () => {
    const broken: string[] = [], t = await held(broken);
    expect(t.gold.map(a => a.command)).toEqual([`${id('talk_hob')}(party,t__hole)`]);
    expect(t.journey.offers('Make Hob think the provost')).toBe(true);
    await played(t, broken, [`Tell Hob no provost comes back`, 'pass']);
    expect([has(t, 'hobTalked'), knows(t, 'hob_home'), knows(t, 'head_mark')]).toEqual([true, true, true]);
    expect(t.journey.holds('state', id('hurdle'), id('open'))).toBe(true);
    expect(t.where(id('straggler'))).toBeUndefined();
    await played(t, broken, 'Up to the yard');
    expect(t.where()).toBe('t__yard');
    expect(broken).toEqual([]);
  }, 10000);

  it('is tricked where the talk fails: Hob over the ridge, the horse heaved off by a roll each failure eases',
    async () => {
    const broken: string[] = [], t = await held(broken);
    await played(t, broken, ['Tell Hob no provost comes back', 'fail']);
    expect([has(t, 'hobDeaf'), t.journey.offers('Tell Hob no provost')]).toEqual([true, false]);
    await played(t, broken, ['Make Hob think the provost', 'pass']);
    expect([has(t, 'hobTricked'), knows(t, 'hob_fled')]).toEqual([true, true]);
    expect(t.journey.holds('state', id('hurdle'), id('pinned'))).toBe(true);
    const dc = () => t.world.number(ModuleWriter.call('toBeat', 'dc_hob_horse'));
    const before = dc();
    await played(t, broken, ['Heave the dead horse off the hurdle', 'fail']);
    expect(dc()).toBeLessThan(before);
    const purse = coin(t);
    await played(t, broken, ['Heave the dead horse off the hurdle', 'pass'], 'Up to the yard');
    // His sack, dropped as he ran: the tassel, and a few coins.
    expect([t.where(), knows(t, 'head_mark'), coin(t)]).toEqual(['t__yard', true, purse + 5]);
    expect(broken).toEqual([]);
  }, 10000);

  it('bought off with the farm\'s crock: Hob goes down the lane with it', async () => {
    const broken: string[] = [], t = await held(broken);
    await played(t, broken, '^Take$', 'Push the farm\'s crock up through the gap');
    expect([has(t, 'hobPaid'), knows(t, 'hob_paid'), knows(t, 'head_mark')]).toEqual([true, true, true]);
    expect(t.journey.holds('state', id('hurdle'), id('open'))).toBe(true);
    expect(t.campaign.world.one('at', id('crock'))).toBeUndefined();
    expect(broken).toEqual([]);
  }, 10000);

  it('met in the yard by the creep, past the dog in its mouth, and fought: Hob sworn to tell the provost', async () => {
    const broken: string[] = [], t = await held(broken);
    await played(t, broken, 'Read the names cut in the roof-post');
    // The first fight is met looking for the way out: the dog stands in the creep's mouth, and it does not open.
    expect(t.journey.offers('To the yard')).toBe(false);
    await fight(t, broken);
    expect(t.journey.holds('routed', id('dog')) || t.journey.holds('yielded', 'party', id('dog'))).toBe(true);
    await played(t, broken, 'To the yard');
    expect(t.where()).toBe('t__yard');
    await fight(t, broken);
    expect(t.journey.holds('routed', id('straggler'))).toBe(true);
    expect([t.journey.holds(id('sworn'), id('straggler'), 'party'), knows(t, 'hob_sworn'), knows(t, 'head_mark')])
      .toEqual([true, true, true]);
    expect(t.where(id('straggler'))).toBeUndefined();
    expect(broken).toEqual([]);
  }, 10000);

  it('lost to in the yard: Hob takes the drummer back over the ridge', async () => {
    const broken: string[] = [], t = await held(broken);
    await played(t, broken, 'Read the names cut in the roof-post');
    await fight(t, broken);
    // As a bout lost in the yard leaves the company (yielded to him), met as it comes up into the yard.
    t.campaign.commitWorld(t.campaign.world.apply([{ kind: 'assert',
      call: ModuleWriter.call('yielded', 'party', id('straggler')) }]));
    t.look();
    await played(t, broken, 'To the yard');
    expect([knows(t, 'hob_took'), t.journey.holds('travelsWith', 't__wat', 'party')]).toEqual([true, false]);
    expect(broken).toEqual([]);
  }, 10000);
});
