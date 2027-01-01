import { expect, it } from 'bun:test';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// What the blind player is shown and presses (scripts/cold-play/show.py): the page's rows by number, the rest folded,
// and a number or an aim's turned into the move the runner reads (OR-14220).
const rows = (...of: [string, string][]) => of.map(([id, label]) => ({ id, label }));
const turn = { turn: 8, moment: 'explore', at: 'the bone-house', did: 'To the bone-house',
  scene: { lines: ['A beetle with two red lamps.', 'Attack the beetleShould be won', 'More ways…'] },
  offer: { primary: rows(['attack(beetle)', 'Attack the beetle'], ['place:more', 'More ways…']),
    rest: rows(['follow:lamp', 'Hang the lamp'], ['pack/0:Put in the candle a rotted pack', 'Put in the candle'],
      ['wait', 'Wait an hour']) },
  aims: [{ id: 'edith', text: 'Find Edith.', followed: true }, { id: 'lamp', text: 'Hang the lamp.' }] };
const file = join(mkdtempSync(join(tmpdir(), 'cold-')), 'out.jsonl');
writeFileSync(file, `${JSON.stringify(turn)}\n${JSON.stringify({ turn: 8, error: 'No choice x' })}\n`);
const show = (...args: string[]) => {
  const p = Bun.spawnSync(['python3', 'scripts/cold-play/show.py', file, ...args]);
  return [p.stdout, p.stderr].map(b => b.toString()).join('').split('\n').map(l => l.trim()).filter(Boolean);
};

it('draws each row once, by its number, with what stands beside it, and folds the rest', () => {
  expect(show().slice(0, 8)).toEqual(['== turn 8 explore | at the bone-house | None', '(you pressed: To the bone-house)',
    '> A beetle with two red lamps.', 'aim Find Edith. (followed)', 'aim a1 Hang the lamp.',
    '1  Attack the beetle · Should be won', '2  More ways…', "(3 more behind the page's other rows and marks: more)"]);
  expect(show('more')).toEqual(['3  Hang the lamp', '5  Wait an hour', '(and 1 rows that put one thing in one pack)']);
});
it('takes a row by its number, and an aim by its own, and says where there is none', () => {
  expect(['1', '5', 'a1'].map(n => JSON.parse(show('pick', n)[0]!)))
    .toEqual([{ act: 'attack(beetle)' }, { act: 'wait' }, { follow: 'lamp' }]);
  expect(show('pick', '9')).toEqual(['No row 9: the page has 1 to 2, and 3 to 5 under more, and aims a1 to a1.']);
});
