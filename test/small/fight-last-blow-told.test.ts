import { describe, expect, it } from 'bun:test';
import { ScreenEconomy } from '../../src/presentation/screen-economy';
import { ToldLines } from '../../src/presentation/told-lines';
import type { ExchangeLine } from '../../src/presentation/narrator';

// A fight pressed on to its end tells its last act (OR-6306, found by test/small/fight-told-once once a fight's draws
// were keyed by who draws them: in the Atlas's danger green, a warrior's Cleave killed both rats and the flow said
// only "The fight is won."). The blow that ended it came as one line with the harm it did, and a line holding a
// blow's harm was taken whole for an engine update (ScreenEconomy.updated), which the flow never says: the blow and
// both falls with it. The update is now parted from the line a sentence at a time, the harm left to the log.
const cleave = 'Aud uses Cleave on Rat 1, and it lands, for 10. Rat 1 falls. Rat 2 takes 8 slashing damage. '
  + 'Rat 2 falls.';
const fight = (text: string): ExchangeLine => ({ text, kind: 'fight' });
describe('a fight\'s last blow, told with the harm it did', () => {
  it('is said, with each fall, and only its harm left to the log', () => {
    const lines = [fight('Aud uses Sweeping Strike on Rat 1, and misses.'), fight(cleave), fight('The fight is won.')]
      .flatMap(l => ScreenEconomy.parted(l));
    expect(ToldLines.said(lines).map(l => l.text)).toEqual(['Aud uses Sweeping Strike on Rat 1, and misses.',
      'Aud uses Cleave on Rat 1, and it lands, for 10. Rat 1 falls. Rat 2 falls.', 'The fight is won.']);
    expect(lines.filter(l => l.update).map(l => l.text)).toEqual(['Rat 2 takes 8 slashing damage.']);
  });
  it('leaves a line that is all update to the log, and one with none to the flow, as they were', () => {
    const harm = fight('Rat 2 takes 8 slashing damage.');
    expect(ScreenEconomy.parted(harm)).toEqual([{ ...harm, update: true }]);
    expect(ScreenEconomy.parted(fight('Rat 1 falls.'))).toEqual([fight('Rat 1 falls.')]);
    expect(ScreenEconomy.parted({ text: 'Aud gains 25 experience.', kind: 'event' })[0]!.update).toBe(true);
  });
});
