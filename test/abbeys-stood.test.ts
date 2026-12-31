import { describe, expect, it } from 'bun:test';
import { PlanChecks, PlanWalked, StructurePlan, StructureStood, StructureWalked, type Structure } from 'kyr-cartographer';
import record from '../packages/kyr-cartographer/test/structures/abbey.json';
import stands from '../data/generation/stands.json';
import { PlaceFiles } from '../src/cli/place-file';
import { PlaceCensus } from '../src/topology/place-census';
import { PlaceTemplates, type PlaceDrawn } from '../src/topology/place-templates';
import { StoodPlaces, type StandRole } from '../src/topology/stood-places';

// An abbey as a place is drawn from its patterns (OR-13990), stood up as the building it is (OR-13991): every room and
// every way of it there, by two hundred keys, on the ground and under it, and none laid out by a passage that goes far.
class Abbeys {
  static readonly far = 16;
  static drawn(): readonly PlaceDrawn[] {
    const { tables, templates, making } = PlaceFiles.read('doc/authoring/examples/patterns.json');
    return PlaceCensus.of(new PlaceTemplates(tables, templates, { ...making, laid: false }), 'abbey').drawn;
  }
  static stood({ graph }: PlaceDrawn, seed: number): Structure | undefined {
    const roles = stands.roles as unknown as Record<string, StandRole>;
    return StructureStood.of(StoodPlaces.asked(graph, roles, { id: `abbey_${seed}`, kind: 'abbey', land: 'forest',
      principle: 'walks about a garth', theme: 'temple', seed }));
  }
  // What is wrong with it by every check there is of a building, on each of its floors.
  static wrong(structure: Structure): string[] {
    return [...StructureWalked.wrong(structure), ...[0, -1].flatMap(floor => {
      const plan = StructurePlan.of(structure, { floor });
      return [...PlanChecks.wrong(plan), ...PlanWalked.wrong(plan)];
    })];
  }
  // How long the longest of its passages is, in squares.
  static passage({ ways }: Structure): number {
    return ways.filter(w => w.kind === 'passage').reduce((most, { mouth }) => Math.max(most, mouth.reduce((n, line) => {
      const [xs, ys] = [0, 1].map(i => line.map(p => p[i as 0 | 1]).sort((a, b) => a - b));
      return n + Math.max(xs!.at(-1)! - xs![0]!, ys!.at(-1)! - ys![0]!);
    }, 0)), 0);
  }
}

describe('an abbey stood up from its rooms and what joins them', () => {
  it('has every room and every way, by two hundred keys, and no passage that goes far', () => {
    const all = Abbeys.drawn(), wrong: string[] = [];
    expect(all.length).toBe(PlaceCensus.keys);
    for (const [i, drawn] of all.entries()) {
      const stood = Abbeys.stood(drawn, i + 1);
      if (!stood) { wrong.push(`${i} does not stand`); continue; }
      wrong.push(...Abbeys.wrong(stood).map(w => `${i}: ${w}`));
      // The land before the gate is no room of it.
      if (stood.rooms.length !== drawn.graph.places.length - 1) { wrong.push(`${i} has not all its rooms`); }
      if (Abbeys.passage(stood) > Abbeys.far) { wrong.push(`${i} has a passage that goes far`); }
    }
    expect(wrong).toEqual([]);
  }, 90_000);
  it('is kept as a record that is as true as those that are drawn', () => {
    expect(Abbeys.wrong(record as unknown as Structure)).toEqual([]);
  });
});
