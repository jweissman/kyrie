import type { Point } from 'kyr-cartographer';
import { HallShooters } from '../../../src/survival/hall-shooters';
import type { Happening } from '../../../src/survival/hall-types';
import type { Rgb } from '../../effects/effect-types';
import { OverGround, type High } from '../../effects/spells/over-ground';
import { FireParts as F, type Held, type Shown } from '../../effects/spells/fire-parts';
import type { Piece } from '../../effects/spells/piece';
import type { Stain } from '../../effects/spells/globe';
import type { Rat } from './hall-rats';

type Throws = Extract<Happening, { kind: 'throws' }>;
// A spell of a foe's in the air: where, which way it goes, how far it has come and has yet to, in squares; where it
// ends, once the rules have said so; and how long since it did.
interface Hex { key: string; ability: string; at: Point; way: Point; gone: number; left: number; ends?: Point;
  quiet?: true; over?: number; from: Point; more: number }

// The spells that goblin adepts cast (OR-14363), flown by the frame from what the rules say of each. The colour of one
// is that of its harm, in the air as in the pane that it dies on, so that what died there is known.
export class HallHex {
  private static readonly of: Readonly<Record<string, { colour: Stain['colour']; light: string }>> = {
    scorching_ray: { colour: [1, 0.42, 0.1], light: 'light of fire' },
    acid_arrow: { colour: [0.5, 0.92, 0.2], light: 'radiance' },
    ray_of_frost: { colour: [0.3, 0.82, 1], light: 'cold' } };
  // The abilities, by the number of whoever casts, as the rules have them.
  static colour(ability: string): Stain['colour'] { return HallHex.of[ability]?.colour ?? [0.62, 0.4, 1]; }
  private static readonly up = 0.66;
  // For how long it is seen to go out, in seconds.
  private static readonly lasts = 0.45;
  readonly all = new Map<number, Hex>();
  // How high the floor is, where it is not all of one height.
  high?: High | undefined;
  clear(): void { this.all.clear(); }
  throws({ stone, at, way, far, ability }: Throws): void {
    if (!ability) { return; }
    this.all.set(stone, { key: `hex/${stone}`, ability, at, way, gone: 0, left: far, from: at, more: 0 });
  }
  // quiet: it died on a globe, which has the rest of it.
  ends(stone: number, at: Point, quiet?: true): void {
    const hex = this.all.get(stone);
    if (hex) { Object.assign(hex, { ends: at, quiet }); }
  }
  on(ms: number): void {
    const by = HallShooters.of.adept!.pace * ms / 1000;
    for (const [id, hex] of this.all) {
      const { at: [x, y], way: [dx, dy], ends, left } = hex;
      if (hex.over !== undefined) {
        hex.over += ms / 1000;
        if (hex.over > HallHex.lasts) { this.all.delete(id); }
      } else if (ends && (ends[0] - x) * dx + (ends[1] - y) * dy <= by) {
        if (hex.quiet) { this.all.delete(id); } else { Object.assign(hex, { at: ends, over: 0 }); }
      } else {
        const goes = ends ? by : Math.min(by, left);
        const at: Point = [x + dx * goes, y + dy * goes], far = hex.gone + left, { from: [a, b] } = hex;
        Object.assign(hex, { at, gone: hex.gone + goes, left: left - goes,
          more: OverGround.more(this.high, [hex.from, [a + dx * far, b + dy * far]], (hex.gone + goes) / far, at) });
      }
    }
  }
  // foes: who else is there, so that one who is about to cast has the light of it at the head of their staff.
  shown(foes: ReadonlyMap<number, Rat>, still: boolean): Shown {
    const shown: Shown[] = [...this.all.values()].map(hex => hex.over === undefined ? HallHex.flies(hex, still)
      : HallHex.goes(hex, hex.over));
    for (const [n, foe] of foes) {
      const { spells = [], ready = 1 } = foe.kind === 'adept' ? HallShooters.of.adept! : {};
      if (!spells.length || foe.draws === undefined || foe.dead !== undefined) { continue; }
      const part = Math.min(1, foe.draws / 1000 / ready);
      shown.push(HallHex.held(`adept/${n}`, { at: foe.at, up: 1.2 }, spells[n % spells.length]!, still ? 1 : part));
    }
    return F.all(shown);
  }
  private static light(key: string, at: Point, ability: string, bright: number): Shown['lights'][number] {
    return { key: `${key}/light`, at, substance: HallHex.of[ability]?.light ?? 'force', shape: 'none', size: 1, reach: 4.5,
      bright };
  }
  private static bit({ at, up }: Held, colour: Stain['colour'], { long, wide, way = [1, 0], much = 1 }:
  { long: number; wide: number; way?: Point; much?: number }): Piece {
    return { of: 'globeFleck', at, up, box: [-long, -wide, long, wide], way, form: [...colour, much] };
  }
  private static flies({ key, ability, at, way, gone, more }: Hex, still: boolean): Shown {
    const up = this.up + more, held = { at, up }, colour = this.colour(ability), on: Point = [way[0], -way[1]];
    if (ability === 'scorching_ray') {
      return { ...F.nothing, over: [F.ball(key, held, { R: 0.13, long: 0.7, way: on, flow: still ? 0 : gone,
          heat: 0.8 })],
        lights: [this.light(key, at, ability, 0.9)] };
    }
    const beats = still ? 1 : 1 + 0.15 * Math.sin(gone * 9), long = 0.42;
    return { ...F.nothing, lights: [this.light(key, at, ability, 0.7)], over: [
      this.bit({ at: [at[0] - way[0] * 0.3, at[1] - way[1] * 0.3], up }, colour, { long: long * 1.5,
          wide: 0.09,
        way: on, much: 0.6 }), this.bit(held, colour, { long, wide: 0.15 * beats, way: on })] };
  }
  // It breaks on whatever it met: bits of its colour go off every way, slower the farther.
  private static goes({ key, ability, at }: Hex, over: number): Shown {
    const left = 1 - over / this.lasts, colour = this.colour(ability);
    return { ...F.nothing, lights: [this.light(key, at, ability, left * left)],
      over: Array.from({ length: 12 }, (_, i) => {
        const [a, b] = F.own(`${key}/${i}`), turn = a / 64 * 2 * Math.PI, way: Point = [Math.cos(turn), Math.sin(turn)];
        const far = F.nears(over, 8) * (0.25 + b / 90);
        return this.bit({ at: [at[0] + way[0] * far, at[1]], up: this.up + way[1] * far - 1.4 * over * over }, colour,
          { long: 0.05 + 0.13 * left, wide: 0.025, way, much: left });
      }) };
  }
  private static held(key: string, held: Held, ability: string, part: number): Shown {
    const r = 0.05 + 0.13 * part, colour = this.colour(ability);
    return { ...F.nothing, over: [0, 1, 2].map(i => this.bit(held, colour, { long: r * (1.5 - 0.2 * i), wide: r,
      way: [Math.cos(i * 1.05), Math.sin(i * 1.05)], much: 0.6 })),
        lights: [this.light(key, held.at, ability, part * 0.6)] };
  }
  // The same by even rounds of its colour, for a painter without effects.
  static plain(this: void, colour: Rgb, on: CanvasRenderingContext2D, [x, y]: readonly [number, number],
    unit: number): void {
    for (const [wide, much] of [[0.2, 0.35], [0.11, 1]] as const) {
      on.beginPath();
      on.arc(x, y - HallHex.up * unit, wide * unit, 0, 7);
      on.fillStyle = `rgba(${colour.map(c => Math.round(c * 255)).join(', ')}, ${much})`;
      on.fill();
    }
  }
}
