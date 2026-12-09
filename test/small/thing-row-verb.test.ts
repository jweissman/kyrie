import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Glanced } from '../support/glanced';
import { QuestionMenu } from '../../src/frame/question-menu';

// A row is an act, never a bare name in lower case (OR-7266: "the marks on the kerb-stones" among the stair's four, the
// blind cold play of 2 December; at a1's barrow, w8, the row was the marks' name alone, as "the dandelion" and "the
// old woman's riddle" were on its first green). A thing that holds more than one act is opened by a row that says so,
// "Look at …", as a person's is "Talk to …"; what it holds is under it, as before.
const barrow = `
  Place forecourt "the forecourt" is room at 0, 0 outdoors.
  Company party "You" of 1 at forecourt.
  Thing marks "the marks on the kerb-stones" at forecourt {
    State unread "Marks run along the kerb-stones of the forecourt in the old script.".
  }
  Action trace(actor: group, stones: thing) "Trace the marks with a finger" {
    Requires able(actor) and at(actor, forecourt) and state(stones, unread).
  }
  Action rub(actor: group, stones: thing) "Take a rubbing of the marks" {
    Requires able(actor) and at(actor, forecourt) and state(stones, unread).
  }
  Goal false.`;

describe('a thing\'s row', () => {
  it('says what is done with the thing, never its bare name', async () => {
    const t = await Tiny.start(barrow, { horizon: ['probing'] });
    const offer = t.glance.offer!, rows = [...offer.primary, ...offer.rest ?? []];
    expect(rows.find(o => o.choice === 't__marks#look')?.label).toBe('Look at the marks on the kerb-stones');
    const menu = QuestionMenu.drawn(Glanced.of(t.session).frame(), 'here', []).choices;
    expect(menu.some(c => c.label === 'Look at the marks on the kerb-stones')).toBe(true);
    // No row of the place is a bare name: each begins with its word in capitals.
    expect(rows.map(o => o.label).filter(l => /^[a-z]/.test(l))).toEqual([]);
  });
});
