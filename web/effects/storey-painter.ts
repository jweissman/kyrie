import type { Frame, Storey, Storeys } from '../arenas/arena-painter';
import type { Arena } from '../arenas/arena-types';
import { EffectPlan } from './effect-plan';
import type { EffectPainter } from './effect-painter';
import type { Effect, View } from './effect-types';
import type { GlCard, Target } from './gl-card';
import { storeyed } from './hall-shader';
import type { Hall } from './hall-things';
import { Quads } from './quads';
import { WardPainter, type WardSeen } from './ward-painter';

interface Lit { fires: readonly Effect[]; effects: EffectPainter }
// What is drawn by: the card; the picture of a key; what burns in an arena; and a picture to draw the light on, the
// same one where it is large enough.
interface By { card: GlCard; shown(key: string): WebGLTexture; lit(arena: Arena): Lit;
  field(was: Target | undefined, view: View): Target }

// The storeys of a building about the one that is stood on, each at its own height: those under it deeper in the fog
// the lower they are, and those over it, which thin about whoever is beneath them; and between one and the next all
// that stands there and is not gone into. What is higher is laid after what is lower, and hides it.
export class StoreyPainter {
  // The colour of the fog, and how many squares down most of a thing is gone in it.
  private static readonly fog = [0.17, 0.2, 0.29] as const;
  private static readonly deep = 12;
  private readonly ward: WardPainter;
  private readonly quads: Quads;
  private fields: Target[] = [];
  private readonly told = Array<number>(16).fill(0);
  constructor(private readonly by: By) { [this.ward, this.quads] = [new WardPainter(by.card), new Quads(by.card)]; }
  ahead({ storeyed: of }: Arena): void { if (of) { this.ward.ahead(of); } }
  // The light that lies on each, before anything is drawn on the canvas.
  lights({ storeys, seconds, quiet }: Frame): void {
    for (const [i, s] of StoreyPainter.all(storeys).entries()) {
      const { fires, effects } = this.by.lit(s.arena), to = this.by.field(this.fields[i], s.view);
      this.fields[i] = to;
      effects.lights(EffectPlan.lights(quiet ? [] : fires, s.view, seconds));
    }
  }
  private static all(storeys?: Storeys): Storey[] { return storeys ? [...storeys.under, ...storeys.over] : []; }
  under(frame: Frame, hall: Hall): void {
    for (const [i, s] of frame.storeys!.under.entries()) { this.storey(frame, hall, [s, this.fields[i]!.picture]); }
  }
  // thinned: what of its own storey stands before somebody, once they are drawn; and before that, all the rest.
  own(frame: Frame, hall: Hall, thinned: boolean): void {
    this.between(frame, hall, { at: frame.storeys!.own, field: hall.field, thinned });
  }
  over(frame: Frame, hall: Hall): void {
    const { under, over } = frame.storeys!;
    for (const [i, s] of over.entries()) { this.storey(frame, hall, [s, this.fields[under.length + i]!.picture]); }
  }
  private storey(frame: Frame, hall: Hall, [s, field]: readonly [Storey, WebGLTexture]): void {
    const { by } = this, { fires, effects } = by.lit(s.arena), { all, up } = frame.arena.storeyed!;
    this.tiles(s, hall, { field, down: up - all[s.at]!.up });
    if (s.hole) { this.solid(s, hall, field); }
    if (!frame.quiet) { effects.cells(EffectPlan.cells(fires, s.view, hall.seconds), () => 0); }
    this.between(frame, hall, { at: s.at, field });
  }
  private tiles({ tiles, hole = StoreyPainter.none, view }: Storey, { sky }: Hall,
    { field, down }: { field: WebGLTexture; down: number }): void {
    const { by: { card, shown }, quads, told } = this, { x, y, scale, wide, tall } = view;
    const { fog, deep } = StoreyPainter;
    const gone = [...fog, 1 - Math.exp(-Math.max(0, down) / deep)], open = [hole[0], tall - hole[1], hole[2], hole[3]];
    told[2] = 1; told[12] = 1 / wide; told[13] = 1 / tall;
    for (const { key, at: [l, t, w, h], part } of tiles) {
      const [left, over] = [x + l * scale, y + t * scale], [right, under] = [left + w * scale, over + h * scale];
      if (right < 0 || under < 0 || left > wide || over > tall) { continue; }
      told[0] = part;
      quads.add([left, over, right, under], StoreyPainter.whole, told);
      card.use(storeyed, { sky, fog: gone, hole: open }, { shown: shown(key), field });
      quads.sent();
    }
  }
  // The ground is opened less far about somebody than a floor is.
  private static readonly near = 0.45;
  // What of it lies on the ground is not opened about whoever is beneath it: it is laid there once more, whole.
  private solid({ hole, solid = [], ...s }: Storey, hall: Hall, field: WebGLTexture): void {
    const { by: { card: { gl } } } = this, [x, y, wide] = hole!, { tall } = s.view;
    gl.enable(gl.SCISSOR_TEST);
    for (const [l, t, w, h] of solid) {
      if (l > x + wide || l + w < x - wide || t > y + wide || t + h < y - wide) { continue; }
      const [left, top] = [Math.round(l), Math.round(t)], [right, under] = [Math.round(l + w), Math.round(t + h)];
      gl.scissor(left, tall - under, right - left, under - top);
      this.tiles(s, hall, { field, down: 0 });
    }
    gl.disable(gl.SCISSOR_TEST);
  }
  private static readonly none = [0, 0, 1, 0] as const;
  private static readonly whole = [0, 0, 1, 1] as const;
  private between({ arena: { storeyed: of, box }, storeys }: Frame, { view, sky }: Hall,
    { at, ...how }: { at: number; field: WebGLTexture; thinned?: boolean }): void {
    if (!of?.masses?.length) { return; }
    const { x, y, scale, wide, tall } = view, { focal, left } = storeys!;
    const seen: WardSeen = { eye: [x, y, scale, focal], page: [wide / 2, tall / 2, wide, tall], sky,
      fog: [...StoreyPainter.fog, StoreyPainter.deep], rows: [box[1], box[3]] };
    const [a, b, far] = storeys!.about;
    this.ward.storey(of, at, seen, { ...how, left, about: [a, tall - b, far * StoreyPainter.near] });
  }
}
