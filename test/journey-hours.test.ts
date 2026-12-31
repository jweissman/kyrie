import { describe, expect, it } from 'bun:test';
import { Hours } from '../src/frame/hours';
import { Marks } from '../src/presentation/marks';
import type { Reading } from '../src/presentation/affordances';
import type { Screen } from '../src/presentation/screen-types';
import { WalkRows } from '../src/presentation/walk-rows';

// A journey says before it is begun that it would end after dark, or go on through the night (PT-31: a journey arrived
// at night, though the way had been told with "go in daylight").
describe('a journey set out on now', () => {
  it('says when it would end after dark', () => {
    const at = (hour: number) => (hour - 8) * 6;
    expect([Hours.dark(at(9), 180), Hours.dark(at(18), 180), Hours.dark(at(21), 60), Hours.dark(at(10), 20 * 60)])
      .toEqual(['', 'after dark', 'after dark', 'after dark']);
  });
  // At midnight a way of two hours had warned "You would come there after dark." (OR-12989).
  it('warns of the dark by day, and at night says that it would be night still', () => {
    const said = (hour: number, minutes: number) => Marks.late((hour - 8) * 6, minutes).map(m => m.said);
    expect([said(9, 180), said(18, 180), said(24, 120), said(24, 21 * 60), said(24, 8 * 60)]).toEqual([[],
      ['You would come there after dark.'], ['It is night, and would be still when you came there.'],
      ['You would come there after dark.'], []]);
  });
  // From room to room of a tomb, a company carrying gold at half its pace read it on every row (OR-14035).
  it('says it of the way out of a site, and of no way from room to room in it', () => {
    const walk = (id: string, out = false) => ({ id, name: id, minutes: 20, site: true, legs: [],
      ...out ? { out } : {} });
    const screen = { map: [], elapsed: 16 * 6, around: [walk('larder'), walk('hill', true)] } as unknown as Screen;
    const reading = { pointed: new Set(), named: new Set(), held: new Set(), toward: new Map(),
      needs: { hurt: new Set() } } as unknown as Reading;
    expect(WalkRows.of(screen, reading, '').map(c => c.marks.length)).toEqual([0, 1]);
  });
});
