import { expect, it } from 'bun:test';
import { SceneBudget } from '../../src/presentation/scene-budget';
import type { ExchangeLine } from '../../src/presentation/narrator';

// What the engine tells of what an act did is never held behind an arrival's three sentences (impatient-presser-v3-3,
// P115, OR-10302): coming into the Delvers' hall, the last ration eaten on the way ("You eat a ration (none left).")
// had been held for a deliberate look behind the swift hound's warning, and the rations went from one to none with no
// word. A line carrying a consequence is told as a change, whatever the room; the rest of the arrival is held as ever.
it('tells the ration eaten on arriving, and holds the rest of the arrival as before', () => {
  const eaten: ExchangeLine = { text: 'You eat a ration (none left).', kind: 'event', consequences: [{ kind: 'spent',
    of: 'party__rations', quantity: 1, left: 0, name: 'ration', handled: 'told' } as never] };
  const lines: ExchangeLine[] = [{ text: 'The swift hound will not let you come any nearer. It bares its teeth.', kind: 'event' },
    { text: 'Wenna Hale says nothing. She is watching the hound.', kind: 'speech' }, eaten,
    { text: 'The swift hound is watching you. In a few minutes it will be on you.', kind: 'event' }];
  const arrival = SceneBudget.arriving({}, lines);
  const told = SceneBudget.typed([{ parts: [{ text: 'A long hall, cut square.' }] }], [], [], arrival);
  expect(told.unsaid ?? []).not.toContain(eaten.text);
  expect(told.unsaid ?? []).toContain('The swift hound is watching you. In a few minutes it will be on you.');
  // An update of the log's (the purse's count) is no line of the flow's to keep.
  const update = { ...eaten, text: 'You gain 4 coin.', update: true as const };
  expect(SceneBudget.arriving({}, [update])[0]!.kind).toBe('event');
});
