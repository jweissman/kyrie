import { describe, expect, it } from 'bun:test';
import { AimOrder } from '../../src/presentation/aim-order';
import { AimGold } from '../../src/presentation/aim-gold';
import { AimNeeds } from '../../src/presentation/aim-needs';
import { Tiny } from '../support/tiny';

// The aim's rules in their one order (AimOrder, DR-429): each is asked by its name, once, and the first with an answer
// gives it, so that which of two that would both answer wins is read in the list and nowhere else.
const road = `
  Place road "the road" is room at 0, 0 outdoors.
  Place gate "the gate" is room at 0, 1 outdoors.
  Passage track "the track" is path between road and gate.
  Company party "You" of 1 at road.
  Objective on when not been(party, gate) toward gate "Go to {gate}.".
  Goal false.`;
describe("the aim's rules, in one order", () => {
  it('names each once, and asks what the company needs before what bars it, and that before its gold', () => {
    const names = [...AimOrder.rules, ...AimOrder.led].map(r => r.name);
    expect(new Set(names).size).toBe(names.length);
    expect(['down', 'guard', 'step', 'stands'].map(n => names.indexOf(n)))
      .toEqual(['down', 'guard', 'step', 'stands'].map(n => names.indexOf(n)).sort((a, b) => a - b));
  });
  it('gives the first answer, and asks none after it', async () => {
    const t = await Tiny.start(road, { horizon: [] });
    const asked: string[] = [], rules = [...AimOrder.rules, ...AimOrder.led] as { name: string; of: unknown }[];
    const kept = rules.map(r => r.of as (c: unknown) => unknown);
    rules.forEach((r, i) => { r.of = function heard(c: unknown) { asked.push(r.name); return kept[i]!(c); }; });
    try {
      t.follow('on');
      expect(t.glance.continuance?.kind).toMatch(/^(step|gilded)$/);
    } finally {
      rules.forEach((r, i) => { r.of = kept[i]; });
    }
    expect(asked[0]).toBe('threat');
    expect(['step', 'safe']).toContain(asked.at(-1)!);
  });
  it('is a method of the class that keeps it, by its name', () => {
    expect([AimOrder.rules[0]!.name in AimNeeds, 'misplaced' in AimGold]).toEqual([true, true]);
  });
});
