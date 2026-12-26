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
  // A light that ran out in the act that drew the fight is told as it opens, after the roll and before the onslaught:
  // the page had opened "in the dark" with no word why (impatient-presser-v3-7, P125; OR-11888).
  it('say what ran out before a blow fell, and nothing that ended in the fight', () => {
    const out = { type: 'expire', turn: 68, actor: 'candle', target: 'p', detail: 'candlelit' };
    const by = (combat: object[]) => ({ history: [{ combat, response: onslaught }], module: { entities: [] },
      readout: { creatures: [{ id: 'p', name: 'Aled' }], partyIds: ['p'] } }) as unknown as Campaign;
    expect(FightBegun.lines(by([out]), 0)).toEqual(['Your candle burns down to nothing.', onslaught]);
    expect(FightBegun.lines(by([{ type: 'initiative', turn: 1, order: [] }, out]), 0)).toEqual([onslaught]);
  });
  // A fight the company began by its own Attack opens on that, not on a line of hit points (OR-749: the footpads in
  // the road at the fen of Addermoss, the ossuary's adders: test/iscoed-cold-four's replay).
  it('open on the company falling on its foe, where it began the fight', () => {
    expect(FightBegun.lines(told([]), 1, 'Attack the footpads')).toEqual(['You fall on the footpads.']);
    expect(FightBegun.lines(told([]), 1, 'Attack an adder')).toEqual(['You fall on the adder.']);
    expect(FightBegun.lines(told(['Two footpads come at you.']), 0, 'Attack the footpads')).toEqual(['Two footpads come at you.']);
  });
});
