import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { Tiny } from '../../support/tiny';
import { Grounds } from '../../../src/presentation/grounds';
import { Surfaces } from '../../../src/presentation/surfaces';
import { Undertakings } from '../../../src/presentation/undertakings';

// The first opening (OR-2320; doc/design/direction-2026-11-28-openings.md): shut in under a shrine in a storm, staged
// by a shrine's own Kyr with its roles bound (data/situations/undercroft), on the kernel alone, every glance in the
// strict Atlas grounds (each colour a ground the company has). Its beats, each by act: the dark (one sentence heard,
// nothing drawn the company cannot perceive, a light made by touch); by the light five things, one for each promise,
// the way out gold once its aim is taken up; the companion beside you; the old way through the far wall, out into the
// barrow; and the chain closed in the first loop: the fight there pays and gives the gear's mark, the mark makes the
// undertaking, and the gear set back in the orrery teaches astronomy and shows the Wandering Star coming back.
describe('the undercroft, staged', () => {
  const shrine = (given = '') => `Module t "A shrine in a storm" {
  Place cellar "the undercroft" is room at 0, 0 underground.
  Place shrine "the shrine" is room at 0, 1 indoors.
  Place passage "the long passage" is room at 1, 0 underground.
  Place forecourt "the forecourt" is room at 2, 0 underground.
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
  const start = (given = '', seed = 'tiny') => Tiny.start(shrine(given), { horizon: [], seed });
  const id = (local: string) => `tstorm__${local}`;
  // The aim taken up, as the page's row does (its id the staging's, not the fragment's own).
  const take = (t: Tiny) => { Undertakings.follow(t.campaign, id('shut_in_out')); t.look(); };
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
    // The aim about here offered first, though the life's own errand were held: taken up, it is gold.
    expect(t.glance.acts.find(a => a.choice.startsWith('follow:'))?.choice).toBe(`follow:${id('shut_in_out')}`);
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
    await act('Put your shoulder to the trapdoor');
    expect(t.journey.holds('state', id('trapdoor'), id('pinned'))).toBe(true);
    await act('Read the words scratched on the wall');
    expect(t.gold.map(a => a.command)).toEqual([`go(${id('oldway')},t__passage)`]);
    await act('To the long passage');
    expect([t.where(), acts.length]).toEqual(['t__passage', 5]);
    const coin = t.world.number({ kind: 'call', name: 'quantity', args: ['party', 'gold'] } as never);
    expect(t.gold.map(a => a.command)).toEqual([`attack(${id('brood')})`]);
    await act('Attack');
    expect(t.world.number({ kind: 'call', name: 'quantity', args: ['party', 'gold'] } as never)).toBe(coin + 5);
    expect(t.journey.holds('knows', 'party', id('gear_mark'))).toBe(true);
    expect(t.gold.map(a => a.command)).toEqual([`go(t__on,t__forecourt)`]);
    await act('To the forecourt');
    await act('Take');
    await act('To the long passage');
    await act('To the undercroft');
    expect(t.gold.map(a => a.subject ?? a.command)).toEqual([id('orrery')]);
    await act("Set the brass gear in the orrery's gap");
    expect(t.journey.holds('state', id('orrery'), id('turning'))).toBe(true);
    expect(t.world.test({ kind: 'call', name: 'capable', args: ['party', 'astronomy'] } as never)).toBe(true);
    expect(t.journey.holds('knows', 'party', id('star'))).toBe(true);
    expect(acts.length).toBe(11);
  }, 10000);

  it('draws its storm, its coin and its instrument by the country, the same for the same staging', async () => {
    const name = (t: Tiny, local: string) => t.campaign.module.entities.find(e => e.id === id(local))?.name;
    const forest = await start(), again = await start(), frost = await start('    Given terrain "frost".\n');
    for (const local of ['storm', 'coin', 'orrery']) { expect(name(again, local)).toBe(name(forest, local)!); }
    expect(['the blizzard', 'the ice-storm']).toContain(name(frost, 'storm')!);
    expect(name(frost, 'star')).toBe('the Wandering Star');
  }, 10000);
});
