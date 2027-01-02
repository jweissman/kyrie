import { expect, test } from 'bun:test';
import { HallOrbs } from '../src/survival/hall-orbs';
import { HallMissiles } from '../src/survival/hall-missiles';
import { HallClock } from '../src/survival/hall-clock';
import type { Around } from '../src/survival/hall-standing';
import type { Body, Happening, Place } from '../src/survival/hall-types';
import type { Cast } from '../src/rules/charms';

const foe = (id: string, at: Place): Body => ({ fighter: { id }, at, round: 0.3 }) as unknown as Body;
const cast = { many: 1, large: 1, force: 1, on: [], when: 0, again: 0 } as unknown as Cast;
const about = (foes: Body[]) => {
  const loosed: { to: string; from?: string }[] = [], said: Happening[] = [];
  const around = { player: { at: [0, 0] }, foes: () => foes, casters: () => [[0, 0]], level: () => 1,
    say: (h: Happening) => { said.push(h); },
    looses: (_: Place, to: Body, __: Cast, from?: string) => {
      loosed.push({ to: to.fighter.id, ...from && { from } });
    },
  } as unknown as Around;
  return { around, loosed, said };
};
const run = (of: { on(tick: number): void }, seconds: number, from = 1) => {
  const last = from + Math.round(seconds * HallClock.ticks);
  for (let t = from; t < last; t++) { of.on(t); }
  return last;
};

test('missiles that circle whoever plays gather to three, and all fly at the nearest (OR-14461)', () => {
  const foes: Body[] = [], { around, loosed } = about(foes), orbs = new HallOrbs(around, cast);
  const at = run(orbs, 6);
  expect([orbs.shown.length, loosed.length]).toEqual([3, 0]);
  foes.push(foe('far', [5, 0]), foe('near', [3, 0]));
  orbs.on(at);
  expect([orbs.shown.length, loosed.map(l => l.to)]).toEqual([0, ['near', 'near', 'near']]);
});

test('one of them takes a blow before there are three, and is gone by it (OR-14461)', () => {
  const { around, said } = about([]), orbs = new HallOrbs(around, cast);
  expect(orbs.takes(foe('rat', [1, 0]))).toBe(false);
  run(orbs, 2);
  expect([orbs.shown.length, orbs.takes(foe('rat', [1, 0])), orbs.shown.length]).toEqual([1, true, 0]);
  expect(said.map(s => s.kind)).toEqual(['absorbs']);
});

test('a volley goes one to each who is near, or all of it at whoever struck (OR-14461)', () => {
  const foes = [foe('a', [2, 0]), foe('b', [3, 0]), foe('c', [4, 0])];
  const area = about(foes);
  run(new HallMissiles(area.around, cast), 1);
  expect(area.loosed.map(l => l.to)).toEqual(['a', 'b', 'c']);
  const reaction = about(foes), one = new HallMissiles(reaction.around, cast);
  one.answering = true;
  const at = run(one, 1);
  expect(reaction.loosed).toEqual([]);
  one.blown(foes[2]!, at);
  run(one, 1, at);
  expect(reaction.loosed.map(l => l.to)).toEqual(['c', 'c', 'c']);
});
