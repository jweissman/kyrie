import { PlanRelief, StructurePlan, type Picture, type Point, type Structure } from 'kyr-cartographer';

// Two small rooms painted for nobody, so that the painter's script has been run through before a floor is asked for. The
// first floor a painter draws costs it twice what the next does: most of that is the browser learning the script, and
// a few hundredths of a second spent on something small teach it as well as a whole floor would.
export class PlanWarm {
  // How many are painted, by turns of a house and of a ruin, and how large.
  static readonly times = 4;
  private static readonly unit = 8;
  private static box(x: number, y: number, w: number, h: number): Point[] {
    return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  }
  static paint(which: number): Picture {
    return new PlanRelief(StructurePlan.of(PlanWarm.record(which % 2 === 0)), PlanWarm.unit).picture('hall');
  }
  static record(house: boolean): Structure {
    const { box } = PlanWarm;
    return { id: 'warm', kind: 'none', principle: 'none', land: 'forest', theme: house ? 'manor' : 'mossed', made: 'built',
      size: [26, 16], worn: house ? 0 : 0.4,
      rooms: [{ id: 'hall', name: '', was: 'hall', outline: box(2, 2, 9, 8) },
        { id: 'round', name: '', was: 'plain', outline: [[14, 3], [20, 3], [23, 6], [23, 10], [20, 12], [14, 12]] }],
      ways: [{ id: 'door', name: '', a: 'hall', b: 'round', kind: 'door', mouth: [box(10.9, 5, 3.2, 1)] },
        { id: 'out', name: '', a: 'hall', kind: 'gate', mouth: [box(6, 9.9, 1, 1)] }],
      marks: [{ at: box(4, 4, 5, 4), lies: 'carpet', tone: 1 }, { at: box(16, 5, 3, 3), lies: 'water' }],
      fixtures: [{ kind: 'table', room: 'hall', at: [5, 5, 2, 1], facing: 1 },
        { kind: 'hearth', room: 'hall', at: [6, 2, 1, 1], facing: 1 },
        { kind: 'pillar', room: 'round', at: [15, 9, 1, 1], facing: 1 },
        { kind: 'brazier', room: 'round', at: [21, 8, 1, 1], facing: 1 }, { kind: 'tree', at: [17, 13, 2, 2], facing: 1 }] };
  }
}
