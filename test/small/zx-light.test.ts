import { describe, expect, it } from 'bun:test';
import { ZxRows, type ZxRow } from '../../web/reader/spectrum/zx-rows';

// Where the Spectrum's light rests as a screen comes, which is what Enter takes (OR-11880): in a talk, Enter pressed
// twice on the first question had asked it twice ("Edwy tells it you over again, patiently"), the light left on it
// though it was answered. The hand's half is test/press-guard-browser.
describe('the row the Spectrum lights as a screen comes', () => {
  const row = (id: string, more: Partial<ZxRow> = {}): ZxRow => ({ id, label: id, go: () => undefined, ...more });
  it('is the first with something still to give', () => {
    expect(ZxRows.first([row('brother', { spent: true }), row('bell', { shut: 'not now' }), row('mine'), row('leave')])).toBe(2);
    expect(ZxRows.first([row('mine'), row('leave')])).toBe(0);
  });
  it('is the first of all where none has', () => {
    expect(ZxRows.first([row('brother', { spent: true }), row('bell', { spent: true })])).toBe(0);
    expect(ZxRows.first([])).toBe(0);
  });
});
