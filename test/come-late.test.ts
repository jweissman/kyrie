import { describe, expect, it } from 'bun:test';
import { ComeLate } from './support/come-late';

// A story whose days are numbered, come to when the world is already some days old and it is night (each adventure's
// own specs/late.json). Its days are counted from the company's coming, so nobody arrives after the end; what comes
// while the company is out of the country is not told it there, as if it watched, and is told when it is back.
for (const { id, late } of ComeLate.cases()) {
  describe(`${id}, come to late and by night`, () => {
    it('comes to its end on its own day, counted from the coming', async () => {
      const { watches, comes } = await late(), story = await ComeLate.start(id, watches);
      expect(story.reached).toEqual([]);
      await story.wait(720);
      expect([story.time, story.reached]).toEqual([{ day: comes.day, hour: comes.hour }, [comes.reached]]);
    });
    it('says nothing of it to a company that has left, and says it when they are back', async () => {
      const { watches, left } = await late(), story = await ComeLate.start(id, watches);
      await story.leave();
      const from = story.told.length;
      await story.wait(left.away);
      expect(story.reached).toEqual([]);
      expect(story.told.slice(from).filter(t => new RegExp(left.about).test(t))).toEqual([]);
      const gone = story.told.length;
      await story.back();
      await story.wait(12);
      expect(story.told.slice(gone).join('\n')).toMatch(new RegExp(left.told));
      expect(story.reached).toEqual([left.reached]);
    });
  });
}
