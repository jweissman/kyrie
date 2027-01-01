import type { Box, PlanRoom, Point } from '../plan-types';
import { Sockets } from '../sockets';
import type { Stage } from '../stage';
import type { StructureMark } from '../structure-types';
import type { RoomForm } from './stood-asked';
import { StoodLines } from './stood-lines';

// Work from the head of the room, in squares. A form can set a pair of supports, lay a floor
// and keep a route free of later furniture. Only the resulting fixtures and marks leave the builder.
export class RoomForms {
  private readonly marks: StructureMark[] = [];
  private constructor(private readonly stage: Stage, private readonly room: PlanRoom) {}
  static lay(stage: Stage, room: PlanRoom, forms: readonly RoomForm[], entered: boolean): StructureMark[] {
    if (room.shape !== 'square' || room.hole) { return []; }
    const design = new RoomForms(stage, room);
    const { wide, long } = stage;
    const walk = forms.includes('peristyle') && Math.min(wide, long) >= 7;
    const dais = forms.includes('dais') && !entered && wide >= 5 && long >= 6;
    const inset = walk ? 2.25 : 1.25;
    const [, start, , deep] = design.treads(), head = dais ? start + deep + 0.14 : inset;
    const radius = forms.includes('roundel') ? Math.min(3, wide / 2 - inset, long / 2 - head) : 0;
    if (walk) { design.peristyle(dais || forms.includes('aisle')); }
    if (forms.includes('aisle')) { design.aisle(walk, dais, radius); }
    if (dais) { design.dais(); }
    if (radius >= 1.4) { design.roundel(radius); }
    return design.marks;
  }
  private slab(at: Box, lies: StructureMark['lies'], tone = 0): void {
    this.marks.push({ lies, tone, at: StoodLines.box(this.stage.local(at)) });
  }
  private rim(at: Point[], wide: number, tone = 0): void {
    this.marks.push({ lies: 'inlay', tone, line: true, at: [...at, at[0]!], wide });
  }
  // The width of the clear strip follows the parity of the room. The pews and benches may
  // come right up to it. The first three squares belong to the speaker or the high table.
  private aisle(walk: boolean, dais: boolean, radius: number): void {
    const { wide, long } = this.stage;
    if (wide < 5 || long < 7) { return; }
    const width = wide % 2 ? 1 : 2, start = (wide - width) / 2, edge = Math.floor((wide - 4) / 2);
    const strip = width + 0.46;
    const head: Box = dais ? this.treads() : [0, 0, wide, 0.45];
    this.stage.keep([start, 2, width, long - 2]);
    const path = Sockets.between(Sockets.edge(head, 1, strip),
      Sockets.edge([0, long - 0.45, wide, 0.45], 3, strip));
    this.slab(path, this.room.finish === 'rough' ? 'slabs' : 'carpet');
    if (walk) { return; } // The colonnade already frames the approach.
    const count = Math.max(2, Math.round((long - 3) / 3));
    for (let i = 0; i < count; i++) {
      const down = 3 + Math.round(i * (long - 5) / (count - 1));
      if (radius >= 1.4 && Math.abs(down + 0.5 - long / 2) < radius) { continue; }
      this.stage.bay('pillar', [edge, down], [wide - 1 - edge, down]);
    }
  }
  private treads(): Box {
    const { wide } = this.stage, breadth = Math.min(wide - 0.8, 6) - 0.7;
    return [(wide - breadth) / 2, 2.1, breadth, 1.36];
  }
  // Three shallow treads, a border of brass and lights by the upper landing.
  private dais(): void {
    const { wide } = this.stage;
    const breadth = Math.min(wide - 0.8, 6), edge = (wide - breadth) / 2;
    this.slab([edge, 0.1, breadth, 2], 'tile');
    this.rim(StoodLines.box(this.stage.local([edge + 0.12, 0.22, breadth - 0.24, 1.75])), 0.08);
    this.slab(this.treads(), 'steps', this.room.head);
    const left = Math.floor(edge + 0.5);
    this.stage.bay('candlestand', [left, 1], [wide - 1 - left, 1]);
    this.stage.keep([left, 2, wide - left * 2, 1]);
  }
  // The walk goes all the way round. Set the roof supports one pace in from the wall.
  private peristyle(openEnds: boolean): void {
    const { wide, long } = this.stage;
    for (const y of [0, long - 2]) { this.slab([0, y, wide, 2], 'tile'); }
    for (const x of [0, wide - 2]) { this.slab([x, 2, 2, long - 4], 'tile'); }
    this.rim(StoodLines.box(this.stage.local([1.96, 1.96, wide - 3.92, long - 3.92])), 0.12, 1);
    for (const y of [0, long - 1]) { this.stage.keep([0, y, wide, 1]); }
    for (const x of [0, wide - 1]) { this.stage.keep([x, 1, 1, long - 2]); }
    for (const y of RoomForms.posts(long)) { this.stage.bay('pillar', [1, y], [wide - 2, y]); }
    if (openEnds) { return; }
    for (const x of RoomForms.posts(wide).slice(1, -1)) { this.stage.bay('pillar', [x, 1], [x, long - 2]); }
  }
  private static posts(length: number): number[] {
    const n = Math.max(2, Math.round((length - 3) / 3));
    return Array.from({ length: n + 1 }, (_, i) => 1 + Math.round(i * (length - 3) / n));
  }
  // The points of a wind rose meet on a single ring, each dark half beside a pale one.
  private roundel(radius: number): void {
    const [x, y, w, h] = this.room.at;
    const centre: Point = [x + w / 2, y + h / 2];
    const disc = StoodLines.round(centre, [radius, radius], 32);
    this.marks.push({ lies: 'carpet', tone: 1, at: disc });
    this.rim(disc, 0.1);
    const tips = StoodLines.round(centre, [radius - 0.32, radius - 0.32], 8);
    const base = StoodLines.round(centre, [radius * 0.35, radius * 0.35], 8, Math.PI / 8);
    for (const [i, tip] of tips.entries()) {
      this.marks.push({ lies: 'inlay', at: [centre, base[i]!, tip] },
        { lies: 'inlay', tone: 2, at: [centre, tip, base[(i + 7) % 8]!] });
    }
    this.marks.push({ lies: 'inlay', tone: 1, at: StoodLines.round(centre, [0.25, 0.25], 8) });
  }
}
