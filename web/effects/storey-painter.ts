import { ArenaWell } from '../arenas/arena-well';
import type { Frame, Storey, Storeys } from '../arenas/arena-painter';
import type { Arena } from '../arenas/arena-types';
import { EffectPlan } from './effect-plan';
import type { EffectPainter } from './effect-painter';
import type { Effect, View } from './effect-types';
import type { GlCard, Target } from './gl-card';
import { storeyed } from './hall-shader';
import type { Hall, HallThings } from './hall-things';
import { LitBetween } from './lit-between';
import { Quads } from './quads';
import { WardPainter, type WardSeen } from './ward-painter';

interface Lit { fires: readonly Effect[]; effects: EffectPainter; things: Pick<HallThings, 'light'> }
// What is drawn by: the card; the picture of a key; what burns in an arena; and a picture to draw the light on, the
// same one where it is large enough.
interface By { card: GlCard; shown(key: string): WebGLTexture; lit(arena: Arena): Lit;
  field(was: Target | undefined, view: View): Target }

// The storeys of a building, each at its own height, as whoever plays sees them from where they stand: those under them
// deeper in the fog the lower they are; those over them open about them, all by the one well (ArenaWell); and between
// one and the next all that stands there and is not gone into. What is higher is laid after what is lower, and hides
// it. Nothing here goes by which storey is theirs, but that they are drawn between that and the next: on a stair it is
// the one and then the other, and the picture is the same.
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
    this.afresh();
  }
  // The floor that is stood on, and then what stands on it.
  floor({ storeys }: Frame, hall: Hall): void { this.laid(storeys!.own, storeys!, hall, hall.field); }
  own(frame: Frame, hall: Hall): void { this.between(frame, hall, [frame.storeys!.own, hall.field]); }
  over(frame: Frame, hall: Hall): void {
    const { under, over } = frame.storeys!;
    for (const [i, s] of over.entries()) { this.storey(frame, hall, [s, this.fields[under.length + i]!.picture]); }
  }
  // How whoever plays is lit between one storey and the next, by both; nothing where they are on one. fires: those that
  // burn on their own.
  light({ storeys, quiet }: Frame, fires: readonly Effect[]): LitBetween | undefined {
    const { up, own, over, under } = storeys!, next = up > own.up ? over[0] : under.at(-1);
    if (up === own.up || !next) { return undefined; }
    const part = (up - own.up) / (next.up - own.up), on = this.by.lit(own.arena), to = this.by.lit(next.arena);
    return new LitBetween([{ light: on.things.light, fires, part: 1 - part },
      { light: to.things.light, fires: quiet ? [] : to.fires, part }]);
  }
  // The fires of a storey as they are seen: those that are where it is open about somebody are as far gone as it is.
  static seen(fires: readonly Effect[], { view: { x, y, scale }, up }: Storey, { well }: Storeys): readonly Effect[] {
    if (!ArenaWell.through(well, up)[1]) { return fires; }
    return fires.map(f => ({ ...f, strong: (f.strong ?? 1)
      * ArenaWell.left(well, [x + f.at[0] * scale, y + f.at[1] * scale], up) }));
  }
  private storey(frame: Frame, hall: Hall, [s, field]: readonly [Storey, WebGLTexture]): void {
    const { fires, effects } = this.by.lit(s.arena);
    this.laid(s, frame.storeys!, hall, field);
    if (!frame.quiet) {
      effects.cells(EffectPlan.cells(StoreyPainter.seen(fires, s, frame.storeys!), s.view, hall.seconds), () => 0);
    }
    // What stands there is told apart by how near it is, and has nothing to do with what stood on the last.
    this.afresh();
    this.between(frame, hall, [s, field]);
    this.by.card.gl.disable(this.by.card.gl.DEPTH_TEST);
  }
  private afresh(): void {
    const { card: { gl } } = this.by;
    gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
  }
  // Its tiles, open about whoever is beneath it; what of it lies on solid ground is open about them less far, and is
  // laid there once more.
  private laid(s: Storey, { well, up }: Storeys, hall: Hall, field: WebGLTexture): void {
    const { at: [x, y] } = well, { tall } = s.view, down = up - s.up;
    const [wide, open] = ArenaWell.through(well, s.up), [near] = ArenaWell.through(well, s.up, true);
    this.tiles(s, hall, { field, down, hole: open ? [x, tall - y, wide, open] : StoreyPainter.none });
    if (open) { this.solid(s, hall, { field, down, hole: [x, tall - y, near, open], wide }); }
    const [far, part] = ArenaWell.through(well, s.carried);
    this.tiles({ ...s, tiles: s.stone }, hall, { field, down, hole: [x, tall - y, far, part] });
  }
  // wide: how far off a floor is open, where there is no ground under it.
  private solid(s: Storey, hall: Hall, { wide, ...how }: { field: WebGLTexture; down: number; hole: readonly number[];
    wide: number }): void {
    const { by: { card: { gl } } } = this, { tall } = s.view, { hole: [x, foot] } = how, y = tall - foot!;
    gl.enable(gl.SCISSOR_TEST);
    for (const [l, t, w, h] of s.solid) {
      if (l > x! + wide || l + w < x! - wide || t > y + wide || t + h < y - wide) { continue; }
      const [left, top] = [Math.round(l), Math.round(t)], [right, under] = [Math.round(l + w), Math.round(t + h)];
      gl.scissor(left, tall - under, right - left, under - top);
      this.tiles(s, hall, how);
    }
    gl.disable(gl.SCISSOR_TEST);
  }
  private tiles({ tiles, view }: Storey, { sky }: Hall,
    { field, down, hole }: { field: WebGLTexture; down: number; hole: readonly number[] }): void {
    const { by: { card, shown }, quads, told } = this, { x, y, scale, wide, tall } = view;
    const { fog, deep } = StoreyPainter, gone = [...fog, 1 - Math.exp(-Math.max(0, down) / deep)];
    told[2] = 1; told[12] = 1 / wide; told[13] = 1 / tall;
    for (const { key, at: [l, t, w, h], part } of tiles) {
      const [left, over] = [x + l * scale, y + t * scale], [right, under] = [left + w * scale, over + h * scale];
      if (right < 0 || under < 0 || left > wide || over > tall) { continue; }
      told[0] = part;
      quads.add([left, over, right, under], StoreyPainter.whole, told);
      card.use(storeyed, { sky, fog: gone, hole }, { shown: shown(key), field });
      quads.sent();
    }
  }
  private static readonly none = [0, 0, 1, 0] as const;
  private static readonly whole = [0, 0, 1, 1] as const;
  private between({ arena: { storeyed: of, box }, storeys }: Frame, { sky }: Hall,
    [{ at }, field]: readonly [Storey, WebGLTexture]): void {
    if (!of?.masses?.length) { return; }
    const { view: { x, y, scale, wide, tall }, focal, up, well } = storeys!;
    const { at: [a, b], wide: far, open, row } = well;
    const seen: WardSeen = { eye: [x, y, scale, focal], page: [wide / 2, tall / 2, wide, tall], sky, up,
      fog: [...StoreyPainter.fog, StoreyPainter.deep], row, rows: [box[1], box[3]],
      well: [a, tall - b, far, open] };
    const { by: { card: { gl } } } = this;
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    this.ward.storey(of, at, seen, field);
  }
}
