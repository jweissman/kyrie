import { describe, expect, it } from 'bun:test';
import { SceneBudget } from '../../src/presentation/scene-budget';
import type { ExchangeLine } from '../../src/presentation/narrator';
import { Tiny } from '../support/tiny';

// What the engine tells of what an act did is never held behind an arrival's three sentences (impatient-presser-v3-3,
// P115, OR-10302): coming into the Delvers' hall, the last ration eaten on the way ("You eat a ration (none left).")
// had been held for a deliberate look behind the swift hound's warning, and the rations went from one to none with no
// word. A line carrying a consequence is told as a change, whatever the room; the rest of the arrival is held as ever.
it('tells the ration eaten on arriving, and holds the rest of the arrival as before', () => {
  const eaten: ExchangeLine = { text: 'You eat a ration (none left).', kind: 'event', consequences: [{ kind: 'spent',
    of: 'party__rations', quantity: 1, left: 0, name: 'ration', handled: 'told' } as never] };
  const lines: ExchangeLine[] = [{ text: 'The swift hound will not let you come any nearer. It bares its teeth.', kind: 'event' },
    { text: 'Wenna Hale says nothing. She is watching the hound.', kind: 'speech' }, eaten,
    { text: 'Stay, and in a few minutes the swift hound will be on you.', kind: 'event' }];
  const arrival = SceneBudget.arriving({}, lines);
  const told = SceneBudget.typed([{ parts: [{ text: 'A long hall, cut square.' }] }], [], [], arrival);
  expect(told.unsaid ?? []).not.toContain(eaten.text);
  expect(told.unsaid ?? []).toContain('Stay, and in a few minutes the swift hound will be on you.');
  // An update of the log's (the purse's count) is no line of the flow's to keep.
  const update = { ...eaten, text: 'You gain 4 coin.', update: true as const };
  expect(SceneBudget.arriving({}, [update])[0]!.kind).toBe('event');
});
// Nor what somebody there says as the company comes that gives it something to take up (OR-12441, the foot of a stair
// in nuvabefu): the delver's call from his niche had given way to the ground scuffed on two ways on.
it('tells the call that offers an aim before the signs seen on the way in', () => {
  const scuffed: ExchangeLine = { text: 'The ground is scuffed. Nothing there makes a sound.', kind: 'event',
    source: 'rule:temper' };
  const call: ExchangeLine = { text: '‘Here,’ says Payn Sallow, from a niche. ‘My leg is broken.’', kind: 'speech',
    source: 'rule:found_him' };
  const unsaid = (noted: { kind: 'offered' | 'learned'; text: string }[]) => SceneBudget.typed(
    [{ parts: [{ text: 'The stair comes down into a hall.' }] }], [], [], SceneBudget.arriving({}, [scuffed, call], noted)).unsaid;
  expect(unsaid([{ kind: 'offered', text: 'Get Payn Sallow up.' }])).toEqual([scuffed.text]);
  expect(unsaid([{ kind: 'learned', text: 'Level 2' }])).toEqual([call.text]);
  // Nor behind the act's own words, where the way in was itself something done (a great snake slipped past: OR-13056).
  const past: ExchangeLine = { text: 'One at a time, low and downwind, you slip past the snake. It does not stir.',
    kind: 'telling', source: 'act:slip_past' };
  expect(SceneBudget.typed([{ parts: [{ text: 'The stair comes down into a hall.' }] }], [], [],
    SceneBudget.arriving({}, [past, scuffed, call], [{ kind: 'offered', text: 'Get Payn Sallow up.' }])).unsaid)
    .toEqual([scuffed.text]);
});
// Nor the words of what stops the company there, to be answered before anything else: the king's rising in his barrow,
// come to in the dark, had been held behind what his level was for, told as the step's own words (24 December).
describe('a warning on arriving', () => {
  it('tells the warning that stops the company on arriving, whatever else was told first', async () => {
    const t = await Tiny.start(`
  Place yard "the yard" is room outdoors. Place hall "the hall" is room.
  Passage gate "the gate" is doorway between yard and hall.
  Company party "You" of 1 at yard.
  Person dog "the grey dog" at hall { Role "a dog, and hungry". Species wolf. Level 3. Temperament territorial.
    Lair hall. Warns "The grey dog gets up off the stones. Its hackles rise. It waits.". }
  Goal false.`, { horizon: ['inhabitants'], unread: true });
    await t.perform('go(t__gate,t__hall)');
    const lines = t.leaf.exchange!.lines, warning = lines.filter(l => l.halts).map(l => l.text);
    // Its wait with it, as one thing said (WarningWait).
    expect(warning).toEqual([expect.stringMatching(new RegExp('^The grey dog gets up off the stones\\. Its hackles rise\\. '
      + 'It waits\\. Stay, and in \\d+ minutes it will be on you\\.$'))]);
    const first: ExchangeLine = { text: 'The old kings lie here. Their shields hang in two rows. No one has swept.', kind: 'telling' };
    const told = SceneBudget.typed([{ parts: [{ text: 'It is pitch dark.' }] }], [], [], SceneBudget.arriving({}, [first, ...lines]));
    expect(told.unsaid ?? []).toEqual(lines.filter(l => !l.halts).map(l => l.text));
  });
});
