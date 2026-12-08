import { describe, expect, it } from 'bun:test';
import { Tiny } from '../../support/tiny';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Conflict › What was drawn out goes back to its post.
// On s7 the barrow's robbers' captain, drawn out of his recess into the long passage, the first level's one way on,
// stood there after the fight was broken off, on every expedition after: the company never went down to the halls
// again. On a fragment: a band drawn out of its room into the way on goes back to its room once the company has parted
// from it, kept as the world's change, and the way on is clear when the company comes back.
const world = `
  Place passage "the long passage" is room at 0, 0 underground 1 down.
  Place recess "the recess" is room at 1, 0 underground 1 down.
  Place mouth "the forecourt" is room at 0, 1 underground 1 down.
  Passage side "the way into the recess" is passage between passage and recess.
  Passage long "the long passage's end" is passage between mouth and passage.
  Person captain "the robbers' captain" at recess { Role "a robbers' captain". Ancestry human. Calling thief. Level 3. Temperament territorial. }
  Initially Assert drawable(captain).
  Company party "You" of 1 at passage.
  Goal false.`;
const party = [{ name: 'Wenna', raceId: 'human' as const, classId: 'warrior' as const }];

describe('Conflict › What was drawn out goes back to its post', () => {
  it('sends a band drawn into the way on back to its room once the company has parted from it', async () => {
    const t = await Tiny.start(world, { party, horizon: ['inhabitants', 'canon'] });
    const draw = t.journey.choices().find(c => c.command === 'draw_out(t__recess)')!;
    expect(draw).toBeDefined();
    await t.perform(draw.command);
    // Drawn out, the captain stands in the passage, waited for.
    expect(t.where('t__captain')).toBe('t__passage');
    // The company leaves without fighting him: the waiting over, he goes back to his recess.
    await t.perform('go(t__long,t__mouth)');
    expect(t.where('t__captain')).toBe('t__recess');
    // And the world keeps it: back in the passage, the way is clear, and the captain is at his post.
    await t.perform('go(t__long,t__passage)');
    expect(t.where('t__captain')).toBe('t__recess');
  });
});
