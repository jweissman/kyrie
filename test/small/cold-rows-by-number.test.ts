import { expect, it } from 'bun:test';
import { copyFileSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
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
// News that only stays where it was is no news told again: three judges had read one find of coins as three (OR-14264).
it('marks what stood on the page before the move apart from what is new, after a move as in the whole log', () => {
  const log = join(mkdtempSync(join(tmpdir(), 'cold-')), 'out.jsonl');
  const said = (n: number, ...lines: string[]) =>
    JSON.stringify({ turn: n, scene: { lines }, offer: { primary: [], rest: [] } });
  writeFileSync(log, `${said(1, 'You take eight coin.')}\n${said(2, 'You take eight coin.', 'The door will not lift.')}\n`);
  const lines = (...args: string[]) => Bun.spawnSync(['python3', 'scripts/cold-play/show.py', log, ...args]).stdout.toString()
    .split('\n').map(l => l.trim()).filter(l => /^[>=] /.test(l));
  expect(lines()).toEqual(['> You take eight coin.', '= You take eight coin.', '> The door will not lift.']);
  expect(lines('after', '1')).toEqual(['= You take eight coin.', '> The door will not lift.']);
});
it('notes beside a row no other row whose words begin with its own, and says what was asked before it is done (OR-14269)', () => {
  const log = join(mkdtempSync(join(tmpdir(), 'cold-')), 'out.jsonl');
  writeFileSync(log, `${JSON.stringify({ turn: 33, asks: 'Break the box',
    scene: { lines: ['Joyce', 'Joyce: light a candle', 'Break the boxIt breaks what is inside.'] },
    offer: { primary: rows(['joyce', 'Joyce'], ['light', 'Joyce: light a candle'], ['break', 'Break the box']), rest: [] } })}\n`);
  const said = Bun.spawnSync(['python3', 'scripts/cold-play/show.py', log]).stdout.toString().split('\n').map(l => l.trim());
  expect(said).toContain('1  Joyce');
  expect(said).toContain('2  Joyce: light a candle');
  expect(said).toContain('3  Break the box · It breaks what is inside.');
  expect(said.find(l => l.startsWith('(not done yet'))).toContain('Break the box');
});
it('sends nothing on that is no move, and says so (OR-14267)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'cold-'));
  for (const f of ['send.sh', 'show.py']) { copyFileSync(`scripts/cold-play/${f}`, join(dir, f)); }
  writeFileSync(join(dir, 'out.jsonl'), `${JSON.stringify(turn)}\n`); writeFileSync(join(dir, 'lines.txt'), '');
  const said = Bun.spawnSync(['bash', join(dir, 'send.sh'), 'show']).stdout.toString();
  expect([said.startsWith('No such move: show.'), readFileSync(join(dir, 'lines.txt'), 'utf8')]).toEqual([true, '']);
});
