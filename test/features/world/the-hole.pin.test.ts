import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { Tiny } from '../../support/tiny';
import { Grounds } from '../../../src/presentation/grounds';
import { Surfaces } from '../../../src/presentation/surfaces';
import { Undertakings } from '../../../src/presentation/undertakings';
import { ModuleWriter } from 'kyr-lang';

// The second opening (OR-2310; doc/design/direction-2026-11-28-openings.md): "it began the morning an army appeared on
// the hills", hiding in a farm's hole as the army rushes over, staged by a farm's own Kyr with its roles bound
// (data/situations/hole), on the kernel alone, every glance in the strict Atlas grounds. Its beats, each by act: the
// dark (one sentence heard, nothing drawn the company cannot perceive, a light let in through the hurdle); by the
// light five things, one for each promise, the way out gold once its aim is taken up; the drummer beside you; the
// creep the dog came in by, out into the burned farm; and the chain closed in the first loop: the straggler there
// pays and gives the standard's tassel, the tassel makes the undertaking, and the standard's head set back on its
// staff teaches wayfinding and shows where the army is going.
describe('the hole, staged', () => {
  const farm = (given = '') => `Module t "A farm the army came over" {
  Place hole "the hole" is room at 0, 0 underground.
  Place yard "the yard" is room at 1, 0 outdoors.
  Place ridge "the ridge road" is room at 2, 0 outdoors.
  Initially Assert unlit(hole).
  Company party "You" of 1 at hole.
  Person wat "Wat" nowhere { Role "a drummer run from the army". Pronouns he. Peaceable. Ancestry human. Calling thief. }
  Stage army "the morning of the army" of hole at hole {
    farm bound to yard.
    road bound to ridge.
    fellow bound to wat.
${given}  }
}`;
  const start = (given = '', seed = 'tiny') => Tiny.start(farm(given), { horizon: [], seed });
  const id = (local: string) => `tarmy__${local}`;
  // The aim taken up, as the page's row does (its id the staging's, not the fragment's own).
  const take = (t: Tiny) => { Undertakings.follow(t.campaign, id('hidden_out')); t.look(); };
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
    expect(t.glance.acts.find(a => a.choice.startsWith('follow:'))?.choice).toBe(`follow:${id('hidden_out')}`);
    take(t);
    expect(t.gold.length).toBe(1);
    expect(['talk_to(t__wat)', 'search(t__hole)']).toContain(t.gold[0]!.command!);
    await t.play('Ask Wat to join');
    expect(t.gold.length).toBe(1);
  }, 10000);

  it('goes out by the creep, and closes the chain: a fight that pays and marks, the head back, the old roads', async () => {
    const t = await start();
    const acts: string[] = [];
    const act = async (step: string) => { acts.push(step); await t.play(step); };
    await act('Put your eye to the gap in the hurdle');
    take(t);
    await act('Ask Wat to join');
    expect(t.world.test({ kind: 'call', name: 'travelsWith', args: ['t__wat', 'party'] } as never)).toBe(true);
    await act('Put your shoulder to the hurdle');
    expect(t.journey.holds('state', id('hurdle'), id('pinned'))).toBe(true);
    await act('Read the names cut in the roof-post');
    expect(t.gold.map(a => a.command)).toEqual([`go(${id('creep')},t__yard)`]);
    await act('To the yard');
    expect([t.where(), acts.length]).toEqual(['t__yard', 5]);
    const coin = t.world.number({ kind: 'call', name: 'quantity', args: ['party', 'gold'] } as never);
    // Words or blows: the straggler can be asked to let you by (the gold's first), or fought, which pays; or, where
    // the reckoning's trials see the fight fell the warrior (his spear did once in eighteen, OR-2660; on the dice keyed
    // by who draws them, OR-6302, it does so here), the drummer's sure words are led first (OR-2661).
    expect([`attack(${id('straggler')})`, `talk_round(${id('straggler')})`, 'tarmy__fellow_hails(party,t__yard)'])
      .toContain(t.gold[0]!.command!);
    await act('Attack');
    expect(t.world.number({ kind: 'call', name: 'quantity', args: ['party', 'gold'] } as never)).toBe(coin + 5);
    expect(t.journey.holds('knows', 'party', id('head_mark'))).toBe(true);
    expect(t.gold.map(a => a.command)).toEqual([`go(${id('ruts')},t__ridge)`]);
    await act('To the ridge road');
    await act('Take');
    await act('To the yard');
    await act('To the hole');
    expect(t.gold.map(a => a.subject ?? a.command)).toEqual([id('standard')]);
    await act("Set the bronze hand back on the standard's staff");
    expect(t.journey.holds('state', id('standard'), id('raised'))).toBe(true);
    expect(t.world.test({ kind: 'call', name: 'capable', args: ['party', 'wayfinding'] } as never)).toBe(true);
    expect(t.journey.holds('knows', 'party', id('beyond'))).toBe(true);
    expect(acts.length).toBe(11);
  }, 10000);

  it('leads a mage past the straggler by the drummer, who knows him, where the fight could fell her', async () => {
    const t = await Tiny.start(farm(), { horizon: [], seed: 'tiny',
      party: [{ name: 'Odo', raceId: 'human', classId: 'mage' }] });
    await t.play('Put your eye to the gap in the hurdle');
    take(t);
    await t.play('Ask Wat to join');
    await t.play('Search here');
    await t.play('To the yard');
    // Neither the fight nor words at an even chance are led where the fight could end the one who plays (OR-2091):
    // the drummer's are sure, and first (OR-2661).
    expect(t.glance.acts[0]?.label).toBe('Let Wat speak to the straggler');
    expect(t.glance.acts.map(a => a.command)).not.toContain(`attack(${id('straggler')})`);
    await t.play('Let Wat speak to the straggler');
    expect(t.journey.holds('knows', 'party', id('head_mark'))).toBe(true);
    expect(t.gold.map(a => a.command)).toEqual([`go(${id('ruts')},t__ridge)`]);
  }, 10000);

  it('talked round, the straggler gives up the tassel and where the head went, without the coins', async () => {
    const t = await start();
    await t.play('Put your eye to the gap in the hurdle');
    take(t);
    await t.play('Ask Wat to join');
    await t.play('Search here');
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
