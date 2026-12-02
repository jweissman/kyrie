import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { Tiny } from '../../support/tiny';
import { Grounds } from '../../../src/presentation/grounds';
import { Surfaces } from '../../../src/presentation/surfaces';
import { Undertakings } from '../../../src/presentation/undertakings';

// The third opening (OR-2310; doc/design/direction-2026-11-28-openings.md): fallen into a ravine in the ruined
// arcology, staged by a ruin's own Kyr with its roles bound (data/situations/ravine), on the kernel alone, every glance
// in the strict Atlas grounds. Its beats, each by act: the dark (one sentence heard, nothing drawn the company cannot
// perceive, a light made by touch); by the light five things, one for each promise, the way out gold once its aim is
// taken up; the one who fell with you, hurt, beside you; the service ladder behind the wheel, up into the House's
// engine gallery; and the chain closed in the first loop: the pack-rat nesting there fought pays and gives the
// wheel's mark, the mark makes the undertaking, and the governor set back in the wheel teaches mathematics and shows
// what the House is counting toward.
describe('the ravine, staged', () => {
  const ruin = (given = '') => `Module t "A ruin the ground gave way in" {
  Place floor "the foot of the cut" is room at 0, 0 underground.
  Place gallery "the engine gallery" is room at 0, 1 underground.
  Place landing "the landing" is room at 0, 2 outdoors.
  Initially Assert unlit(floor).
  Company party "You" of 1 at floor.
  Person mab "Mab" nowhere { Role "a salvager who fell with you". Pronouns she. Peaceable. Ancestry human. Calling thief. }
  Stage fall "the day the ground gave way" of ravine at floor {
    deep bound to gallery.
    further bound to landing.
    fellow bound to mab.
${given}  }
}`;
  const start = (given = '', seed = 'tiny') => Tiny.start(ruin(given), { horizon: [], seed });
  const id = (local: string) => `tfall__${local}`;
  // The aim taken up, as the page's row does (its id the staging's, not the fragment's own).
  const take = (t: Tiny) => { Undertakings.follow(t.campaign, id('fallen_out')); t.look(); };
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
    expect(t.glance.acts.find(a => a.choice.startsWith('follow:'))?.choice).toBe(`follow:${id('fallen_out')}`);
  }, 10000);
  // Failing (OR-6802): the cave spider fells a lone company about one fight in twenty (31 of 600 on the dice keyed by
  // who draws them, 28 of 600 on the old stream), so the reckoning calls it mortal whenever its trials see it (here,
  // on the keyed dice; the old stream's fifteen had not), and a band in the room that could end the one who plays
  // withholds the aim's gold (Guarded): the opening's way out is led nowhere.
  it.failing('by the light, the way out gold once taken up (OR-6802)', async () => {
    const t = await lighted();
    take(t);
    expect(t.gold.length).toBe(1);
    expect(['talk_to(t__mab)', 'search(t__floor)']).toContain(t.gold[0]!.command!);
    await t.play('Ask Mab to join');
    expect(t.gold.length).toBe(1);
  }, 10000);

  it('climbs out by the service ladder, and closes the chain: a fight that pays and marks, the governor back, the count', async () => {
    const t = await start();
    const acts: string[] = [];
    const act = async (step: string) => { acts.push(step); await t.play(step); };
    await act('Feel through the scree for the lantern');
    take(t);
    await act('Ask Mab to join');
    expect(t.world.test({ kind: 'call', name: 'travelsWith', args: ['t__mab', 'party'] } as never)).toBe(true);
    await act('Try the climb up the cut wall');
    expect(t.journey.holds('state', id('cut'), id('tried'))).toBe(true);
    await act('Read the numbers painted on the cut wall');
    expect(t.gold.map(a => a.command)).toEqual([`go(${id('ladder')},t__gallery)`]);
    await act('To the engine gallery');
    expect([t.where(), acts.length]).toEqual(['t__gallery', 5]);
    const coin = t.world.number({ kind: 'call', name: 'quantity', args: ['party', 'gold'] } as never);
    expect(t.gold.map(a => a.command)).toEqual([`attack(${id('tender')})`]);
    await act('Attack');
    expect(t.world.number({ kind: 'call', name: 'quantity', args: ['party', 'gold'] } as never)).toBe(coin + 5);
    expect(t.journey.holds('knows', 'party', id('wheel_mark'))).toBe(true);
    expect(t.gold.map(a => a.command)).toEqual([`go(${id('stair')},t__landing)`]);
    await act('To the landing');
    await act('Take');
    await act('To the engine gallery');
    await act('To the foot of the cut');
    expect(t.gold.map(a => a.subject ?? a.command)).toEqual([id('wheel')]);
    await act("Set the governor in the wheel's hub");
    expect(t.journey.holds('state', id('wheel'), id('true_count'))).toBe(true);
    expect(t.world.test({ kind: 'call', name: 'capable', args: ['party', 'mathematics'] } as never)).toBe(true);
    expect(t.journey.holds('knows', 'party', id('count'))).toBe(true);
    expect(acts.length).toBe(11);
  }, 10000);

  it('draws its water, its purse and what the count runs to by the country, the same for the same staging', async () => {
    const name = (t: Tiny, local: string) => t.campaign.module.entities.find(e => e.id === id(local))?.name;
    const marsh = await start(), again = await start(), frost = await start('    Given terrain "frost".\n');
    for (const local of ['water', 'purse', 'count']) { expect(name(again, local)).toBe(name(marsh, local)!); }
    expect(['the meltwater', 'the ice-water']).toContain(name(frost, 'water')!);
    expect(['the Last Number', 'the Count of the Long Night']).toContain(name(frost, 'count')!);
  }, 10000);
});
