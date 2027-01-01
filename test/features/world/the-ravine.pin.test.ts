import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { Tiny } from '../../support/tiny';
import { Grounds } from '../../../src/presentation/grounds';
import { Surfaces } from '../../../src/presentation/surfaces';
import { Pursuit } from '../../../src/session/pursuit';
import { ModuleWriter } from 'kyr-lang';
import { GoldBreach } from '../../support/gold-breach';

// The third opening (OR-2310; doc/design/direction-2026-11-28-openings.md (archived: docs-prune-2026-12-28)): fallen
// into a ravine in the ruined
// arcology, staged by a ruin's own Kyr with its roles bound (data/situations/ravine), on the kernel alone, every glance
// in the strict Atlas grounds. Its beats, each by act: the dark (one sentence heard, nothing drawn the company cannot
// perceive, a light made by touch); by the light five things, one for each promise, the way out gold once its aim is
// taken up; the one who fell with you, hurt, beside you; the service ladder behind the wheel, up into the House's
// engine gallery; and the chain closed in the first loop: the pack-rat nesting there fought pays and gives the
// wheel's mark, the mark makes the undertaking, and the governor set back in the wheel teaches mathematics and shows
// what the House is counting toward.
describe('the ravine, staged', () => {
  const ruin = (given = '') => `Module t "A ruin the ground gave way in" {
  Place floor "the foot of the cut" is room underground.
  Place gallery "the engine gallery" is room underground.
  Place landing "the landing" is room outdoors.
  Initially Assert unlit(floor).
  Company party "You" of 1 at floor.
  Person mab "Mab" nowhere { Role "a salvager who fell with you". Pronouns she. Peaceable. Ancestry human. Calling thief. }
  Stage fall "the day the ground gave way" of ravine at floor {
    deep bound to gallery.
    further bound to landing.
    fellow bound to mab.
${given}  }
}`;
  const start = (given = '', seed = 'tiny') => Tiny.start(ruin(given), { horizon: ['conflict'], seed });
  const id = (local: string) => `tfall__${local}`;
  // The aim taken up, as the page's row does (its id the staging's, not the fragment's own).
  const take = (t: Tiny) => { Pursuit.follow(t.campaign, id('fallen_out')); t.look(); };
  const lighted = async () => { const t = await start(); await t.play('Feel through the scree for the lantern'); return t; };
  const aspects = (t: Tiny) => new Set([...t.glance.acts, ...t.glance.offer?.rest ?? []].flatMap(a => a.aspects));
  beforeAll(() => { Grounds.mode = 'strict'; });
  afterAll(() => { Grounds.mode = 'production'; });

  it('begins in the dark: one sentence heard, nothing drawn it cannot perceive, a light made by touch', async () => {
    const t = await start();
    const g = t.glance, told = [g.sight?.text, g.life?.text, g.contents?.text].filter((x): x is string => !!x);
    expect(t.screen.dark).toBe(true);
    // The one sentence heard, alone: not "It is pitch dark" over it (OR-2310's note on the undercroft).
    expect(told).toEqual([expect.stringMatching(/^Somewhere below the fen-water drips.*Mab.*iron knock/)]);
    // Three acts by the senses at most: a light carried, lit, and the scree felt through.
    expect(g.acts.length).toBeLessThanOrEqual(3);
    expect(g.acts.every(a => /: light a|scree for the lantern/.test(a.label))).toBe(true);
    expect(g.acts.map(a => a.label)).toContain('Feel through the scree for the lantern');
    expect(t.screen.people.map(p => p.id)).toEqual([]);
    expect(Surfaces.rail(t.screen).lenses).toEqual([]);
    await t.play('Feel through the scree for the lantern');
    expect(t.screen.dark).toBeFalsy();
  }, 10000);

  it('by the light holds five things, one for each promise, each grounded', async () => {
    const t = await lighted();
    const lit = aspects(t);
    for (const a of ['danger', 'payoff', 'knowledge', 'wonder'] as const) { expect(lit.has(a)).toBe(true); }
    const rows = [...t.glance.acts, ...t.glance.offer?.rest ?? []];
    expect(rows.find(r => r.aspects.includes('danger'))?.command).toBe(`attack(${id('spider')})`);
    expect(rows.find(r => r.aspects.includes('payoff'))?.command).toContain(id('purse'));
    expect(rows.find(r => r.aspects.includes('knowledge'))?.command).toContain(id('numbers'));
    expect(rows.find(r => r.aspects.includes('wonder'))?.command).toContain(id('wheel'));
    // The way out is led with as the act it waits on, which takes the aim up as it is done (OR-14233).
    const out = t.glance.acts.find(a => a.aim === id('fallen_out'));
    expect(['talk_to(t__mab)', 'search(t__floor)']).toContain(out!.command!);
  }, 10000);
  // The cave spider fells a lone company about one fight in twenty (31 of 600 on the dice keyed by who draws them),
  // under the one in eight the reckoning calls a fight that could end you (ReckonSample, OR-6803): mortal whenever its
  // six had seen one, it withheld the opening's gold (Guarded) until they were read for their share.
  it('by the light, the way out gold once taken up', async () => {
    const t = await lighted();
    take(t);
    expect(t.gold.length).toBe(1);
    expect(['talk_to(t__mab)', 'search(t__floor)']).toContain(t.gold[0]!.command!);
    await t.play('Ask Mab to join');
    expect(t.gold.length).toBe(1);
  }, 10000);

  it('leads from a search to the spider and the ladder without denying the way', async () => {
    const t = await lighted();
    take(t);
    await t.play('Ask Mab to join');
    const offered = [...t.glance.offer!.primary, ...t.glance.offer!.rest];
    expect(offered.find(o => o.label === 'Search here')?.marks.filter(m => m.kind === 'warned'))
      .toEqual([{ kind: 'warned', said: 'Mind the cave spider.' }]);
    await t.play('Search');
    expect(t.glance.continuance).toEqual({ kind: 'step', witness: id('spider') + '/0:Attack' });
    for (let n = 0; n < 12 && t.journey.offers('Attack'); n++) { await t.play('Attack'); }
    expect(t.glance.continuance).toEqual({ kind: 'step', witness: 'exit:t__gallery' });
  });
  it('climbs out by the service ladder, and closes the chain: a fight that pays and marks, the governor back, the count', async () => {
    const t = await start();
    const acts: string[] = [];
    const act = async (step: string) => { acts.push(step); await t.play(step); };
    await act('Feel through the scree for the lantern');
    take(t);
    await act('Ask Mab to join');
    expect(t.world.test({ kind: 'call', name: 'travelsWith', args: ['t__mab', 'party'] } as never)).toBe(true);
    await act('Read the numbers painted on the cut wall');
    // The ladder found, the spider sits on its foot: the first fight, met looking for the way out (OR-8801).
    expect(t.gold.map(a => a.command)).toEqual([`attack(${id('spider')})`]);
    for (let n = 0; n < 12 && t.journey.offers('Attack'); n++) { await act('Attack'); }
    expect(t.gold.map(a => a.command)).toEqual([`go(${id('ladder')},t__gallery)`]);
    await act('To the engine gallery');
    expect(t.where()).toBe('t__gallery');
    const coin = t.world.number({ kind: 'call', name: 'quantity', args: ['party', 'gold'] } as never);
    expect(t.gold.map(a => a.command)).toEqual([`attack(${id('tender')})`]);
    await act('Attack');
    expect(t.world.number({ kind: 'call', name: 'quantity', args: ['party', 'gold'] } as never)).toBe(coin + 5);
    expect(t.journey.holds('knows', 'party', id('wheel_mark'))).toBe(true);
    expect(t.gold.map(a => a.command)).toEqual([`go(${id('stair')},t__landing)`]);
    await act('To the landing');
    await act('^Take$');
    await act('To the engine gallery');
    await act('To the foot of the cut');
    expect(t.gold.map(a => a.subject ?? a.command)).toEqual([id('wheel')]);
    await act("Set the governor in the wheel's hub");
    expect(t.journey.holds('state', id('wheel'), id('true_count'))).toBe(true);
    expect(t.world.test({ kind: 'call', name: 'capable', args: ['party', 'mathematics'] } as never)).toBe(true);
    expect(t.journey.holds('knows', 'party', id('count'))).toBe(true);
    expect(acts.length).toBeLessThanOrEqual(12);
  }, 10000);

  it('draws its water, its purse and what the count runs to by the country, the same for the same staging', async () => {
    const name = (t: Tiny, local: string) => t.campaign.module.entities.find(e => e.id === id(local))?.name;
    const marsh = await start(), again = await start(), frost = await start('    Given terrain "frost".\n');
    for (const local of ['water', 'purse', 'count']) { expect(name(again, local)).toBe(name(marsh, local)!); }
    expect(['the meltwater', 'the ice-water']).toContain(name(frost, 'water')!);
    expect(['the Last Number', 'the Count of the Long Night']).toContain(name(frost, 'count')!);
  }, 10000);
});

// The ravine's knot (the owner, 19 December, OR-8801, to the oubliette's standard, OR-8733): why the company is held is
// a fact said as the cut is tried (Teague, the salvager's partner, at the lip with the rope, for the House's copper);
// Teague resolved four ways, each a contested act or a price, each a change the world keeps: talked down (he lets the
// rope down and goes home), bought off with the purse from the scree (he goes with it), tricked off the lip (the rope
// left at the top, the cut climbed by a roll each failure eases), or met at the top by the service ladder, past the
// spider on its foot (the first fight, met looking for the way out), and fought (sworn to have the copper yet); won,
// he takes it. At every move the gold keeps its contract (GoldBreach).
describe("the ravine's knot", () => {
  const ruin = `Module t "A ruin the ground gave way in" {
  Place floor "the foot of the cut" is room underground.
  Place gallery "the engine gallery" is room underground.
  Place landing "the lip" is room outdoors.
  Initially Assert unlit(floor).
  Company party "You" of 1 at floor.
  Person mab "Mab" nowhere { Role "a salvager who fell with you". Pronouns she. Peaceable. Ancestry human. Calling thief. }
  Stage fall "the day the ground gave way" of ravine at floor {
    deep bound to gallery.
    further bound to landing.
    fellow bound to mab.
  }
}`;
  const id = (local: string) => `tfall__${local}`;
  const has = (t: Tiny, flag: string) => t.journey.holds(id(flag), 'party');
  const knows = (t: Tiny, fact: string) => t.journey.holds('knows', 'party', id(fact));
  const roped = (t: Tiny) => t.journey.holds('state', id('cut'), id('roped'));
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
  // Lit, the salvager kept by you, the cut tried: Teague heard at the lip, and why the company is held known.
  const held = async (broken: string[]) => {
    const t = await Tiny.start(ruin, { horizon: ['conflict'], seed: 'tiny' });
    await played(t, broken, 'Feel through the scree for the lantern');
    Pursuit.follow(t.campaign, id('fallen_out'));
    t.look();
    await played(t, broken, 'Ask Mab to join', 'Try the climb up the cut wall');
    expect(knows(t, 'held')).toBe(true);
    expect(t.where(id('teague'))).toBe('t__landing');
    return t;
  };

  it('says why the company is held, and leads first to the talk: Teague talked down lets the rope down', async () => {
    const broken: string[] = [], t = await held(broken);
    expect(t.gold.map(a => a.command)).toEqual([`${id('talk_teague')}(party,t__floor)`]);
    expect(t.journey.offers('Shout up to Teague')).toBe(true);
    await played(t, broken, ['Tell Teague the copper', 'pass']);
    expect([has(t, 'teagueTalked'), knows(t, 'teague_home'), roped(t)]).toEqual([true, true, true]);
    expect(t.where(id('teague'))).toBeUndefined();
    await played(t, broken, 'Up to the lip');
    expect(t.where()).toBe('t__landing');
    expect(broken).toEqual([]);
  }, 10000);

  it('is tricked where the talk fails: Teague off the lip, the cut climbed by a roll each failure eases', async () => {
    const broken: string[] = [], t = await held(broken);
    await played(t, broken, ['Tell Teague the copper', 'fail']);
    expect([has(t, 'teagueDeaf'), t.journey.offers('Tell Teague the copper')]).toEqual([true, false]);
    await played(t, broken, ['Shout up to Teague', 'pass']);
    expect([has(t, 'teagueTricked'), knows(t, 'teague_fled'), roped(t)]).toEqual([true, true, false]);
    const dc = () => t.world.number(ModuleWriter.call('toBeat', 'dc_cut'));
    const before = dc();
    await played(t, broken, ['Climb the rotten wall', 'fail']);
    expect(dc()).toBeLessThan(before);
    await played(t, broken, ['Climb the rotten wall', 'pass'], 'Up to the lip');
    expect(t.where()).toBe('t__landing');
    expect(broken).toEqual([]);
  }, 10000);

  it('bought off with the purse from the scree: Teague goes with it', async () => {
    const broken: string[] = [], t = await held(broken);
    await played(t, broken, '^Take$', 'Throw the purse from the scree up to Teague');
    expect([has(t, 'teaguePaid'), knows(t, 'teague_paid'), roped(t)]).toEqual([true, true, true]);
    expect(t.campaign.world.one('at', id('purse'))).toBeUndefined();
    expect(broken).toEqual([]);
  }, 10000);

  it('met at the top by the ladder, past the spider on its foot, and fought: Teague sworn to have the copper yet',
    async () => {
      const broken: string[] = [], t = await held(broken);
      await played(t, broken, 'Read the numbers painted on the cut wall');
      // The first fight is met looking for the way out: the spider sits on the ladder's foot, and it does not open.
      expect(t.journey.offers('To the engine gallery')).toBe(false);
      await fight(t, broken);
      await played(t, broken, 'To the engine gallery');
      expect(t.where()).toBe('t__gallery');
      await fight(t, broken);
      await played(t, broken, 'To the lip');
      await fight(t, broken);
      expect(t.journey.holds('routed', id('teague'))).toBe(true);
      expect([t.journey.holds(id('sworn'), id('teague'), 'party'), knows(t, 'teague_sworn'), roped(t)])
        .toEqual([true, true, true]);
      expect(t.where(id('teague'))).toBeUndefined();
      expect(broken).toEqual([]);
    }, 10000);
});
