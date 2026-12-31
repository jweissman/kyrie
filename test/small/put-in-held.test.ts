import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Glanced } from '../support/glanced';
import { QuestionMenu } from '../../src/frame/question-menu';
import { Journey } from '../../src/session/journey';
import { Doable } from '../../src/presentation/doable';

// At a casket, a "Put in X" for every thing carried (nineteen at the bone hall's casket: the RL1 cold round, T216, and
// T83) had buried the rows that mattered (OR-7538). They are the casket's: held under its look by every client, the
// runner's rows as the page's menu, never among the place's rows; and done from there as before.
const hall = `
  Place vale "the vale" is settlement.
  Place hall "the bone hall" is room within vale outdoors.
  Company party "You" of 1 at hall.
  Thing casket "a casket" at hall { State open_c "A casket stands open on a ledge of bone.". Holds. }
  Goal false.`;

describe('what can be put in a casket', () => {
  it('is held under the casket by every client, never among the place\'s rows', async () => {
    const t = await Tiny.start(hall, { horizon: ['belongings', 'probing'], party: [{ name: 'Hawise', raceId: 'human', classId: 'warrior' }] });
    const rows = Doable.of(t.glance, t.screen), put = rows.filter(r => /^put_in\(/.test(r.id));
    expect(put.length).toBeGreaterThan(2);
    expect(put.every(r => r.within === 't__casket#look')).toBe(true);
    expect(rows.find(r => r.id === 't__casket#look')?.holds).toEqual(put.map(r => r.id));
    const menu = QuestionMenu.drawn(Glanced.of(t.session).frame(), 'here', []).choices;
    expect(menu.some(c => /^Put /.test(c.label) || /^put_in\(/.test(c.command ?? ''))).toBe(false);
    expect(menu.some(c => c.label === 'Look at a casket')).toBe(true);
  });
  it('is still done from there', async () => {
    const t = await Tiny.start(hall, { horizon: ['belongings', 'probing'], party: [{ name: 'Hawise', raceId: 'human', classId: 'warrior' }] });
    const put = Doable.of(t.glance, t.screen).find(r => /^put_in\([^,]*torch,t__casket\)$/.test(r.id))!;
    await t.perform(put.id);
    expect(t.world.test({ kind: 'call', name: 'inside', args: [/^put_in\(([^,]+),/.exec(put.id)![1]!, 't__casket'] })).toBe(true);
    // Said in one breath, with an article or none: her mail had been "Put in — Ring mail" (OR-2964).
    const said = Journey.listed(t.screen).map(c => c.label).filter(l => /^Put in/.test(l));
    expect(said).toContain('Put in ring mail'); expect(said.filter(l => / — /.test(l))).toEqual([]);
  });
});
