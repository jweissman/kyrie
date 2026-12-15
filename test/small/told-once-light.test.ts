import { describe, expect, it } from 'bun:test';
import { Narration } from '../../src/presentation/narration';

// One light lit is told once (OR-8400): the act's own line and its light's beginning said it twice in other articles
// on every first hour's first dark ("Odo lights your torch." and "Odo lights a torch."). The light's beginning is a
// condition begun by using the torch (used), which the act's own words name (names): told by them already, kept first.
// Known by what each line is, never by their words compared in other articles (OR-5203): a line said twice in the same
// words is said once; a fight's blows are each their own, and lines that only read alike are kept.
describe('a line said again in other articles', () => {
  it('is told once, the first kept, and a fight\'s blows and different lines stay', () => {
    const line = (text: string, kind = 'event') => ({ text, kind });
    const lit = { ...line('Odo lights your torch.', 'telling'), names: ['odo', 'torch_1'] };
    expect(Narration.once([lit, line('The steps come out on a ledge.'), { ...line('Odo lights a torch.'), used: 'torch_1' }])
      .map(l => l.text)).toEqual(['Odo lights your torch.', 'The steps come out on a ledge.']);
    expect(Narration.once([line('The steps come out.'), line('The steps come out.')])).toHaveLength(1);
    expect(Narration.once([line('Odo hits the spirit.', 'fight'), line('Odo hits the spirit.', 'fight')])).toHaveLength(2);
    expect(Narration.once([line('Odo lights a torch.'), line('Odo lights a candle.')])).toHaveLength(2);
  });
  it('keeps a light another thing began, and lines alike in their words that are not', () => {
    const line = (text: string, kind = 'event') => ({ text, kind });
    const lit = { ...line('Odo lights your torch.', 'telling'), names: ['odo', 'torch_1'] };
    expect(Narration.once([lit, { ...line('Odo lights a torch.'), used: 'torch_2' }])).toHaveLength(2);
    expect(Narration.once([line('Odo lights your torch.', 'telling'), line('Odo lights a torch.')])).toHaveLength(2);
  });
});
