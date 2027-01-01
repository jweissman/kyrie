import { Chance } from '../chance';
import { Furnisher } from '../furnisher';
import { Ground } from '../ground';
import type { PlanRoom } from '../plan-types';
import type { Piece } from '../use-book';
import { Stage } from '../stage';
import { StructurePlan } from '../structure-plan';
import type { Structure, StructureFixture, StructureMark } from '../structure-types';
import type { AskedStandRoom, StoodStair } from './stood-asked';
import { Planting } from './planting';
import { RoomForms } from './room-forms';
import { StoodRooms } from './stood-rooms';

interface Told { asked: ReadonlyMap<string, AskedStandRoom>; stand: StoodRooms; stairs: readonly StoodStair[] }

// What stands in the rooms of a building that has been stood up, each thing where there is room for it.
export class StoodFurnished {
  static of(record: Structure, floor: number, { asked, stand, stairs }: Told): Pick<Structure, 'fixtures' | 'marks'> {
    const marks: StructureMark[] = [];
    const plan = StructurePlan.of(record, { floor }), ground = new Ground(plan.width, plan.height);
    const chance = new Chance(record.id);
    // Two parts of one floor are furnished each by itself.
    const fixtures = plan.rooms.filter(room => stand.has(room.id)).flatMap(room => {
      const { apse, pieces, forms } = asked.get(room.id)!;
      const doors = Furnisher.doors(room, { ground, ways: plan.ways, leaving: plan.leaving });
      room.head = apse ? stand.head(room.id) : Furnisher.head(room, doors, ground);
      const entered = this.entered(room, doors, ground), stage = new Stage(ground, room, doors, chance);
      for (const s of stairs.filter(({ way: { a, b } }) => a === room.id || b === room.id)) {
        stage.hold(ground.squares(StoodRooms.kept(s)));
      }
      if (forms) {
        const local = chance.about(room.id);
        let laid = RoomForms.lay(stage, room, forms, entered);
        if (room.shape === 'square' && !room.hole) {
          if (forms.includes('brook') && !laid.length) { laid = Planting.brook(stage, local, record.land); }
          Planting.lay(stage, forms, record.land, local);
        }
        for (const mark of laid) { marks.push(floor ? { ...mark, floor } : mark); }
      }
      for (const piece of pieces) { stage.set(entered ? this.aside(piece) : piece); }
      return stage.opened().map((f): StructureFixture => ({ ...f, room: room.id }));
    });
    return { fixtures, marks };
  }
  // What goes at the head of a room goes by another wall where one comes in there.
  private static aside(piece: Piece): Piece { return piece.how === 'head' ? { ...piece, how: 'walls', n: 1 } : piece; }
  // Whether a door comes in by the middle of the end a room is seen from.
  private static entered({ at: [x, y, w, h], head }: PlanRoom, doors: readonly number[], ground: Ground): boolean {
    return doors.some(s => {
      const i = ground.x(s) - x, j = ground.y(s) - y;
      const off = head === 0 ? w - 1 - i : head === 1 ? h - 1 - j : head === 2 ? i : j;
      return off === 0 && Math.abs(head % 2 ? i + 0.5 - w / 2 : j + 0.5 - h / 2) < 2.5;
    });
  }
}
