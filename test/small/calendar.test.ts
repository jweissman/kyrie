import { describe, expect, it } from 'bun:test';
import { Calendar } from '../../scripts/calendar';

// The calendar is the clock's (doc/architecture/calendar.md): from 4 December the documents' dates ran ahead of the
// days they were written on, a file named for the 28th committed on the 21st. A name or a stamp ahead of the clock is
// refused here, at the gate every landing passes; what was written before this spec stood is told in calendar.md.
describe('the calendar is the clock\'s', () => {
  it('refuses a file named for a day the clock has not reached', () => {
    expect(Calendar.aheadInName('asks/2027-01-03-a-word.md', '2027-01-02')).toEqual(['2027-01-03']);
    expect(Calendar.aheadInName('asks/2027-01-02-a-word.md', '2027-01-02')).toEqual([]);
    expect(Calendar.aheadInName('retro-2026-12-29.md', '2026-12-24')).toEqual(['2026-12-29']);
  });
  it('refuses the owner\'s word and a row\'s state stamped ahead of the clock', () => {
    expect(Calendar.aheadInText('so ruled (the owner, 5 January; DR-1)', '2027-01-02')).toEqual(['2027-01-05']);
    expect(Calendar.aheadInText('| open (3 Jan): still so | closed (1 Jan, a-0101) |', '2027-01-02')).toEqual(['2027-01-03']);
    expect(Calendar.aheadInText('the owner, 29 December', '2026-12-24')).toEqual(['2026-12-29']);
  });
  it('leaves a day planned, and a day past, alone', () => {
    expect(Calendar.aheadInText('It closes on 4 January whatever its state.', '2026-12-24')).toEqual([]);
    expect(Calendar.aheadInText('the owner, 29 November', '2026-12-24')).toEqual([]);
  });
  it('reads a day with no year as the one nearest today', () => {
    expect(Calendar.resolved(4, 0, '2026-12-24')).toBe('2027-01-04');
    expect(Calendar.resolved(29, 10, '2027-01-02')).toBe('2026-11-29');
  });
  it('keeps the drift as found, and nothing after the clock passes it', () => {
    expect(Calendar.aheadInName('asks/2026-12-28-a.md', '2026-12-24')).toEqual([]);
    expect(Calendar.limit('2026-12-30')).toBe('2026-12-30');
  });
  it('takes the day to write from where the writer sits, not from Greenwich', () => {
    const evening = new Date('2026-12-25T00:16:00Z');
    evening.getTimezoneOffset = () => 300;
    expect(Calendar.here(evening)).toBe('2026-12-24');
  });
  it('says the day as the documents write it', () => {
    expect(Calendar.said('2026-12-24')).toBe('24 December 2026');
  });
  it('finds no date ahead of the clock in the tree', async () => {
    expect(await Calendar.ahead(Calendar.iso(new Date()))).toEqual([]);
  });
});
