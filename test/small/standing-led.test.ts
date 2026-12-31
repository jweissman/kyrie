import { describe, expect, it } from 'bun:test';
import { StandingAhead } from '../../src/campaign/standing-ahead';
import { DangerSense } from '../../src/presentation/danger-sense';
import { Guarded } from '../../src/presentation/guarded';
import { LedUnchosen } from '../../src/presentation/led-unchosen';
import { LedPages } from '../../src/presentation/led-pages';
import { ReckonedAhead } from '../../src/presentation/reckoned-ahead';
import { Stood } from '../support/stood';
import { Tiny } from '../support/tiny';

// The time an act takes left the company another on the page after it, though the act did nothing to them, and every
// band was weighed again there: two hours waited in which a ward and a candle went out, 552 fights and 774, and a road
// at the end of which the monk was weary, 330 (OR-13222). The host plays them while the page before is read, by the
// time of the act that page leads with and by the dice it will throw.
describe('the bands about a company, once the time of an act has left it otherwise', () => {
  it('are weighed by fights played before the hour their ward runs out in', () =>
    Stood.same(/^t__mend/, { under: 'mage_armored', led: true }), 20_000);
  it('are weighed by fights played before the hour their light burns out in', () =>
    Stood.same(/^t__mend/, { under: 'torchlit', dark: true, led: true }), 20_000);
  it('are weighed by fights played before the hour they grow weary in, though the page led with nothing for it', () =>
    Stood.same(/^t__mend/, { awake: 105 }), 20_000);
  // A cure guessed at by other dice than its own was 792 fights played for nobody.
  it('are weighed by fights played before a cure, by what it will mend', () =>
    Stood.same(/^field_spell\(.*cure/, { calling: 'cleric', hp: 2, led: true }), 20_000);
  // The band a step past where a road ends is asked of first there, and no page before it need have asked: at the foot
  // of a howe, whether to lead on up to its watchers had taken 192 fights (OR-13454).
  it('are weighed before the place the page leads to is come to, where they are about that place alone', async () => {
    const t = await Tiny.start(`${['green', 'lane', 'field', 'mound', 'lookout'].map(id =>
      `Place ${id} "the ${id}" is room outdoors.`).join('\n')}
      Passage gate "the gate" is path between green and lane. Passage stile "the stile" is path between lane and field.
      Passage track "the track" is path between field and mound. Passage steep "the steep" is path between mound and lookout.
      Person pack "the pack" at lookout { Role "a pack". Species wolf. Numbers 1. Temperament savage. Lair lookout. }
      Company party "You" of 2 at mound. Goal false.`,
    { party: ['Wynn', 'Thea'].map(name => ({ name, raceId: 'human', classId: 'warrior' })), seed: 'b',
      horizon: ['inhabitants'] });
    for (const way of ['track,field', 'stile,lane', 'gate,green']) { await t.perform(`go(t__${way.replace(',', ',t__')})`); }
    const { campaign } = t;
    LedPages.keep(campaign, { four: LedUnchosen.page(campaign, 't__green', [{ choice: 'to:t__mound' }], []) });
    DangerSense.forget();
    // The player reads for as long as there is anything to reckon.
    Array.from(ReckonedAhead.steps(campaign, (at, of) => StandingAhead.of(at, of)));
    const read = DangerSense.played, asked = () => { Guarded.hostile(campaign, 't__lookout'); return DangerSense.played - read; };
    expect(asked()).toBe(0);
    // Nothing kept, it is asked of them there by fights.
    DangerSense.forget();
    expect(asked()).toBeGreaterThan(0);
  }, 20_000);
  // The conger that is in the gate-well from nine at night: its fight had been played out, 102 times over, in the turn
  // that searched the room above it (the night of 30 December; OR-13667).
  it('are weighed before the hour that brings one of them a step from the company, where the page offers to wait it', async () => {
    const t = await Tiny.start(`Place loft "the loft" is room outdoors. Place yard "the yard" is room outdoors.
      Passage ladder "the ladder" is path between loft and yard.
      Person pack "the pack" nowhere { Role "a pack". Species wolf. Numbers 1. Temperament savage. }
      Rule prowls when not at(pack, yard) and watch(clock) >= 2 { Assert at(pack, yard). }
      Company party "You" of 2 at loft. Goal false.`,
    { party: ['Wynn', 'Thea'].map(name => ({ name, raceId: 'human', classId: 'warrior' })), seed: 'b',
      horizon: ['inhabitants'] });
    const { campaign } = t;
    expect(DangerSense.near(campaign)).toEqual([]);
    DangerSense.forget();
    Array.from(ReckonedAhead.steps(campaign, (at, of) => StandingAhead.of(at, of)));
    await t.perform('wait_hour');
    expect(DangerSense.near(campaign)).toEqual(['t__pack']);
    const read = DangerSense.played;
    expect(DangerSense.reckon(campaign, 't__pack')).toBeDefined();
    expect(DangerSense.played - read).toBe(0);
  }, 20_000);
});
