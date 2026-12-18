import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Attending } from '../../src/presentation/attending';
import { ChoiceList } from '../../src/presentation/choice-list';

// What an act is done to, by its parameters' names (Act.binds, OR-9547), carried onto the choice the scene draws it as:
// every reader of a choice (a box's acts under its look, a talk never led for a sale by its buyer) goes by it, never by
// the command's spelling, and a choice that had dropped it had left those readers reading nothing.
const hall = `
  Place vale "the vale" is settlement.
  Place hall "the bone hall" is room within vale at 0, 0 outdoors.
  Company party "You" of 1 at hall.
  Thing casket "a casket" at hall { State open_c "A casket stands open on a ledge of bone.". Holds. }
  Goal false.`;

describe('a choice drawn from an act', () => {
  it('carries what the act is done to, by its parameters\' names', async () => {
    const t = await Tiny.start(hall, { horizon: ['belongings', 'probing'], party: [{ name: 'Hawise', raceId: 'human', classId: 'warrior' }] });
    const choices = Attending.all(ChoiceList.explore(t.screen).flatMap(s => s.choices));
    const put = choices.filter(c => c.does === 'put_in');
    expect(put.length).toBeGreaterThan(2);
    expect(put.every(c => c.binds?.box === 't__casket')).toBe(true);
    expect(choices.filter(c => c.command && c.does).every(c => !!c.binds)).toBe(true);
  });
});
