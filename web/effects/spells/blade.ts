import type { Point } from '../effect-types';
import { blade } from './blade-body';
import { FireParts as F, type Shown } from './fire-parts';
import type { Piece } from './piece';

// A sword of force at a moment: where on the floor its hilt is over, and how high; to which turn its point is, on the
// screen, up being a quarter; how much of it has risen; how much of it there is; how long it has been there, in
// seconds. swept: the turn that its last blow began at, and how much of that is seen yet. hit: where its last blow
// fell, the way that it went, and how long since.
export interface Bladed { key: string; at: Point; up: number; turn: number; rises: number; much: number; since: number;
  row: number; swept?: readonly [from: number, much: number]; hit?: { at: Point; way: Point; since: number } }

// Mage's Sword as it is seen (DR-735, DR-737): a great sword of clear force, with a bright edge as the panes have, and
// a fan of light behind it as it strikes. A function of how it is now and of nothing else.
export class Blade {
  static readonly lasts = { flecks: 0.42 } as const;
  static at(one: Bladed): Shown {
    const { key, at, up, turn, rises, much, since, row, swept, hit } = one, [behind, before, aside] = blade.box;
    const hot = hit ? Math.exp(-hit.since * 6) : 0, among: Piece[] = [{ of: 'bladeBody', at, up, row,
      box: [behind, -aside, before, aside], way: [Math.cos(turn), Math.sin(turn)], form: [much, rises, hot, since] }];
    if (swept && swept[1] > 0.01) {
      const long = blade.long * 1.04;
      among.unshift({ of: 'bladeSweep', at, up, row: row - 0.001, box: [-long, -long, long, long],
        form: [swept[0], turn, long, swept[1] * much], stood: [F.own(key)[0], 0, 0] });
    }
    return { ...F.nothing, among: [...among, ...hit ? this.flecks(key, hit) : []], lights: [{ key: `${key}/light`,
      at: hit && hot > 0.3 ? hit.at : at, substance: 'force', shape: 'none', size: 1, reach: 2.6 + hot * 1.4,
      bright: (0.3 + 1.1 * hot) * much * rises }] };
  }
  // What flies off whoever it struck, the way that it went.
  private static flecks(key: string, { at: [x, y], way: [dx, dy], since }: Bladed['hit'] & object): Piece[] {
    const { flecks } = this.lasts;
    return since > flecks ? [] : Array.from({ length: 14 }, (_, i): Piece => {
      const [a, b] = F.own(`${key}/fleck/${i}`), fast = 2.4 + b / 13, aside = (a / 32 - 1) * 3.4;
      const ox = dx * fast - dy * aside, oy = -dy * fast - dx * aside + 1.6, went = F.nears(since, 5) / 5;
      const far = Math.hypot(ox, oy) || 1, long = 0.05 + 0.02 * far * (1 - since / flecks);
      return { of: 'wardFleck', at: [x + ox * went, y], up: 0.75 + oy * went - 2.4 * since * since, row: y + 0.06,
        box: [-long, -0.035, long, 0.035], way: [ox / far, oy / far],
        form: [Math.min(1, (flecks - since) / 0.2), 0, 0, 0] };
    });
  }
  // The same on a plain canvas: its outline, and the edge of its sweep. put: where its place on the floor is.
  static plain(this: void, { up, turn, rises, much, swept }: Bladed, on: CanvasRenderingContext2D, put: Point,
    unit: number): void {
    const { long, half, grip } = blade;
    on.save();
    on.translate(put[0], put[1] - up * unit);
    on.scale(unit, -unit);
    on.globalAlpha = much * rises;
    if (swept && swept[1] > 0.01) {
      on.beginPath();
      on.arc(0, 0, long, swept[0], turn, turn < swept[0]);
      Object.assign(on, { lineWidth: 0.14, strokeStyle: `rgba(170, 200, 255, ${0.7 * swept[1]})` });
      on.stroke();
    }
    on.rotate(turn);
    Object.assign(on, { lineWidth: 0.03, strokeStyle: 'rgba(238, 245, 255, 0.95)',
      fillStyle: 'rgba(150, 186, 255, 0.45)', lineJoin: 'round' });
    on.beginPath();
    for (const [x, y] of [[0, half], [long * 0.84, half * 0.72], [long, 0], [long * 0.84, -half * 0.72],
      [0, -half]] as const) { on.lineTo(x, y); }
    on.closePath();
    on.fill();
    on.stroke();
    on.beginPath();
    on.moveTo(0, -0.27);
    on.lineTo(0, 0.27);
    on.moveTo(-grip, 0);
    on.lineTo(0, 0);
    on.lineWidth = 0.06;
    on.stroke();
    on.restore();
  }
}
