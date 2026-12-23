import { describe, expect, it } from 'bun:test';
import { RunnerOffer } from '../../src/cli/runner-offer';
import type { TerminalMarks } from '../../src/cli/terminal-marks';
import type { Offered } from '../../src/cli/runner';
import { QuantityWalks } from '../../scripts/quantity/walks';

// A mark borne toward where a row leads is witnessed by what it leads to (OR-9501: a talk's leave bears the aim's step,
// in gold, its witness the step's): the runner's row carries the witnesses its mark was made of, and the world gate's
// census of marks without a witness reads them there, so that it had not counted the golden walk's gold "Take your
// leave" as unwitnessed (main, 21 December: 1 against the 0 kept).
describe('a row witnessed by what its mark was made of', () => {
  const leave: Offered = { id: 'take_leave(wat)', label: 'Take your leave', aspects: [], type: 'other', marks: [] };
  const marks = { of: () => ({ gilded: true, leaves: [{ id: 'go(green,lane)',
    witnesses: [{ id: 'go(green,lane)', aspects: ['undertaking'], reach: { undertaking: 'now' } }] }] }) } as unknown as TerminalMarks;
  it('carries the step\'s witness on the leave, and the census finds it there', () => {
    type Out = Parameters<typeof RunnerOffer.marked>[0];
    const out = RunnerOffer.marked({ offer: { primary: [leave], rest: [] }, under: [] } as unknown as Out, marks);
    const row = out.offer.primary[0]!;
    expect(row.witnessed).toEqual(['go(green,lane)']);
    const keys = (QuantityWalks as unknown as { keys(o: Offered): string[] }).keys(row);
    expect(keys).toContain('go(green,lane)');
    expect((QuantityWalks as unknown as { keys(o: Offered): string[] }).keys(leave)).not.toContain('go(green,lane)');
  });
});
