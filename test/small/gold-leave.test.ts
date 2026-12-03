import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { MenuTree } from '../../src/frame/menu-tree';
import { Fold } from '../../src/presentation/fold';
import type { Frame } from '../../src/creation/protocol';

// The gold out of a talk (OR-7363). Taken up at the shrine, the brothers' errand's way on was gold outside, and in the
// talk with the shrine-keeper nothing was: five turns asked of him with the leave plain among them (the gold probe over
// the page's seed pool, the order's and the debt's lives alike). Where the aim's step lies beyond the talk (a way, a
// journey, an act of the place's) and nothing to be said there carries it, the leave carries its gold, the fold of
// that step; where something said is the step, the leave stays plain.
const yard = (toward: string) => `
  Place yard "the yard" is room at 0, 0.
  Place barn "the barn" is room at 1, 0.
  Passage gate "the gate" is path between yard and barn.
  Person ostler "the ostler" at yard { Role "ostler, who keeps the yard". }
  Company party "You" of 1 at yard.
  Objective hay when true toward ${toward} "Fetch the hay.".
  Goal false.`;
const leave = async (kyr: string) => {
  const t = await Tiny.start(kyr, { horizon: [] });
  await t.follow('hay');
  const frame = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as Frame) as Frame;
  const asked = MenuTree.question(frame, { kind: 'talk', with: t.screen.people[0]!.id, page: 0, trading: false });
  const talk = asked.talk!, row = talk.rows.find(r => /^take_leave\(|^focus:place$/.test(r.command ?? ''))!;
  return { t, tone: Fold.mark(talk.marks[row.id] ?? [], true)?.tone };
};
describe('the gold out of a talk', () => {
  it('is on the leave where the aim\'s step lies beyond the talk', async () => {
    const { t, tone } = await leave(yard('barn'));
    expect(t.glance.continuance?.kind).not.toBe('frontier');
    expect(tone).toBe('gold');
  });
  it('is not, where the one talked with is the aim\'s step', async () => {
    const { tone } = await leave(yard('ostler'));
    expect(tone).not.toBe('gold');
  });
});
