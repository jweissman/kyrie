import { describe, expect, it } from 'bun:test';
import { ScreenEconomy } from '../../src/presentation/screen-economy';
import { ToldLines } from '../../src/presentation/told-lines';
import { CombatTelling } from '../../src/ui/combat-telling';
import type { ExchangeLine } from '../../src/presentation/narrator';
import type { BattleState, CombatEvent } from '../../src/model';

// A fight pressed on to its end tells its last act (OR-6306, found by test/small/fight-told-once once a fight's draws
// were keyed by who draws them: in the Atlas's danger green, a warrior's Cleave killed both rats and the flow said
// only "The fight is won."). The blow that ended it came as one line with the harm it did, and a line holding a
// blow's harm was taken whole for an engine update (ScreenEconomy.updated), which the flow never says: the blow and
// both falls with it. The update is now parted from the line by the sentences it was made of (CombatTelling's parted,
// from the events: OR-5203), the harm left to the log; never by its sentences read again for their words.
const state = { combatants: [{ id: 'aud', name: 'Aud', team: 'fighters' }, { id: 'r1', name: 'Rat 1', team: 'goblins' },
  { id: 'r2', name: 'Rat 2', team: 'goblins' }], turn: 0, actor: '', outcome: null } as unknown as BattleState;
const cleave: CombatEvent[] = [
  { type: 'action', turn: 1, command: { actor: 'aud', ability: 'cleave', target: 'r1' } },
  { type: 'attack', turn: 1, actor: 'aud', target: 'r1', success: true, die: 15, need: 10, rolled: 18, toHit: 3,
    armorClass: 12, weapon: 'axe', critical: false },
  { type: 'damage', turn: 1, actor: 'aud', target: 'r1', amount: 10, rolled: 10, hp: 0, damageType: 'slashing' },
  { type: 'death', turn: 1, actor: 'r1' },
  { type: 'damage', turn: 1, actor: 'aud', target: 'r2', amount: 8, rolled: 8, hp: 0, damageType: 'slashing' },
  { type: 'death', turn: 1, actor: 'r2' }] as unknown as CombatEvent[];
// A fight's own line as the narrator makes it of a telling (ActionFeedbackView.made): parted as it was made.
const fight = (text: string, parted?: { told: string; logged: string }): ExchangeLine =>
  ({ text, kind: 'fight', ...parted ? { parted: { made: text, ...parted } } : {} });
describe('a fight\'s last blow, told with the harm it did', () => {
  it('is said, with each fall, and only its harm left to the log', () => {
    const [told] = CombatTelling.exchanges(cleave, state);
    const bark = told!.bark ? ` ${told!.bark}` : '';
    expect(told!.text).toBe('Aud uses Cleave on Rat 1, and it lands, for 10. Rat 1 falls. Rat 2 takes 8 slashing damage. '
      + `Rat 2 falls.${bark}`);
    const lines = [fight('Aud uses Sweeping Strike on Rat 1, and misses.'), fight(told!.text, told!.parted),
      fight('The fight is won.')].flatMap(l => ScreenEconomy.parted(l));
    expect(ToldLines.said(lines).map(l => l.text)).toEqual(['Aud uses Sweeping Strike on Rat 1, and misses.',
      `Aud uses Cleave on Rat 1, and it lands, for 10. Rat 1 falls. Rat 2 falls.${bark}`, 'The fight is won.']);
    expect(lines.filter(l => l.update).map(l => l.text)).toEqual(['Rat 2 takes 8 slashing damage.']);
    expect(lines.some(l => 'parted' in l)).toBe(false);
  });
  it('leaves a line that is all update to the log, and one with none to the flow, as they were', () => {
    const harm: ExchangeLine = { ...fight('Rat 2 takes 8 slashing damage.'), harm: true };
    expect(ScreenEconomy.parted(harm)).toEqual([{ ...harm, update: true }]);
    expect(ScreenEconomy.parted(fight('Rat 1 falls.'))).toEqual([fight('Rat 1 falls.')]);
    expect(ScreenEconomy.parted({ text: 'Aud gains 25 experience.', kind: 'event', update: true })[0]!.update).toBe(true);
    // A line whose words are no longer those it was made with is not parted by them: said as it is.
    const reworded = { ...fight('Aud cleaves both rats.', { told: 'Aud cleaves.', logged: 'Rat 2 takes 8.' }),
      text: 'Aud cleaves both rats.' };
    reworded.parted = { ...reworded.parted!, made: 'Aud uses cleave.' };
    expect(ScreenEconomy.parted(reworded).map(l => [l.text, !!l.update])).toEqual([['Aud cleaves both rats.', false]]);
  });
});
