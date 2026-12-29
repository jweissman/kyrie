import { beforeEach, describe, expect, it } from 'bun:test';
import type { Operator } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { ChoiceFight } from '../../src/ui/choice-fight';
import { DangerSense } from '../../src/presentation/danger-sense';
import { Guarded } from '../../src/presentation/guarded';
import { SiteRest } from '../../src/presentation/site-rest';
import { WayPast } from '../../src/presentation/way-past';

// A page plays out the fights that something on it turns on, and no others (OR-13133). Every band on the way to eight
// rooms of a site was weighed by each question before the quiet room that the page led to; every room on the way out,
// before the way; and a man on the road whole and both ways, for a row that then said nothing of him.
const wolves = (id: string, at: string) => `Person ${id} "the ${id}" at ${at} { Role "${id}, grey-muzzled".
  Species wolf. Numbers 2. Level 1. Temperament territorial. Lair ${at}. }`;
const works = (quiet = true) => `
  Place town "Hythe" is settlement.
  Place green "the green" is room within town outdoors.
  Place works "the old workings" is site.
  ${[['stair', 'the stair foot'], ['kennel', 'the kennel'], ['midden', 'the midden'], ['hall', 'the hall'],
    ['nook', 'the nook']].map(([id, name]) => `Place ${id} "${name}" is room within works underground.`).join('\n  ')}
  Passage steps "the steps" is stair between green and stair taking 5 minutes.
  Passage gap "the gap" is path between stair and kennel taking 1 minutes.
  Passage hole "the hole" is path between stair and midden taking 1 minutes.
  Passage arch "the arch" is path between stair and hall taking 5 minutes.
  Passage crack "the crack" is path between hall and nook taking 5 minutes.
  ${wolves('hounds', 'kennel')}
  ${wolves('curs', 'midden')}
  ${quiet ? '' : `${wolves('dogs', 'hall')}\n  ${wolves('whelps', 'nook')}`}
  Company party "You" of 2 at green.
  Goal at(party, nook).`;
const party = ['Wenna', 'Thea'].map(name =>
  ({ name, raceId: 'human' as const, classId: 'warrior' as const, outfit: 'own' as const }));
const below = async (quiet?: boolean) => {
  const t = await Tiny.start(works(quiet), { party, seed: 'least', horizon: ['inhabitants', 'probing', 'needs'] });
  await t.perform('go(t__steps,t__stair)');
  DangerSense.forget();
  return t;
};
// What is said, and by how many fights played for it.
const played = <T>(say: () => T): { said: T; fights: number } => {
  const from = DangerSense.played, said = say();
  return { said, fights: DangerSense.played - from };
};

describe('the fights a page has no need of', () => {
  beforeEach(() => { DangerSense.forget(); });
  it('are not played for the rooms nearer than the quiet one that the rest of a site is gone to by', async () => {
    const { campaign } = await below(), at = { campaign };
    expect(played(() => SiteRest.way(at, 't__stair', 't__works'))).toEqual({ said: ['t__hall'], fights: 0 });
    // Asked why it goes round, they are what it goes round, and are weighed.
    expect(Guarded.dreading(campaign, 't__kennel')).toBeDefined();
  });
  it('are not played past the first room open to the company, asked whether anything of a site is left', async () => {
    const quiet = await below(), some = await below(false);
    expect(played(() => SiteRest.any({ campaign: quiet.campaign }, 't__stair', 't__works')))
      .toEqual({ said: true, fights: 0 });
    DangerSense.forget();
    const any = played(() => SiteRest.any({ campaign: some.campaign }, 't__stair', 't__works'));
    expect(any.said).toBe(!!SiteRest.way({ campaign: some.campaign }, 't__stair', 't__works'));
  });
  it('are not played for a band on no way that the company would go by', async () => {
    const { campaign } = await below();
    expect(played(() => WayPast.clear(campaign, 't__stair', id => id === 't__green')))
      .toEqual({ said: ['t__green'], fights: 0 });
  });
  // A hard fight that nobody would likely fall in, for a man on the road whose row had no word of it: 288 fights.
  it('are not reckoned whole for words that say nothing of the fight they could come to', () => {
    const act = { id: 'ask', schema: 'ask' } as unknown as Operator, failing = { band: 'man', now: true }, asked: string[] = [];
    const reckon = (band: string, coming = false) => {
      asked.push(`${band} ${coming}`);
      return { danger: 'grave' as const, text: 'You may well lose to him.' };
    };
    expect([ChoiceFight.of(act, { failing }, reckon, () => false), asked]).toEqual([undefined, []]);
    // Where either way of it asks, struck at or falling on the company, it is said, as the worse of the two.
    expect(ChoiceFight.of(act, { failing }, reckon, (_, coming) => !coming)).toMatchObject({ failed: true, band: 'man' });
    expect(asked).toEqual(['man true', 'man false']);
  });
});
