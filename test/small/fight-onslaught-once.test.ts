import { describe, expect, it } from 'bun:test';
import type { Campaign } from '../../src/campaign/campaign';
import { FightBegun } from '../../src/presentation/fight-begun';

// A fight begun by drawing its foes out tells their onslaught once (OR-2965: cold rounds D1 and D2, 29 November): the
// world's event "The ferocious dead of the mound come at you without a sound." had been said as its own line and
// again as the last words of the draw-out's result under it, on every page of the fight. Setting-independent: the
// fight's opening lines as FightBegun reads them from the last thing told, a fragment of the story alone.
describe('the fight\'s opening lines', () => {
  const told = (perceptions: string[], response?: string) => ({ history: [{ perceptions: perceptions
    .map(text => ({ kind: 'event', text })), ...response ? { response } : {} }] }) as unknown as Campaign;
  const onslaught = 'The ferocious dead of the mound come at you without a sound.';
  it('say the onslaught once where the act that drew it out ends on it', () => {
    const lines = FightBegun.lines(told([onslaught], `You make a noise at the way in, and step back to wait, weapons out. Something comes. ${onslaught}`), 0);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toEndWith(onslaught);
    expect(lines.join(' ').split(onslaught)).toHaveLength(2);
  });
  it('say it once after words that failed, too', () => {
    const lines = FightBegun.lines(told([onslaught], `You say you are after the same thing. You are taken at your word. ${onslaught}`), 0);
    expect(lines.join(' ').split(onslaught)).toHaveLength(2);
  });
  it('keep the onslaught alone, and two lines that are not one another\'s', () => {
    expect(FightBegun.lines(told([onslaught]), 0)).toEqual([onslaught]);
    expect(FightBegun.lines(told(['The rats boil out of the runs.'], 'You lift the lid.'), 0))
      .toEqual(['The rats boil out of the runs.', 'You lift the lid.']);
  });
});
