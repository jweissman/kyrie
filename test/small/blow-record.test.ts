import { describe, expect, it } from 'bun:test';
import { Battle } from '../../src/battle';
import { Content } from '../../src/content';
import { Tactics } from '../../src/tactics';
import { BlowRecords, type BlowRecord } from '../../src/blows/blow-record';
import { CombatTelling } from '../../src/ui/combat-telling';
import { CombatModel } from '../../src/ui/combat-model';
import { FightRecord } from '../../src/ui/fight-record';
import { FightChange } from '../../src/fight-change';
import type { CombatEvent, Fighter, Scenario } from '../../src/model';
import { BlowContract } from '../support/blow-contract';

// Each blow's line is rendered from its record (BlowRecords, OR-10210), and the record is the body's own: per blow,
// never by the last blow alone (ToldContract.wounds). Over seeded fights of every calling against a band, played by
// the tactics on both sides:
// - each record finds its target as the one before it left them (their hit points before, the last record's after),
//   and the last leaves them as the fight does;
// - each line says of a blow only what its record holds: a blow that landed and wounded "for" its number, one that
//   missed a miss, and no number in it that none of its records holds (impatient-presser-v3-2: "catches Aled Hale, for
//   3" read beside "misses Aled Hale");
// - a mending told on the line where it happens, with its amount;
// - what the line marks as struck, and what the fight's sum says it cost (FightChange), are the records' sums.
const company = ['warrior', 'cleric', 'mage', 'thief'];
const scenario = (seed: string, n: number): Scenario => {
  const content = new Content(`${seed}:generation`);
  return { id: 'blows', abilities: Content.abilities, combatants: [
    ...company.slice(0, 2 + n % 3).map((c, i) => content.character(c, `ours-${i}`, 'fighters')),
    ...[0, 1, 2].slice(0, 1 + n % 3).map(i => n % 2 ? content.character('warrior', `foe-${i}`, 'goblins')
      : content.character('commoner', `foe-${i}`, 'goblins', 'goblin'))] };
};
const fight = (n: number) => {
  const seed = `blows:${n}`, s = scenario(seed, n), battle = new Battle(s, seed, 300);
  const begun = new Map(s.combatants.map(f => [f.id, f.hp]));
  while (battle.acting) { battle.step(Tactics.choose(battle.view, battle.offered)); }
  return { battle, begun };
};
const chained = BlowContract.chained.bind(BlowContract), lied = BlowContract.lied.bind(BlowContract);
describe('each blow told from its record', () => {
  it('finds each fighter as the blow before left them, and says only what its record holds', () => {
    let blows = 0, lines = 0, mended = 0;
    for (let n = 0; n < 24; n++) {
      const { battle, begun } = fight(n), events = battle.events, state = battle.state;
      expect(chained(events, begun, state.combatants)).toEqual([]);
      for (const t of CombatTelling.exchanges(events, state)) {
        const records = t.blows ?? [];
        blows += records.length; lines++; mended += records.filter(r => r.healed).length;
        expect(lied(t.text, records)).toEqual([]);
        const struck = new Map<string, number>();
        for (const r of records.filter(x => x.applied > 0)) {
          struck.set(r.whom, (struck.get(r.whom) ?? 0) + r.applied);
        }
        expect(new Map((t.struck ?? []).map(s => [s.id, s.amount]))).toEqual(struck);
      }
      const ours = state.combatants.filter(f => f.team === 'fighters'), sum = FightChange.of(events, ours);
      const records = BlowRecords.of(events);
      for (const f of ours) {
        expect(sum.get(f.id)!.wounded).toBe(records.filter(r => r.whom === f.id).reduce((k, r) => k + r.applied, 0));
        expect(sum.get(f.id)!.healed).toBe(records.filter(r => r.whom === f.id).reduce((k, r) => k + r.healed, 0));
      }
    }
    // Enough of each to mean something: blows and mendings by the hundred.
    expect(blows).toBeGreaterThan(300);
    expect(lines).toBeGreaterThan(200);
    expect(mended).toBeGreaterThan(5);
  });
  // The breach it would name: a line that says a number its records do not hold, a blow found otherwise than left.
  it('names a line that says what its record does not, and a body found otherwise than the blow before left it', () => {
    const bite: BlowRecord = { at: 0, by: 'rat', whom: 'aled', attack: true, landed: true, rolled: 3, applied: 3,
      healed: 0, before: 15, after: 12, fell: false, told: 3, harms: [1] };
    expect(lied('The rat’s gnawing bite catches Aled Hale, for 3.', [bite])).toEqual([]);
    expect(lied('The rat’s gnawing bite misses Aled Hale.', [bite])).toHaveLength(1);
    expect(lied('The rat’s gnawing bite catches Aled Hale, for 5.', [bite])).toHaveLength(2);
    const wind = { ...bite, by: 'aled', attack: false, landed: false, applied: 0, healed: 4, before: 8, after: 12, told: 4 };
    expect(lied('Aled uses Second Wind. Aled recovers 4.', [wind])).toEqual([]);
    expect(lied('Aled uses Second Wind.', [wind])).toEqual(['"Aled uses Second Wind." leaves out a mending of 4']);
    const events: CombatEvent[] = [
      { type: 'damage', turn: 1, actor: 'rat', target: 'aled', rolled: 3, amount: 3, hp: 12 },
      { type: 'damage', turn: 2, actor: 'rat', target: 'aled', rolled: 2, amount: 2, hp: 11 }];
    expect(chained(events, new Map([['aled', 15]]), [{ id: 'aled', hp: 11 } as Fighter])).toEqual(['aled at 12, a blow found 13']);
  });
});
// The fight's shown telling only grows, across a long fight's every frame (FightRecord: OR-10180): no exchange once
// drawn is drawn otherwise, each frame its telling before grown at its end.
describe('a long fight\'s shown telling', () => {
  it('is never rewritten', () => {
    const was = FightRecord.rewritten;
    {
      const seed = 'long:5', s = scenario(seed, 5);
      // Life enough for sixty frames even with the opening volleys of spells, each drawing the whole telling again: the
      // hundred and seventeen of seven times their life had been drawn for twice the cost.
      for (const f of s.combatants) { f.maxHp *= 4; f.hp = f.maxHp; }
      const battle = new Battle(s, seed, 600);
      let shown: { n: number; text: string }[] = [], frames = 0;
      // Drawn as the page draws it, at each of the company's turns and as it ends.
      while (battle.acting) {
        battle.step(Tactics.choose(battle.view, battle.offered));
        if (battle.acting && !battle.playerControls(battle.acting)) { continue; }
        const now = CombatModel.build(battle, undefined, undefined, { quick: true }).exchanges;
        expect(now.slice(0, shown.length).map(e => [e.n, e.text])).toEqual(shown.map(e => [e.n, e.text]));
        shown = now; frames++;
      }
      expect(frames).toBeGreaterThan(60);
    }
    expect(FightRecord.rewritten).toBe(was);
  });
});
