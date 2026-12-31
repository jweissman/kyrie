import type { FloorPlan } from '../plan-types';
import { Field } from './field';
import type { Sheet } from './sheet';
import type { Lamp } from './thing-brush';

// The light of flames, four points to a square: each goes out so far from where it burns, and is stopped by the walls
// it meets.
export class Lamplight {
  static readonly fine = 4;
  private readonly rock: Field;
  constructor(private readonly sheet: Sheet, open: Field) {
    this.rock = new Field(open.wide, open.tall);
    for (let s = 0; s < open.at.length; s++) { this.rock.at[s] = 1 - open.at[s]!; }
  }
  of(lamps: readonly Lamp[]): Field {
    const out = new Field(this.rock.wide, this.rock.tall);
    for (const lamp of lamps) { this.shine(out, lamp); }
    // Two flames side by side are not twice one: nothing is burnt white.
    for (let s = 0; s < out.at.length; s++) { out.at[s] = 1.25 * (1 - Math.exp(-out.at[s]! * 0.95)); }
    return out.blurred(0.7, 1);
  }
  // The lantern of whoever is in a room, from the middle of it.
  lantern(plan: FloorPlan, here: string | undefined): Field {
    const room = plan.rooms.find(r => r.id === here);
    if (!room) { return new Field(this.rock.wide, this.rock.tall); }
    if (plan.shapes) { return this.throughout(plan, room); }
    const [x, y] = room.squares.reduce(([a, b], s) => [a + s % plan.width + 0.5, b + Math.floor(s / plan.width) + 0.5],
      [0, 0]);
    const n = room.squares.length;
    return this.of([{ x: x / n, y: y / n, bright: 1.7, reach: Math.max(room.at[2], room.at[3]) * 0.9 + 2 }]);
  }
  // A room that may be of any shape, and round something, is lit in all of it alike.
  private throughout({ width }: FloorPlan, { squares }: FloorPlan['rooms'][number]): Field {
    const q = Lamplight.fine, { wide, tall } = this.rock, out = new Field(wide, tall), { left, top } = this.sheet.from;
    for (const s of squares) {
      const x = (s % width - left) * q, y = (Math.floor(s / width) - top) * q;
      if (x < 0 || y < 0 || x >= wide || y >= tall) { continue; }
      for (let j = y; j < y + q; j++) { out.at.fill(0.44, j * wide + x, j * wide + x + q); }
    }
    return out.blurred(1.6);
  }
  private shine(out: Field, { x, y, bright, reach }: Lamp): void {
    const q = Lamplight.fine, { rock } = this, { left, top } = this.sheet.from, r = Math.round(reach * q);
    const cx = Math.floor((x - left) * q), cy = Math.floor((y - top) * q);
    // What stands between is known of the paper alone: one past its edge is too far off to light what will be shown.
    if (cx < 0 || cy < 0 || cx >= out.wide || cy >= out.tall) { return; }
    for (let j = Math.max(0, cy - r); j < Math.min(out.tall, cy + r + 1); j++) {
      for (let i = Math.max(0, cx - r); i < Math.min(out.wide, cx + r + 1); i++) {
        const far = Math.hypot(i - cx, j - cy) / r;
        if (far >= 1) { continue; }
        const n = Math.max(1, Math.max(Math.abs(i - cx), Math.abs(j - cy)));
        let stopped = 0;
        for (let k = 1; k < n && stopped < 5; k++) {
          stopped += rock.at[Math.round(cy + (j - cy) * k / n) * rock.wide + Math.round(cx + (i - cx) * k / n)]!;
        }
        out.at[j * out.wide + i]! += bright * (1 - far) ** 1.5 * Math.exp(-stopped);
      }
    }
  }
}
