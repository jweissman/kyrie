import { describe, expect, it } from 'bun:test';
import { QuestionAsked } from '../../src/frame/question-asked';
import { ScreenModel } from '../../src/ui/screen-model';
import { Tiny } from '../support/tiny';

// What a speaker had yet to say is still theirs to be asked for once something else has been asked in the same talk
// (OR-12162; careful-reader-v3-12, P58: Alarion's word on Hob had been cut at its third sentence, the next question
// took "Ask Alarion to go on" from the page, and the reader spent the evening looking for the rest of it).
const inn = `
  Place taproom "the taproom" is room.
  Company party "You" of 1 at taproom.
  Person rudd "Rudd" at taproom { Role "a dealer in skins". Ancestry human. Peaceable. Pronouns he. }
  Topic woods with rudd "Ask Rudd about the old woods" when true
    { Says "'Go up by the field path,' says Rudd. 'Bring back woundwort. Keep off the ride. Nobody cuts the holly.'". }
  Topic hob with rudd "Ask Rudd about Hob" when true
    { Says "'Hob burned charcoal,' says Rudd. 'His fire went out. He owed me coin. He never took a holly branch.'". }
  Topic rain with rudd "Ask Rudd about the rain" when true { Says "'Rain by dark,' says Rudd.". }
  Goal false.`;
const start = async () => {
  const t = await Tiny.start(inn, { horizon: ['inhabitants'], unread: true });
  await t.perform('talk_to(party,t__rudd,t__taproom)');
  const asked = () => QuestionAsked.drawn(t.session, { screen: ScreenModel.build(t.campaign), leaf: t.leaf });
  const talk = () => asked().question.talk!;
  const rows = () => talk().rows.map(r => r.label);
  const says = async (label: string) => {
    const row = talk().rows.find(r => r.label === label);
    if (!row) { throw new Error(`No row "${label}" among ${rows().join('; ')}`); }
    if (row.command === 'focus:on') { await t.session.command({ key: 'focus:on' }); } else { await t.perform(row.command!); }
    return talk().lines.filter(l => l.kind === 'speech').at(-1)!.text;
  };
  return { t, rows, says };
};
describe('the rest of an answer, once something else is asked', () => {
  it('is still offered in the same talk, named for what it was about, and said when asked for', async () => {
    const { rows, says } = await start();
    expect(await says('Ask about the old woods')).toEndWith('‘Bring back woundwort. Keep off the ride.’');
    // The last thing asked leads the page with its rest, as it always has.
    expect(rows()[0]).toBe('Ask Rudd to go on');
    await says('Ask about Hob');
    expect(rows()[0]).toBe('Ask Rudd to go on');
    expect(await says('Ask Rudd to go on')).toBe('‘He never took a holly branch.’');
    // What was left of the woods stands after what has not been asked, before the questions that say themselves again.
    expect(rows()).toEqual(['Ask about the rain', 'Ask Rudd to go on about the old woods', 'Ask about the old woods',
      'Ask about Hob']);
    expect(await says('Ask Rudd to go on about the old woods')).toBe('‘Nobody cuts the holly.’');
    expect(rows().filter(l => l.includes('go on'))).toEqual([]);
  });
  it('is let go once the talk is over', async () => {
    const { t, rows, says } = await start();
    await says('Ask about the old woods');
    await says('Ask about Hob');
    await t.play('Take your leave');
    await t.perform('talk_to(party,t__rudd,t__taproom)');
    expect(rows().filter(l => l.includes('go on'))).toEqual([]);
  });
});
