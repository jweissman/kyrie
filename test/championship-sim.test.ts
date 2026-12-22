import { describe, expect, it } from 'bun:test';
import { ChampionshipSim } from '../scripts/championship-sim';

describe('separate and complete championship arenas', () => {
  it('builds four executable catalog pools and cross-category pairs', () => {
    const report = ChampionshipSim.report('championship-test');
    expect(Object.keys(report.arenas)).toEqual(['perks', 'abilities', 'gear', 'other']);
    expect(report.arenas.perks.length).toBeGreaterThan(0);
    expect(report.arenas.abilities.length).toBeGreaterThan(300);
    expect(report.arenas.gear.length).toBeGreaterThan(50);
    expect(report.arenas.other.length).toBeGreaterThan(50);
    expect(report.pairs.every(pair => pair.arenas[0] !== pair.arenas[1])).toBe(true);
  });

  it('builds a complete top-ranked loadout from all four arena categories', () => {
    const report = ChampionshipSim.report('complete-test');
    expect(report.complete).toHaveLength(1);
    expect(report.complete[0]!.id).toBe('complete:top-ranked');
    expect(report.complete[0]!.components).toEqual(expect.arrayContaining([
      'arena:perks', 'arena:abilities', 'arena:gear', 'arena:other',
    ]));
  });

  it('returns true triples spanning three of the four arenas', () => {
    const report = ChampionshipSim.report('triple-test');
    expect(report.triples.length).toBeGreaterThanOrEqual(4);
    expect(report.triples.every(triple => triple.ids.length === 3
      && triple.arenas.length === 3
      && new Set(triple.arenas).size === 3)).toBe(true);
  });
});
