import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { QuestionAsked } from '../../src/frame/question-asked';
import type { Frame } from '../../src/creation/protocol';

// A row of the four titled for asking someone to join (OR-8017, OR-2324's remainder): "Brother Thurstan: to join the
// company" had only opened his talk, the join a second press (a question is said at the press that opens the talk, an
// ask to join was not), and in the undercroft the rat's warning fell as the talk opened. Pressed, the row joins them;
// where a warning falls as the talk opens, it is told first, the join still taken, and what follows answers the rat.
const vault = (rat: boolean) => `
  Place cellar "the undercroft" is room indoors.
  Company party "You" of 1 at cellar.
  Person novice "Brother Thurstan" at cellar {
    Role "the shrine's novice". Pronouns he. Peaceable. Ancestry human. Calling monk.
    Joins "'Stay close,' you say, and Thurstan lets out a breath.".
  }
  Initially Assert willing(novice, party).
  ${rat ? `Person rat "a rat" nowhere {
    Arrives at cellar when addressed(novice, party).
    Role "a rat as long as your forearm". Species rat. Numbers 1. Level 1. Temperament territorial. Lair cellar.
    Warns "By the far wall a rat sits up in the light and does not run.".
    Comes "The rat comes at your ankles.".
  }` : ''}
  Goal false.`;
// The place's rows as the page's host asks them of the frame, each by its title where it has one.
const rows = (t: Tiny) => {
  const place = QuestionAsked.settle(t.session, { screen: t.screen, leaf: t.leaf } as Frame).place;
  return (place?.rows ?? []).map(r => ({ ...r, label: place?.depths?.[r.id]?.title ?? r.label }));
};
const joined = (t: Tiny) => t.world.test({ kind: 'call', name: 'travelsWith', args: ['t__novice', 'party'] });
const pressed = async (rat: boolean) => {
  const t = await Tiny.start(vault(rat), { horizon: ['inhabitants'] });
  const join = rows(t).find(r => /join the company/.test(r.label));
  expect(join?.command).toBe('talk_to(t__novice)');
  await t.perform(join!.command!);
  return t;
};

describe('a row titled for asking someone to join', () => {
  it('joins them at its one press', async () => {
    const t = await pressed(false);
    expect(joined(t)).toBe(true);
    expect(t.leaf.exchange?.lines.map(l => l.text)).toContain('‘Stay close,’ you say, and Thurstan lets out a breath.');
  });
  // OR-13388: a row read only "To join the company", and whom and for how much came after its press.
  it('says whom, and what they ask for it, before it is pressed', async () => {
    const t = await Tiny.start(vault(false).replace('  Goal false.', `  Initially Set hire(novice) to 3.
  Initially Set quantity(party, gold) to 5.
  Goal false.`), { horizon: ['inhabitants'] });
    const { place } = QuestionAsked.settle(t.session, { screen: t.screen, leaf: t.leaf } as Frame);
    const row = place!.rows.find(r => r.command === 'talk_to(t__novice)')!;
    expect(place!.depths![row.id]).toMatchObject({ intent: 'Ask Thurstan to join the company', stake: '3 coin' });
    await t.perform(row.command!);
    expect([joined(t), t.journey.measure('quantity', 'party', 'gold')]).toEqual([true, 2]);
  });
  it('where a warning falls as the talk opens, tells it, the join taken, and the company then answers the rat', async () => {
    const t = await pressed(true), lines = t.leaf.exchange?.lines.map(l => l.text) ?? [];
    expect(t.world.related('receipt').map(c => c.args[0])).toContain('t:rule:rat_arrives');
    expect(t.world.one('at', 't__rat')).toBe('t__cellar');
    expect(joined(t)).toBe(true);
    // With how long it will wait, said in the same line (WarningWait).
    expect(lines[0])
      .toMatch(/^By the far wall a rat sits up in the light and does not run\. Stay, and in .* the rat will/);
    expect(lines).toContain('‘Stay close,’ you say, and Thurstan lets out a breath.');
    expect(t.journey.choices().map(c => c.label)).toContain('Attack');
  });
});
