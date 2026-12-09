import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// "Look closely" says what it finds where it is done (OR-6200, split from AP-08: it had said nothing in place). It is
// offered only at a thing something in the world reads the looking of (LookAnswers), and what it finds is told as the
// act's own answer, beside its words; a thing nothing answers is not offered it.
const yard = `
  Place lane "the lane" is settlement.
  Place yard "the lantern yard" is room within lane at 0, 0 outdoors.
  Company party "You" of 1 at yard.
  Thing frontage "the shop's frontage" at yard { State standing "A narrow shopfront stands between the pump and the wall.". }
  Thing pump "the pump" at yard { State dripping "A pump drips into a trough.". }
  Observe frontage_close at yard of frontage when tried(frontage, looking) "Four windows wide, a low roof, and the city wall close behind it on both sides.".
  Goal false.`;

describe('a close look', () => {
  it('says what it finds where it is done, and is offered only where it finds something', async () => {
    const t = await Tiny.start(yard, { horizon: ['probing'] });
    const commands = t.journey.choices().map(c => c.command);
    expect(commands).toContain('look_closely(t__frontage)');
    expect(commands).not.toContain('look_closely(t__pump)');
    await t.perform('look_closely(t__frontage)');
    const told = (t.leaf.exchange?.lines ?? []).map(l => l.text).join(' ');
    expect(told).toContain('Four windows wide, a low roof, and the city wall close behind it on both sides.');
  });
});
