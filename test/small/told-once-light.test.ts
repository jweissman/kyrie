import { describe, expect, it } from 'bun:test';
import { Narration } from '../../src/presentation/narration';

// One light lit is told once (OR-8400): the act's own line and its light's beginning said it twice in other articles
// on every first hour's first dark ("Odo lights your torch." and "Odo lights a torch."). A line said again in other
// articles is said once, the first kept; a fight's blows are each their own, and lines that differ in more are kept.
describe('a line said again in other articles', () => {
  it('is told once, the first kept, and a fight\'s blows and different lines stay', () => {
    const line = (text: string, kind = 'event') => ({ text, kind });
    expect(Narration.once([line('Odo lights your torch.'), line('The steps come out on a ledge.'),
      line('Odo lights a torch.')]).map(l => l.text)).toEqual(['Odo lights your torch.', 'The steps come out on a ledge.']);
    expect(Narration.once([line('Odo hits the spirit.', 'fight'), line('Odo hits the spirit.', 'fight')])).toHaveLength(2);
    expect(Narration.once([line('Odo lights a torch.'), line('Odo lights a candle.')])).toHaveLength(2);
  });
});
