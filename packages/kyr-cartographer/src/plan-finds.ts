import { Chance } from './chance';
import { Furnisher } from './furnisher';
import { Ground } from './ground';
import type { FloorPlan } from './plan-types';
import type { Motif } from './prop-patterns';
import { Stage } from './stage';

export interface Find { id: string; draw: Motif }

// Loose things in sight. Work against the whole floor so a hidden door stays clear too. A full room can
// leave one off the drawing. The room's list always has it.
export class PlanFinds {
  static of(plan: FloorPlan, here: string, finds: readonly Find[]): FloorPlan {
    const room = plan.rooms.find(r => r.id === here);
    if (!room || !finds.length) { return plan; }
    const ground = new Ground(plan.width, plan.height);
    const doors = Furnisher.doors(room, { ground, ways: plan.ways, leaving: plan.leaving });
    const fixtures = [...plan.fixtures];
    for (const { id, draw } of finds) {
      if (fixtures.some(f => f.of === id)) { continue; }
      const stage = new Stage(ground, room, doors, new Chance(id));
      for (const f of fixtures) { if (f.room === here) { stage.fixtures.push(f); } }
      stage.hold(stage.fixtures.flatMap(f => ground.squares(f.at)));
      stage.hold(plan.leaving.flatMap(l => ground.squares(l.at)));
      stage.hold(room.squares.filter(s => plan.floor[s] === 'water' || plan.floor[s] === 'missing'));
      const n = stage.fixtures.length;
      stage.set({ kind: 'find', how: 'strewn' });
      const placed = stage.fixtures[n];
      if (placed) {
        const prop = { name: draw, parts: [{ draw, at: [0, 0, 1, 1], lift: 0.04, turn: 0 }] } as const;
        fixtures.push({ ...placed, of: id, prop });
      }
    }
    return { ...plan, fixtures };
  }
}
