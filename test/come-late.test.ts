import { describe, expect, it } from 'bun:test';
import { ComeLate } from './support/come-late';

// Every story whose days are numbered, come to when the world is already some days old and it is night (each
// adventure's own specs/late.json). Its days are counted from the company's coming, so nobody arrives after the end;
// what comes while the company is out of the country is not told it there, as if it watched, and is told when it is
// back.
describe('a story come to late and by night', () => {
  it('comes to its end on its own day, counted from the coming', async () => {
    for (const { id, late } of ComeLate.cases()) {
      const { watches, comes } = await late(), story = await ComeLate.start(id, watches);
      expect([id, story.reached]).toEqual([id, []]);
      await story.wait(720);
      expect([id, story.time, story.reached]).toEqual([id, { day: comes.day, hour: comes.hour }, [comes.reached]]);
    }
  }, 60_000);
  it('says nothing of it to a company that has left, and says it when they are back', async () => {
    for (const { id, late } of ComeLate.cases()) {
      const { watches, left } = await late(), story = await ComeLate.start(id, watches);
      await story.leave();
      const from = story.told.length;
      await story.wait(left.away);
      expect([id, story.reached]).toEqual([id, []]);
      expect([id, story.told.slice(from).filter(t => new RegExp(left.about).test(t))]).toEqual([id, []]);
      const gone = story.told.length;
      await story.back();
      await story.wait(12);
      expect(story.told.slice(gone).join('\n')).toMatch(new RegExp(left.told));
      expect([id, story.reached]).toEqual([id, [left.reached]]);
    }
  }, 60_000);
});
