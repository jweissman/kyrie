import { describe, expect, it } from 'bun:test';
import { Tiny } from '../../support/tiny';
import { RegionEncounters } from '../../../src/world/region-encounters';

// A rare happening in an inhabited place (the owner, 4 December; data/generation/town/afoot.kyrt): each written
// into a town of the smallest world, by the same template a generated settlement's draw writes, come on its day,
// uncovered by a sign and by asking, played to an ending, and kept by the world, not by the prose.
const day = RegionEncounters.watchesADay;
const town = (situation: string, more: Record<string, string> = {}) => [
  'Place s1 "Wrackham" is settlement at 0, 0.',
  'Place s1_green "the green" is room within s1 at 1, 1 outdoors.',
  'Place s1_taproom "the taproom" is room within s1 at 1, 0.',
  'Passage s1_door "the taproom door" is door between s1_taproom and s1_green.',
  'Person s1_innkeeper "Tilda" at s1_taproom { Role "who keeps the house". Peaceable. }',
  ...RegionEncounters.write(situation, { s: 's1', town: 'Wrackham', start: `${day}`, moon: `${3 * day}`,
    keep: 's1_taproom', ...more }),
  'Company party "You" of 1 at s1_green.', 'Goal false.',
].join('\n');
// Each on its horizon: the kernel and what it reads beyond it (a wolf's temperament; the halves handed over).
const labels = (t: Tiny) => t.journey.choices().map(c => c.label);
// The town's own names are the module's (t__…); the shared rules' (knows, renounced) and the company's are not.
const own = (id: string) => /^s1/.test(id) ? `t__${id}` : id;
const holds = (t: Tiny, name: string, ...args: string[]) =>
  t.world.test({ kind: 'call', name: own(name), args: args.map(own) });
const gold = (t: Tiny) => t.journey.measure('quantity', 'party', 'gold');

describe('the watchman\'s bite', () => {
  it('comes on its day, is asked into, read as true, and turns him to a wolf when the moon rises uncured', async () => {
    const t = await Tiny.start(town('guard', { bitten: 'yes' }), { horizon: ['inhabitants'] });
    expect(labels(t)).not.toContain('Ask the watchman about his bandaged arm');
    await t.play('==day 2 09:00');
    // The sign on the green was seen, and taught what it shows; nothing was handed out.
    expect(holds(t, 'knows', 'party', 's1_enc_bandage')).toBe(true);
    await t.play('Talk to the watchman', 'Ask the watchman about his bandaged arm');
    expect(holds(t, 'knows', 'party', 's1_enc_claim')).toBe(true);
    t.journey.roll('pass');
    await t.play('Watch the watchman\'s face while he tells it again');
    t.journey.roll();
    // The claim and the truth are kept apart: the check read the world's truth, and the world still holds it.
    expect(holds(t, 'knows', 'party', 's1_enc_true')).toBe(true);
    expect(holds(t, 's1_enc_bitten', 's1_enc_guard')).toBe(true);
    await t.play('==day 4 23:00');
    expect(holds(t, 's1_enc_turned', 's1_enc_guard')).toBe(true);
    expect(t.world.one('at', 't__s1_enc_guard')).toBeUndefined();
    expect(t.world.one('at', 't__s1_enc_wolf')).toBe('t__s1_green');
  }, 30000);
  it('is cured before the moon for ten coin, and the moon passes with the watchman at his post', async () => {
    const t = await Tiny.start(town('guard', { bitten: 'yes' }), { horizon: ['inhabitants'] });
    await t.play('==day 2 09:00', 'Talk to the watchman', 'Ask the watchman about his bandaged arm');
    const before = gold(t);
    t.journey.roll('pass');
    await t.play('Bind wolfsbane into the watchman\'s wound before the moon');
    t.journey.roll();
    expect(holds(t, 's1_enc_cured', 'party')).toBe(true);
    expect(gold(t)).toBe(before + 10);
    await t.play('==day 4 23:00');
    expect(holds(t, 's1_enc_turned', 's1_enc_guard')).toBe(false);
    expect(t.world.one('at', 't__s1_enc_guard')).toBe('t__s1_green');
  }, 30000);
  it('when he lies, the rumour and a careful look tell so, and the lie exposed is paid for', async () => {
    const t = await Tiny.start(town('guard'), { horizon: ['inhabitants'] });
    await t.play('==day 2 09:00', 'Talk to the watchman', 'Ask the watchman about his bandaged arm');
    expect(labels(t)).not.toContain('Bind wolfsbane into the watchman\'s wound before the moon');
    t.journey.roll('pass');
    await t.play('Watch the watchman\'s face while he tells it again');
    t.journey.roll();
    expect(holds(t, 'knows', 'party', 's1_enc_lie')).toBe(true);
    const before = gold(t);
    await t.play('Tell the watchman his bite is a dog\'s');
    expect(holds(t, 's1_enc_exposed', 'party')).toBe(true);
    expect(gold(t)).toBe(before + 3);
    await t.play('==day 4 23:00');
    expect(holds(t, 's1_enc_turned', 's1_enc_guard')).toBe(false);
  }, 30000);
});

describe('the broken pendant', () => {
  it('swaps a body for a day, held as world facts, and an unpaid debt closes the house', async () => {
    const t = await Tiny.start(town('pendant'), { horizon: ['belongings'] });
    await t.play('==day 2 09:00');
    await t.play('Wait an hour');
    expect(holds(t, 's1_enc_swapped', 'party')).toBe(true);
    expect(t.world.test({ kind: 'call', name: 'renounced', args: ['party', 'brawn'] })).toBe(true);
    expect(t.world.test({ kind: 'call', name: 'granted', args: ['party', 'deception'] })).toBe(true);
    expect(holds(t, 's1_enc_owes', 'party')).toBe(true);
    await t.play('==day 3 12:00');
    expect(holds(t, 's1_enc_swapped', 'party')).toBe(false);
    expect(t.world.test({ kind: 'call', name: 'renounced', args: ['party', 'brawn'] })).toBe(false);
    expect(t.world.test({ kind: 'call', name: 'refusesService', args: ['t__s1_innkeeper', 'party'] })).toBe(true);
  }, 30000);
  it('a look at the break shows it was filed, and the debt is called off', async () => {
    const t = await Tiny.start(town('pendant'), { horizon: ['belongings'] });
    await t.play('==day 2 09:00', 'Wait an hour', 'Talk to the pedlar', 'Ask the pedlar what has happened to you');
    t.journey.roll('pass');
    await t.play('Look closely at the break in the pendant');
    t.journey.roll();
    expect(holds(t, 'knows', 'party', 's1_enc_old')).toBe(true);
    await t.play('Show the pedlar the filed crack');
    expect(holds(t, 's1_enc_owes', 'party')).toBe(false);
    await t.play('==day 3 12:00');
    expect(t.world.test({ kind: 'call', name: 'refusesService', args: ['t__s1_innkeeper', 'party'] })).toBe(false);
  }, 30000);
});

describe('the settled-encounter table', () => {
  it('draws by place and day, the same each time, and draws nothing unwritten', () => {
    const a = RegionEncounters.drawOn('w:s1', 'inhabited', 3), b = RegionEncounters.drawOn('w:s1', 'inhabited', 3);
    expect(a).toBe(b);
    const drawn = new Set(Array.from({ length: 4000 }, (_, i) => RegionEncounters.drawOn(`w:s${i}`, 'city', 1)));
    expect(drawn).toContain('library');
    expect(RegionEncounters.template.sections.map(s => s.group)).not.toContain('library');
  });
});
