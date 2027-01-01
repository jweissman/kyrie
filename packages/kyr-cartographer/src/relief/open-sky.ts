import { Coarse } from './coarse';
import type { Colour } from './brush';
import type { Sheet } from './sheet';

// Of a floor that is part under a roof and part under the sky at night: how much of each point is, and the light
// there, which is the moon's.
export class OpenSky {
  static readonly night: Colour = [0.42, 0.5, 0.76];
  // How much darker it is where the moon does not come, than in the shadow of a thing under a roof.
  static readonly cast = 0.1;
  readonly row: Float32Array;
  private constructor(private readonly light: Coarse) { this.row = light.row; }
  static of(sheet: Sheet): OpenSky | undefined {
    const { plan: { shapes }, unit, wide } = sheet;
    if (!shapes?.sky?.length) { return undefined; }
    // The walls about it are under the sky too.
    const field = sheet.coarse().with(...shapes.sky).field.blurred(3);
    for (let s = 0; s < field.at.length; s++) { field.at[s] = Math.min(1, field.at[s]! * 3); }
    return new OpenSky(new Coarse(field, unit / 4, wide));
  }
  // The colour of the tops of walls, which in a town have the sky over them.
  static tops(rock: Colour, shapes: Sheet['plan']['shapes']): Colour {
    return shapes?.town ? [rock[0] * this.night[0], rock[1] * this.night[1], rock[2] * this.night[2]] : rock;
  }
  read(y: number): void { this.light.read(y); }
}
