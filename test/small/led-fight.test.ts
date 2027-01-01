import { describe, expect, it } from 'bun:test';
import { AimMeanwhile } from '../../src/presentation/aim-meanwhile';
import { DangerSense } from '../../src/presentation/danger-sense';
import { Guarded } from '../../src/presentation/guarded';
import { LedFight } from '../../src/presentation/led-fight';
import { ChoiceList } from '../../src/presentation/choice-list';
import { Marks } from '../../src/presentation/marks';
import { DeepSounds } from '../../src/world/deep/deep-sounds';
import { Tiny } from '../support/tiny';

// Which fights the page leads into, one rule read of the same reckoning as its words (OR-13047; DR-397, OR-11133).
const pair = [{ name: 'Sib', raceId: 'human' as const, classId: 'mage' as const },
  { name: 'Car', raceId: 'human' as const, classId: 'warrior' as const }];
const adit = (of: string, more = '', n = 2) => `
  Place holm "Holm" is settlement. Place green "the green" is room within holm outdoors.
  Place workings "the workings" is site.
  Place mouth "the adit mouth" is room within workings outdoors.
  Place adit "the adit" is room within workings underground.
  Place hall "the low hall" is room within workings underground.
  Passage track "the track" is path between green and mouth taking 10 minutes.
  Passage way_in "the way in" is path between mouth and adit.
  Passage arch "the arch" is path between adit and hall.
  Person band "the band" at hall { Role "a band". Species ${of}. Temperament territorial. Lair hall. }
  Initially Assert drawable(band).
${DeepSounds.beside({ id: 'band', room: 'hall', temperament: 'territorial' }, ['adit']).join('\n')}
  Objective find when not been(party, hall) toward hall "Go in to {hall}.".
  Company party "You" of ${n} at green.
  ${more}
  Goal false.`;
const at = async (kyr: string, party: readonly object[] = pair) => {
  const t = await Tiny.start(kyr, { horizon: ['conflict', 'inhabitants', 'probing', 'services'], party: party as never });
  t.follow('find');
  for (const way of ['go(t__track,t__mouth)', 'go(t__way_in,t__adit)']) { await t.perform(way); }
  const row = Marks.on(t.screen, [ChoiceList.ways(t.screen.exits)])[0]!.choices
    .flatMap(c => [c, ...c.children ?? []]).find(c => c.command === 'go(t__arch,t__hall)')!;
  return { t, row };
};
const two = 'goblin. Level 1. Numbers 2', gold = (t: Tiny) => t.gold.map(a => a.label);
const hob = `Person hob "Hob" at green { Role "a hired hand". Ancestry human. Calling warrior. Peaceable. Pronouns he. }
  Entity named: fact "Holm keeps a green, where hands are hired.". Initially Assert established(named).
  Initially Assert knows(party, named). Initially Assert leadsTo(named, green). Initially Assert willing(hob, party).
  Initially Set hire(hob) to 0.`;
const store = `Place store "the store" is room within workings underground.
  Passage sill "the sill" is path between adit and store.`;
describe('the fights the page leads into', () => {
  it('are read of the odds the words are: never one that may be lost, last one the leader may well fall in', () => {
    const hard = (odds: readonly [number, number], more = {}) => ({ danger: 'hard' as const, odds, ...more });
    const kept = (r: Parameters<typeof LedFight.kept>[0]) => [LedFight.kept(r, false), LedFight.kept(r, true)];
    expect(kept({ danger: 'deadly' })).toEqual(['never', 'never']);
    expect(kept({ danger: 'grave' })).toEqual(['never', 'never']);
    expect(kept(hard([0.5, 0.75], { mortal: true }))).toEqual(['never', 'never']);
    expect(kept(hard([0.75, 1], { mortal: true, apt: true }))).toEqual(['last', 'never']);
    expect(kept(hard([0.75, 1], { mortal: true }))).toEqual([undefined, 'never']);
    expect(kept(hard([0.75, 1]))).toEqual([undefined, undefined]);
    expect(kept({ danger: 'fair' })).toEqual([undefined, undefined]);
    // A company's by the few fights the lead reads it by, whatever all of them say (OR-13144).
    expect(kept(hard([0.6, 0.75], { never: false }))).toEqual(['last', 'never']);
    expect(kept(hard([0.75, 1], { never: true }))).toEqual(['never', undefined]);
  });
  it('are the same by the row that goes in as by the reckoning rooms are weighed by, and gold for neither', async () => {
    const read: Record<string, unknown> = {};
    for (const band of ['bear. Numbers 3', two, 'rat. Level 1']) {
      const { t, row } = await at(adit(band));
      read[band] = [DangerSense.shuns(t.campaign, 't__band'), LedFight.of({ marks: row.marks ?? [] }),
        gold(t).includes('To the low hall')];
    }
    expect(read).toEqual({ 'bear. Numbers 3': [true, 'never', false], [two]: [false, 'last', false],
      'rat. Level 1': [false, undefined, true] });
  }, 60000);
  it('give way to more hands, or to a room not yet seen, where the leader may well fall', async () => {
    const said = 'The way on, to the low hall, goes into a fight you may not come out of: more hands, or more seasoning, first.';
    const hand = (await at(adit(two, hob))).t;
    expect([gold(hand), hand.glance.continuance?.said]).toEqual([['Out to the green'], `${said} Hob, at the green, might come along.`]);
    // Nor straight back in from the next place, the hand still to be had.
    await hand.perform('go(t__way_in,t__mouth)');
    expect(gold(hand)).toEqual(['Enter Holm']);
    const { t } = await at(adit(two, store));
    expect([gold(t), t.glance.continuance?.said])
      .toEqual([['To the store'], `${said} There is more of the workings to be seen first.`]);
    // With that seen, the way on is led after all, at a risk, plain; never refused, and never nothing.
    await t.perform('go(t__sill,t__store)');
    expect(gold(t)).toEqual(['To the adit']);
    await t.perform('go(t__sill,t__adit)');
    expect([gold(t), t.glance.acts.map(a => a.label), t.glance.continuance?.said])
      .toEqual([[], ['To the low hall'], 'Your aim\'s way on is to the low hall, at a risk.']);
  }, 60000);
  it('are never one the company may well lose, and the page says what keeps the aim, and where to look', async () => {
    const { t } = await at(adit('bear. Numbers 3'));
    expect(t.glance.acts.filter(a => a.label === 'To the low hall')).toEqual([]);
    expect([gold(t), t.glance.continuance?.said]).toEqual([['Out to the green'],
      'What is left of the workings lies past more than the company can take as it stands: more hands, or more seasoning, '
        + 'first. Look for either at Holm.']);
  }, 60000);
  // Shut under the mill, Aud was told of a hand at the edge of the woods, and the one act there was had no row.
  it('are given up for nobody only named, with no row toward them, and are for whatever is led or looked for', async () => {
    const { t } = await at(adit('bear. Numbers 3', hob)), said = 'More hands first.', step = { choice: 'kell' };
    const aim = { campaign: t.campaign, screen: t.screen, here: 't__adit' } as never;
    const gives = (after: string, kind = 'frontier') => AimMeanwhile.elsewhere(aim, { told: { acts: [], continuance: {
      kind: 'frontier', said } }, instead: { acts: [], continuance: { kind, said: `${said}${after}` } }, step } as never);
    expect([gives(''), gives(' Hob, at the green, might come along.')]).toEqual([false, false]);
    expect([gives(' Look for either at Holm.'), gives('', 'gilded')]).toEqual([true, true]);
  }, 60000);
  // "Your aim's way on is to to the last hall — risk the pressure plate — you go first, at a risk."
  it('are led at a risk in a sentence, whether the row is a way or a deed', () => {
    expect([Guarded.risky('To the last hall — risk the plate', false), Guarded.risky('Break the wall down', false)])
      .toEqual(['Your aim\'s way on is to the last hall — risk the plate, at a risk.',
        'Your aim\'s way on is to break the wall down, at a risk.']);
  });
});
