import { describe, expect, it } from 'bun:test';
import { PagesUnread } from '../../scripts/pages-unread';
import kept from '../../ratchets.json';

// The journey specs that keep pages they never read are held to fall (OR-9568; ratchets.json): a journey whose spec
// reads no page reads them only as they are told (Journey.pagesAre('read'), OR-9566), and builds none.
describe('the journey specs that keep pages they never read', () => {
  it('are no more than the count kept', () => {
    const limit = kept['pages-unread'].value, now = PagesUnread.list().length;
    if (now < limit) { console.log(`  ${now} spec files keep pages they never read, fewer than ${limit}: run bun scripts/ratchets.ts update`); }
    expect(now).toBeLessThanOrEqual(limit);
  });
  it('are read by what they read: a spec that reads a page, or begins its journeys to read them only as told, is not one', () => {
    expect(PagesUnread.keeps('test/skerrow.test.ts')).toBe(false);
    expect(PagesUnread.keeps('test/cleave.test.ts')).toBe(false);
    expect(PagesUnread.keeps('test/answers.test.ts')).toBe(true);
  });
});
