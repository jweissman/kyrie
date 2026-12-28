import { describe, expect, it } from 'bun:test';
import { AimBesides } from '../../src/presentation/aim-besides';
import { HeldActs } from '../../src/presentation/held-acts';
import type { Promoted, Why } from '../../src/presentation/glance-types';

// Where the page says that the aim's way on is at a risk, what else is at a risk comes after what is not (OR-13097).
// At the hall of the bones, the aim's way on by the long gallery into a hard fight, the first of a warrior's rows was
// the way into the mourners' hall, as hard a fight and no step of his aim's, over a mark in the stones to be made out
// and a man with a broken leg to be got up. Whoever took the rows as they came fell there, with both friends
// (test/features/character/first-hour, s0). Taken in this order he got the man home, slept, and came to the third
// level.
const row = (choice: string, why: Why, risk = false): Promoted => ({ choice, label: choice, why, facets: [], tier: 2,
  aspects: [], .../^exit:/.test(choice) ? { exit: choice } : {},
  marks: risk ? [{ kind: 'fight', said: 'a hard fight', danger: 'hard', ask: true }] : [] });
const names = (acts: Promoted[]) => acts.map(a => a.choice);
const mourners = row('exit:mourners', 'deeper', true), mark = row('mark', 'own'), back = row('exit:stair', 'retreat');
const gallery = row('exit:gallery', 'held', true), lift = row('follow:lift', 'held');
describe('what is at a risk, beside the aim\'s way at one', () => {
  it('comes after what is here at none, and before the way back', () => {
    expect(names(AimBesides.risksLast([mourners, mark, back], gallery))).toEqual(['mark', 'exit:mourners', 'exit:stair']);
    expect(names(AimBesides.risksLast([mourners, back], gallery))).toEqual(['exit:mourners', 'exit:stair']);
    expect(names(AimBesides.risksLast([gallery, mark], gallery))).toEqual(['exit:gallery', 'mark']);
  });
  it('comes after other work to take up', () => {
    const led = HeldActs.with({ acts: [mark, mourners, gallery], pull: lift, before: HeldActs.idle,
      continuance: { kind: 'frontier', said: 'Your aim\'s way on is to the gallery, at a risk.' } });
    expect(names(led).slice(0, 3)).toEqual(['mark', 'follow:lift', 'exit:mourners']);
  });
  it('is no way back or out, nor one that asks nothing', () => {
    expect([mourners, row('exit:far', 'deeper'), row('exit:out', 'out', true), mark].map(a => AimBesides.risks(a)))
      .toEqual([true, false, false, false]);
  });
});
