import { expect, it } from 'bun:test';
import { FightRecord } from '../../src/ui/fight-record';

// The fight's telling as shown is kept for the fight, and only grows (OR-10180; narration is durable): an exchange
// once drawn is drawn the same after it, whatever the events told again would say of it; what came after is added at
// its end, numbered on. Every client draws the exchanges CombatModel keeps so (impatient-presser-v3-1, P17-P18: the
// round's log had seemed to lose a bite it had told).
it('keeps each exchange as it was shown, and adds only at the end', () => {
  const battle = {}, was = FightRecord.rewritten;
  const bite = { n: 0, text: 'The rat’s bite catches Aled, for 3.', detail: 'd20 20' };
  expect(FightRecord.kept(battle, [bite])).toEqual([bite]);
  const grown = [bite, { n: 1, text: 'The rat’s bite misses Aled.', detail: 'd20 10' }];
  expect(FightRecord.kept(battle, grown)).toEqual(grown);
  expect(FightRecord.rewritten).toBe(was);
  // Told again in other words: the words shown stand; what is new comes after them.
  const told = FightRecord.kept(battle, [{ ...bite, text: 'The rat bites Aled.' }, grown[1]!,
    { n: 2, text: 'Aled cleaves the rat.', detail: '' }]);
  expect(told.map(e => [e.n, e.text])).toEqual([[0, bite.text], [1, grown[1]!.text], [2, 'Aled cleaves the rat.']]);
  expect(FightRecord.rewritten).toBe(was + 1);
});
