import { describe, expect, it } from 'bun:test';
import { ReadTwice } from '../../web/reader/creation/read-twice';

// A held choice of creation taken on itself (OR-8367: the row of the four's look at an entry's foot, TakeRow, is gone):
// a press reads it, and a second press on the same choice, where the engine holds it, takes it, as the TakeRow's second
// press had for one who cannot hold; another choice read between, or the step changed, starts again; where the engine
// does not hold the choice, every press reads.
describe('a held choice taken by a second press on itself', () => {
  const said: string[] = [];
  const twice = (step: string, held: boolean, last = { current: {} }) => new ReadTwice(last, { step, held,
    read: id => said.push(`read ${id}`), take: id => said.push(`take ${id}`) });
  it('reads at the first press and takes at the second, and starts again after another or a changed step', () => {
    said.length = 0;
    const last = { current: {} }, held = twice('you', true, last);
    held.press('elf'); held.press('elf');
    held.press('elf'); held.press('dwarf'); held.press('elf');
    twice('sign', true, last).press('elf');
    expect(said).toEqual(['read elf', 'take elf', 'read elf', 'read dwarf', 'read elf', 'read elf']);
  });
  it('only reads where the engine does not hold the choice', () => {
    said.length = 0;
    const free = twice('presenting', false);
    free.press('plain'); free.press('plain');
    expect(said).toEqual(['read plain', 'read plain']);
  });
});
