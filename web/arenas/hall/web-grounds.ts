import type { Point } from 'kyr-cartographer';
import type { Ground } from '../../../src/survival/hall-types';
import type { Uneven } from '../../effects/spells/web-hung';

// What a web is hung on, about its middle (WebHung), as far off as a rope of it goes: the walls that are near. Where
// the ground is of several heights it goes by that as somebody walks, and not over what is low as a blow does.
export class WebGrounds {
  // How much a floor rises or falls where it is an edge, and not a stair; how far past whatever stops a rope is looked;
  // and how high a rope is made fast at the most, to what is low and to what is not.
  private static readonly is = { edge: 0.4, past: 0.45, low: 0.55, tall: 1.5 } as const;
  constructor(private readonly ground: Pick<Ground, 'clear' | 'high' | 'treads' | 'stopped'>, readonly at: Point,
    readonly far: number) {}
  private on([x, y]: Point, out: number): Point { return [this.at[0] + x * out, this.at[1] + y * out]; }
  // How far off something stands that way.
  wall(way: Point): number | undefined {
    const { ground, at, far } = this, walks = !!ground.treads, each = walks ? 0.1 : 0.25;
    for (let out = 0.5; out < far * 1.35; out += each) {
      const on = this.on(way, out);
      if (walks ? ground.stopped?.(on) : !ground.clear(at, on)) { return walks ? out - each : out; }
    }
    return undefined;
  }
  get uneven(): Uneven | undefined {
    return this.ground.treads && { holds: this.holds.bind(this), spans: this.spans.bind(this) };
  }
  private spans(from: Point, to: Point): boolean { return this.ground.treads!(from, to); }
  // How high the side of it goes that stops a rope that way: nothing, where the floor is lower past it.
  private holds(way: Point): number {
    const { ground } = this, { edge, past, low, tall } = WebGrounds.is, off = this.wall(way) ?? 0;
    const from = this.on(way, off), rises = ground.high ? ground.high(this.on(way, off + past)) - ground.high(from) : 0;
    if (rises < -edge) { return 0; }
    return rises > edge ? Math.min(tall, rises) : ground.clear(from, this.on(way, off + 2 * past)) ? low : tall;
  }
}
