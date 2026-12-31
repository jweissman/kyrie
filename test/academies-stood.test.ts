import { describe, expect, it } from 'bun:test';
import type { Structure } from 'kyr-cartographer';
import { GreatStood } from './support/great-stood';

// An academy as a place is drawn from its patterns, stood up as the building it is (OR-13881): colleges, each about a
// court of its own, on a great court, along a walk or on either hand of one; behind a gatehouse of one of four fronts.
class Academies {
  private static box({ rooms }: Structure, id: string): readonly [x: number, y: number, w: number, h: number] {
    const { outline } = rooms.find(r => r.id === id)!, [xs, ys] = [0, 1].map(i => outline.map(p => p[i as 0 | 1]));
    const [x, y] = [xs!.reduce((a, b) => Math.min(a, b)), ys!.reduce((a, b) => Math.min(a, b))];
    return [x, y, xs!.reduce((a, b) => Math.max(a, b)) - x, ys!.reduce((a, b) => Math.max(a, b)) - y];
  }
  // How its colleges lie: with a walk, whether that goes across or up from whoever comes; or about a great court.
  static plan(academy: Structure): string {
    const walk = academy.rooms.find(r => /long walk/.test(r.name));
    if (!walk) { return 'a great court'; }
    const [gx, gy, gw, gh] = this.box(academy, academy.rooms[0]!.id), [x, y, w, h] = this.box(academy, walk.id);
    const middle = [Math.abs(gx + gw / 2 - x - w / 2), Math.abs(gy + gh / 2 - y - h / 2)] as const;
    return (w > h) === (middle[1] >= middle[0]) ? 'a walk across' : 'a walk up';
  }
  // How the gate stands to the hall behind it and the two rooms of that.
  static front(academy: Structure): string {
    const [gate, hall, ...rest] = ['the gate', 'the gate-hall', 'the guard-room', "the porter's lodge"]
      .map(name => this.box(academy, academy.rooms.find(r => r.name === name)!.id));
    const across = gate![1] + gate![3] <= hall![1] || hall![1] + hall![3] <= gate![1] ? 0 : 1, long = across ? 3 : 2;
    const side = rest.map(r => Math.sign(r[across] - hall![across])), broad = gate![long] > hall![long];
    return side[0] === side[1] ? 'both on one hand' : broad ? 'broad' : rest[0]![long === 2 ? 3 : 2] > 8 ? 'forward' : 'between';
  }
  static counted(all: readonly string[]): Record<string, number> {
    return Object.fromEntries([...Map.groupBy(all, a => a)].map(([k, own]) => [k, own.length]));
  }
}

describe('an academy stood up from its rooms and what joins them', () => {
  const { stood, wrong } = GreatStood.all({ kind: 'academy', land: 'forest', principle: 'colleges about courts', theme: 'temple' });
  it('has every room and every way, by two hundred keys, and no passage that goes far', () => {
    expect(wrong).toEqual([]);
    expect(stood.length).toBe(GreatStood.keys);
  });
  it('is of one plan or another, and has one of four fronts', () => {
    const plans = Academies.counted(stood.map(a => Academies.plan(a)));
    const fronts = Academies.counted(stood.map(a => Academies.front(a)));
    expect(Object.keys(plans).sort()).toEqual(['a great court', 'a walk across', 'a walk up']);
    expect(Object.keys(fronts).sort()).toEqual(['between', 'both on one hand', 'broad', 'forward']);
    // None of them is so common that the rest are seldom seen.
    for (const n of [...Object.values(plans), ...Object.values(fronts)]) { expect(n).toBeWithin(15, 140); }
  });
});
