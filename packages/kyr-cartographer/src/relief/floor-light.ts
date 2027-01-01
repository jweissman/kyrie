import type { PlanRelief, Picture } from './plan-relief';
import { Turned } from './turned';
import { Field } from './field';
import { Raised } from './raised';
import { Rooted } from './rooted';

// The light on a floor by itself, four points to a square: what the picture of something loose (Turned) is multiplied
// by, as it lies over that place, to look as if it stood there. White is as bright as such a picture is painted.
export class FloorLight {
  static readonly unit = 4;
  // of: the floor painted so small.
  static of(of: PlanRelief): Picture {
    const { sheet: { wide, tall, open, from, stone: { air, lamp } }, lamps, moon, shade: { cast }, plan } = of;
    const crowns = Rooted.crowns(plan), all = Array.from({ length: 3 }, () => new Field(wide, tall));
    const share = new Field(wide, tall);
    for (let s = 0; s < share.at.length; s++) {
      const on = open.at[s]! > 0.5 ? 1 : 0.0001, x = from.left + (s % wide + 0.5) / this.unit;
      const shade = Rooted.shade(crowns, x, from.top + (Math.floor(s / wide) + 0.5) / this.unit);
      share.at[s] = on;
      for (let k = 0; k < 3; k++) {
        const fallen = moon.reduce((sum, { field, colour }) => sum + field.at[s]! * colour[k]!, 0);
        const lit = air[k]! * (1 - 0.6 * cast.at[s]!) + lamps.at[s]! * lamp[k]! + fallen;
        all[k]!.at[s] = Raised.eased(lit) * shade * on;
      }
    }
    // Where there is no floor it is as light as the floor beside it.
    const [r, g, b, by] = [...all, share].map(field => field.blurred(1.5));
    const rgba = new Uint8ClampedArray(wide * tall * 4);
    for (let s = 0; s < share.at.length; s++) {
      for (const [k, field] of [r!, g!, b!].entries()) {
        rgba[s * 4 + k] = field.at[s]! / (by!.at[s]! + 1e-6) / Turned.bright * 255;
      }
      rgba[s * 4 + 3] = 255;
    }
    return { wide, tall, rgba, box: [from.left, from.top, from.across, from.down] };
  }
}
