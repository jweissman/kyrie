import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { RoundBeats } from '../../src/ui/round-beats';
import { FightPlay } from '../../web/reader/stage/fight-play';
import type { CombatantRow, CombatScreen } from '../../src/presentation/screen-types';

// A round is seen blow by blow (OR-11158, DR-401; the owner, 24 December: "it just needs a lot more energy"): what came
// since the company last chose, an exchange at a time, each bar where that blow left it, nothing said before its time.
const row = (id: string, name: string, hp: number, down = false): CombatantRow => ({ id, name, line: '', hp, maxHp: 12,
  mana: 0, maxMana: 0, statuses: [], acting: false, down });
const told = (n: number, actor: string, more: object = {}) => ({ n, actor, text: `line ${n}`, detail: '', round: 1,
  ...more });
// Ama strikes the first rat down; the second misses her, then the third bites her hard; and the fight is asked again.
const combat = { you: 'ama', turn: 5, round: 2, outcome: null, ours: true, whose: 'Your turn',
  coming: ['The rat circles.'],
  foes: [row('r1', 'the rat', 0, true), row('r2', 'the rat', 9)], allies: [{ ...row('ama', 'Ama', 5), acting: true }],
  exchanges: [told(3, 'r2'), told(4, 'ama', { struck: [{ id: 'r1', amount: 7, heavy: true, felled: true }] }),
    told(5, 'r1', { missed: ['ama'] }), told(6, 'r2', { struck: [{ id: 'ama', amount: 4, heavy: true }] })],
} as unknown as CombatScreen;
const since = { seen: 4, hp: { r1: 7, r2: 9, ama: 9 } };
describe('a round seen blow by blow', () => {
  const beats = RoundBeats.of(combat, since);
  it('is what came since the company last chose, an exchange at a time, each bar where its blow left it', () => {
    expect(beats.map(b => [b.n, b.actor, b.hp.r1, b.hp.ama]))
      .toEqual([[4, 'ama', 0, 9], [5, 'r1', 0, 9], [6, 'r2', 0, 5]]);
    expect(RoundBeats.of(combat)).toEqual([]);
    expect(RoundBeats.of(combat, { ...since, seen: 7 })).toEqual([]);
  });
  it('shows the fight as it stood when each had fallen, and says nothing before its time', () => {
    const [first] = beats.map(b => RoundBeats.at(combat, b));
    expect(first!.exchanges.map(e => e.n)).toEqual([3, 4]);
    expect(first!.allies.map(a => [a.hp, a.acting, a.down])).toEqual([[9, true, false]]);
    expect(first!.foes.map(f => [f.hp, f.down])).toEqual([[0, true], [9, false]]);
    expect(first!.whose).toBe('You act');
    expect(first!.coming).toBeUndefined();
    expect(RoundBeats.at({ ...combat, outcome: 'victory', after: ['It is over.'] }, beats[0]!))
      .toMatchObject({ outcome: null, ours: false });
    expect(RoundBeats.at(combat, beats[2]!).whose).toBe('The rat acts');
  });
  it('marks who leans to the blow, who is struck and how hard, and what it cost them, or that it missed', () => {
    const cost = (at: number, id: string) => renderToStaticMarkup(
      createElement(FightPlay.Cost, { beat: beats[at], id }));
    expect([FightPlay.marks(beats[0], 'ama'), FightPlay.marks(beats[0], 'r1')]).toEqual([' leans', ' struck hard']);
    expect(FightPlay.marks(beats[1], 'ama')).toBe('');
    expect(cost(0, 'r1')).toContain('−7');
    expect(cost(1, 'ama')).toContain('miss');
    expect(cost(1, 'r2')).toBe('');
  });
  it('lasts a few seconds at the most, however many rounds were fought on', () => {
    expect(FightPlay.lasts(3)).toBe(FightPlay.ms.beat);
    expect(FightPlay.lasts(12) * 12).toBeLessThanOrEqual(FightPlay.ms.whole);
  });
});
