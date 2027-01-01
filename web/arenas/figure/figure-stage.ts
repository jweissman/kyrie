import { Callings, type Dressed } from './callings';
import { FigureCrowd, type Sight, type Somebody } from './figure-crowd';
import { FigureGround } from './figure-ground';
import { FigureMesh } from './figure-mesh';
import { Joints } from './joints';
import { Moves, type Move } from './moves';
import { Poses } from './poses';
import { Space, type V } from './space';

type Spot = readonly [number, number];
// Who is to be seen and how: where the page looks at, in squares, and its points to one; the wires over them; and their
// outline alone.
export interface Shown { look: Spot; unit: number; people: readonly Somebody[]; wires?: boolean; black?: boolean }

// The surface that the figure's own page draws on: a floor, and whoever stands there.
export class FigureStage {
  readonly canvas = Object.assign(document.createElement('canvas'), { className: 'figure-floor' });
  readonly poses = new Poses();
  private readonly made = FigureMesh.made();
  private readonly worn: Dressed[];
  private readonly gl: WebGL2RenderingContext;
  private readonly crowd: FigureCrowd;
  private readonly ground: FigureGround;
  // Looks enough that no two who stand together are alike.
  static readonly looks = 64;
  constructor() {
    const gl = this.canvas.getContext('webgl2', { antialias: true, alpha: false });
    if (!gl) { throw new Error('This browser has no WebGL'); }
    this.gl = gl;
    this.worn = Array.from({ length: FigureStage.looks }, (_, n) => n ? FigureStage.look(n)
      : Callings.dressed('commoner', Callings.drawn['commoner']!.wears));
    this.crowd = new FigureCrowd(gl, this.made, this.poses, this.worn.map(w => w.look));
    this.ground = new FigureGround(gl);
  }
  // One of a crowd: of each calling by turns, in a coat, with a skin and a face of their own, and some in cloaks.
  private static look(n: number): Dressed {
    const part = (by: number): number => (n * by) % 1, mix = (a: V, b: V, t: number): V =>
      [0, 1, 2].map(i => a[i]! + (b[i]! - a[i]!) * t) as unknown as V;
    const dyed = (from: number): V => [0, 2.1, 4.2].map(o => 90 + 30
      * Math.cos(part(from) * 6.283 + o)) as unknown as V;
    const skin = mix([218, 174, 140], [98, 64, 46], part(0.377) ** 1.4), cloth = dyed(0.618);
    const hair = mix([44, 32, 28], [172, 128, 74], part(0.731) ** 2),
      own = (by: number): number => part(by) * 1.6 - 0.8;
    const all = Object.keys(Callings.drawn), calling = all[n % all.length]!, { wears } = Callings.drawn[calling]!;
    const { look, stance } = Callings.dressed(calling, { ...wears, ...n % 5 < 2 && { cloak: 'cloak' } },
      { skin, hair, cloth,
      lip: mix(skin, [150, 70, 62], 0.35), hat: mix(cloth, [30, 30, 40], 0.3), cloak: dyed(0.271) });
    return { stance, look: { ...look, face: { brow: own(0.271), slope: own(0.413), jaw: own(0.539), nose: own(0.677),
      chin: own(0.829), eyes: own(0.311), cheeks: own(0.919), ears: n % 9 ? 0 : 1 } } };
  }
  // Has the one on the page be somebody else, or wear something else.
  dress(dressed: Dressed): void { this.worn[0] = dressed; this.crowd.dress(0, dressed.look); }
  // How many faces one of those there is.
  many(n = 0): number { return FigureMesh.many(this.made, this.worn[n]!.look.parts); }
  // Who draws, by the name the browser has for it, so that a measure says whether it was the card.
  get by(): string {
    const { gl } = this, told = gl.getExtension('WEBGL_debug_renderer_info');
    return String(gl.getParameter(told ? told.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  }
  // Where on the page somebody's head is, from their feet, in squares.
  head(move: Move, part: number, facing: number): Spot {
    const [x, y, z] = new Joints(facing, Moves.of(move, part)).head;
    return [x / 100, (y * Space.flat(z) - z * Space.rise) / 100];
  }
  pose(move: Move, part: number, look = 0): Somebody['pose'] {
    return this.poses.at(move, part, this.worn[look]!.stance);
  }
  // Fits the canvas to the page; points: of it to one of the page's.
  fit(points: number): Spot {
    const { canvas } = this, [wide, tall] = [Math.round(canvas.clientWidth * points),
      Math.round(canvas.clientHeight * points)];
    if (canvas.width !== wide || canvas.height !== tall) { Object.assign(canvas, { width: wide, height: tall }); }
    return [wide, tall];
  }
  private sight(look: Spot, unit: number, middle: Spot): Sight {
    const { width, height } = this.canvas, top = look[1] - middle[1] / unit;
    return { left: look[0] - middle[0] / unit, top, unit, canvas: [width, height],
      rows: [top - 2, top + height / unit + 2] };
  }
  // small: the same people again beside them, as large as they are played, so far to the right of the middle.
  draw({ look, unit, people, wires, black }: Shown, small?: { unit: number; right: number; down: number }): void {
    const { gl, crowd, canvas: { width, height } } = this, middle: Spot = [width / 2, height / 2];
    gl.viewport(0, 0, width, height);
    gl.depthMask(true);
    gl.clearDepth(1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const sight = this.sight(look, unit, middle);
    this.ground.lay(sight);
    if (!black) { crowd.shadows(sight, people); }
    crowd.draw(sight, people, { wires, black });
    if (!small) { return; }
    const own = this.sight(people[0]!.at, small.unit, [middle[0] + small.right, middle[1] + small.down]);
    if (!black) { crowd.shadows(own, people); }
    crowd.draw(own, people, { black });
  }
}
