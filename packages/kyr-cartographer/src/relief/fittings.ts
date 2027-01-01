import { PlanSolids } from '../plan-solids';
import { Traditions } from '../traditions';
import { Portals } from './portals';
import { RegionalChairs } from './regional-chairs';
import { Street } from '../street';
import { Streetside } from './streetside';
import { Farmstead } from './farmstead';
import { Forge } from './forge';
import { College } from './college';
import { Courtyards } from './courtyards';
import { Workyards } from './workyards';
import type { StructureThing } from '../structure-types';
import { Drying } from './drying';
import { Fishery } from './fishery';
import { Quayside } from './quayside';
import { Shopfront } from './shopfront';
import { Bathing } from './bathing';
import { Household } from './household';
import { Machinery } from './machinery';
import { Market } from './market';
import { Rest } from './rest';
import type { Colour, ProfileDepth } from './brush';
import { StillLife } from './still-life';
import type { Placed, ThingBrush } from './thing-brush';
import { Workshop } from './workshop';

const oak: Colour = [133, 82, 46], pine: Colour = [181, 126, 72], dark: Colour = [85, 55, 35];
const straw: Colour = [207, 162, 79], iron: Colour = [67, 69, 72], steel: Colour = [152, 161, 162];
const sand: Colour = [179, 167, 142], gold: Colour = [213, 165, 77], stone: Colour = [135, 130, 122];
const water: Colour = [57, 113, 128], red: Colour = [151, 51, 36], paper: Colour = [226, 207, 166];
const green: Colour = [47, 98, 65], copper: Colour = [183, 98, 48];

export class Fittings extends Workshop {
  private static readonly depths: Partial<Record<StructureThing, ProfileDepth>> = {
    worktable: [0.22, 0.02, undefined, 0.48], inlay: [0.19, 0.04, undefined, 0.42],
    canopy: [0.02, 0.05, 0.22, 0.55], instrument: [0.2, 0.04, undefined, 0.54],
    effigy: [0.12, 0.18, 0.28, 0.44], shrinework: [0.12, 0.08, 0.23, 0.5], find: [0.02, 0, undefined, 0.45],
  };
  static depth(kind: StructureThing): ProfileDepth { return this.depths[kind] ?? [0.1, 0.3, 0.12]; }
  private static readonly pieces = ['millstone', 'printingpress', 'orrery', 'breadoven', 'coldoven',
    'telescope', 'sawbench', 'bellows', 'grindstone',
    'quintain', 'shields', 'kneadingboard', 'washstand', 'herbbed', 'dryingrack', 'alembic', 'phials',
    'pew', 'lectern', 'writingdesk', 'sundial', 'font', 'vestments', 'anvil'] as const;
  private static regional(kind: StructureThing, it: Placed, by: ThingBrush): boolean {
    const tradition = Traditions.of(kind);
    if (!tradition) { return false; }
    const form = Traditions.portal(kind) ? new Portals(it, by) : new RegionalChairs(it, by);
    form.paint(tradition);
    return true;
  }
  static paint(kind: StructureThing, it: Placed, by: ThingBrush): boolean {
    if (this.regional(kind, it, by)) { return true; }
    if (kind === 'rainbarrel') { new Quayside(it, by).paint(kind); return true; }
    if (Street.has(kind) && kind !== 'wellhouse') { new Streetside(it, by).paint(kind); return true; }
    if (kind === 'skep' || kind === 'well' || kind === 'wellhouse' || kind === 'hay' || kind === 'sacks' || kind === 'manger'
      || kind === 'trough' || kind === 'handcart') {
      new Farmstead(it, by).paint(kind); return true;
    }
    if (kind === 'dropcounter' || kind === 'counter' || kind === 'pilgrimcot' || kind === 'reliquary'
      || kind === 'foldingscreen' || kind === 'audiencechair') {
      new Household(it, by).paint(kind); return true;
    }
    if (kind === 'washingline' || kind === 'netrack') { new Drying(it, by).paint(kind); return true; }
    if (kind === 'fishbasket') { new Fishery(it, by).basket(); return true; }
    if (kind === 'bracketlamp' || kind === 'fishsign' || kind === 'anchorsign' || kind === 'innsign') {
      new Shopfront(it, by).paint(kind); return true;
    }
    if (kind === 'mooringpost' || kind === 'waterbutt' || kind === 'capstan') {
      new Quayside(it, by).paint(kind); return true;
    }
    if (kind === 'rosebower' || kind === 'topiary' || kind === 'birdbath') {
      new Courtyards(it, by).paint(kind); return true;
    }
    if (kind === 'slates' || kind === 'carrel' || kind === 'quadrant') {
      new College(it, by).paint(kind); return true;
    }
    if (kind === 'smithforge') { new Forge(it, by).paint(); return true; }
    if (kind === 'handpump' || kind === 'washboard' || kind === 'cobbler' || kind === 'bellframe'
      || kind === 'wheelbench' || kind === 'toolrail') {
      new Workyards(it, by).paint(kind); return true;
    }
    if (kind === 'breadstall' || kind === 'potstall' || kind === 'bookstall' || kind === 'flowerstall'
      || kind === 'cheesestall' || kind === 'fishstall' || kind === 'fruitstall' || kind === 'silkstall' || kind === 'spicestall') {
      new Market(it, by).paint(kind); return true;
    }
    if (kind === 'balance' || kind === 'spinningwheel' || kind === 'windlass') {
      new Machinery(it, by).paint(kind); return true;
    }
    if (kind === 'windowseat' || kind === 'settle' || kind === 'daybed' || kind === 'foldingbench') {
      new Rest(it, by).paint(kind); return true;
    }
    if (kind === 'cedartub' || kind === 'laver' || kind === 'ewer') {
      new Bathing(it, by).paint(kind); return true;
    }
    const piece = this.pieces.find(p => p === kind);
    if (!piece) { return false; }
    const f = new Fittings(it, by);
    f.angle = piece === 'pew' ? it.facing * Math.PI / 2 : it.across || Math.max(it.box[2], it.box[3]) < 2 ? 0 : Math.PI / 2;
    f[piece]();
    f.finish();
    return true;
  }
  // Each end carries a rail and the back panels rest on the seat.
  private pew(): void {
    const span = Math.max(this.it.box[2], this.it.box[3]) * 100 - 34;
    this.block(oak, 1, 0, 23, 36, span, 6, 1);
    this.block(dark, -10, 0, 10, 6, span, 7);
    this.block(dark, -20, 0, 24, 5, span, 32);
    this.block(pine, -20, 0, 55, 10, span + 4, 5, 2);
    const n = Math.max(1, Math.round(span / 49));
    for (let i = 0; i < n; i++) {
      const y = span * ((i + 0.5) / n - 0.5);
      this.block(oak, -17, y, 31, 5, span / n - 6, 22, 2);
      this.block([154, 94, 48], -14, y, 34, 2, span / n - 13, 16, 1);
    }
    for (const y of [-span / 2, span / 2]) {
      this.block(oak, -1, y, 0, 42, 7, 44, 2);
      this.block(pine, -1, y, 44, 45, 9, 5, 2);
      this.turn(oak, -20, y, 48, 5, 60, 5, 63, 3);
      this.orb(pine, -20, y, 65, 5);
    }
  }
  private sawbench(): void {
    const width = Math.min(240, Math.max(this.it.box[2], this.it.box[3]) * 90);
    this.bench(width, 58);
    this.scale = Math.min(width / 150, 1);
    this.lift = 0.48;
    this.angle += 0.17;
    this.relief(steel, [[-66, -5, 0], [38, -13, 0], [38, 7, 0], [-66, 7, 0]], 3, 3);
    for (let x = -65; x < 33; x += 7) {
      this.carve(iron, [[x, 6, 0], [x + 2, 12, 0], [x + 7, 6, 0]], 2);
    }
    this.block(dark, 41, 0, 0, 13, 28, 6, 2);
    this.block(oak, 62, 0, 0, 8, 28, 7, 2);
    for (const y of [-11, 11]) {
      this.block(oak, 50, y, 0, 29, 6, 6, 2);
      this.orb(gold, 41, y * 0.67, 6, 2.2);
    }
  }
  private anvil(): void {
    this.angle = -0.21;
    this.turn(dark, 0, 0, 0, 27, 24, 24, 24, 0);
    this.block(iron, -2, 0, 24, 46, 31, 8); this.block(iron, -2, 0, 32, 24, 20, 15);
    this.block(iron, -5, 0, 47, 53, 27, 10); this.block(steel, -5, 0, 57, 54, 27, 2);
    for (let j = 0; j < 4; j++) { this.rod(steel, 10 - j * 2, [20 + 6 * j, 0, 52], [27 + 6 * j, 0, 52]); }
  }
  private bellows(): void {
    this.angle = -0.62;
    this.rod(iron, 8, [25, 0, 13], [51, 0, 13], 3);
    this.rod(copper, 8, [27, 0, 13], [33, 0, 13], 7);
    for (const z of [6, 13, 20]) {
      this.orb(z === 13 ? dark : oak, -5, 0, z, 36, 23, 6);
      this.rod(oak, 4, [-51, 0, z], [-26, 0, z]);
    }
    for (const x of [-20, 0, 17]) {
      for (const s of [-1, 1]) { this.orb(straw, x, s * (x === 17 ? 13 : 17), 24, 2.6); }
    }
    this.turn(gold, -14, 0, 24, 10, 27, 10, 27, 5);
    this.turn(dark, -14, 0, 26, 5, 26, 0);
  }
  private grindstone(): void {
    this.angle = -0.31;
    this.rod(stone, 35, [0, -10, 47], [0, 10, 47]);
    for (const y of [-16, 16]) {
      for (const x of [-28, 28]) { this.rod(oak, 4, [x, y, 2], [0, y, 48]); }
    }
    this.rod(sand, 27, [0, 10, 47], [0, 11, 47]);
    this.rod(dark, 12, [0, 11, 47], [0, 14, 47]);
    this.rod(iron, 5, [0, -25, 47], [0, 28, 47]);
    this.rod(pine, 3, [0, 27, 47], [18, 27, 32]);
  }
  private quintain(): void {
    this.angle -= 0.19;
    this.turn(dark, 0, 0, 0, 23, 7, 23, 16, 8, 118, 7, 118, 0);
    this.block(pine, 0, 0, 94, 164, 8, 7);
    this.rod(gold, 26, [-60, 4, 88], [-60, 10, 88]);
    this.rod(red, 23, [-60, 10, 88], [-60, 13, 88]);
    this.orb(gold, -60, 13, 88, 8);
    this.rod(dark, 2, [69, 0, 94], [69, 0, 69]); this.orb(oak, 69, 0, 55, 14, 14, 21);
  }
  private shields(): void {
    this.block(oak, 0, 0, 0, 171, 36, 8); this.block(dark, 0, -12, 8, 160, 8, 50);
    for (const x of [-55, 0, 55]) {
      this.rod(gold, 27, [x, -7, 34], [x, 0, 34]);
      this.rod(x ? red : water, 24, [x, 0, 34], [x, 3, 34]);
      for (let i = 0; i < 8; i++) {
        const t = i * Math.PI / 4, u = Math.cos(t), v = Math.sin(t);
        this.rod(i % 2 ? pine : paper, 3, [x + 7 * u, 4, 34 + 7 * v], [x + 20 * u, 4, 34 + 20 * v], 0.5);
      }
      this.orb(gold, x, 5, 34, 8);
    }
  }
  private kneadingboard(): void {
    this.bench(168, 73);
    this.block(pine, 0, 0, 48, 140, 60, 3);
    for (let i = 0; i < 37; i++) {
      const x = this.it.dice.between(-64, 28), y = this.it.dice.either(26);
      this.orb(paper, x, y, 51, 1.8, 2, 0.6);
    }
    for (const x of [-38, 3]) {
      this.orb([212, 151, 69], x, 0, 56, 16, 23, 11);
      for (const y of [-7, 3]) { this.rod(paper, 2, [x - 9, y + 5, 65], [x + 8, y - 3, 65]); }
    }
    this.rod(dark, 3, [49, -33, 58], [49, 33, 58]); this.rod([157, 88, 45], 7, [49, -22, 58], [49, 22, 58]);
  }
  private washstand(): void {
    this.bench(93, 67);
    this.turn(paper, -12, 1, 48, 13, 63, 25, 63, 21, 52, 12);
    this.turn(water, -12, 1, 60, 21, 60, 0);
    this.block(paper, 25, 21, 48, 18, 29, 3);
    this.block(paper, 25, 34, 19, 18, 3, 31);
    this.block(red, 25, 34, 23, 18, 4, 4);
    this.orb(sand, 27, -7, 61, 12, 12, 15); this.turn(sand, 27, -7, 69, 8, 79, 6, 81, 9, 81, 5);
  }
  private herbbed(): void {
    const rows = Math.min(this.it.box[2], this.it.box[3]) > 1 ? 3 : 2;
    const depth = rows === 3 ? 156 : 84, { dice } = this.it;
    this.block(dark, 0, 0, 0, 176, depth, 19);
    this.block([68, 48, 35], 0, 0, 19, 168, depth - 8, 1);
    for (const side of [-1, 1]) {
      this.block(pine, 0, side * (depth / 2 - 3), 18, 176, 6, 6, 1);
      this.block(pine, 85 * side, 0, 18, 6, depth - 12, 6, 1);
      for (const y of [-1, 1]) { this.block(oak, 84 * side, y * (depth / 2 - 3), 0, 9, 9, 28, 2); }
    }
    for (let i = 0; i < 4 * rows; i++) {
      const x = (i % 4 - 1.5) * 40 + dice.either(3), y = (Math.floor(i / 4) - (rows - 1) / 2) * (rows === 3 ? 46 : 36);
      const a = dice.next() * 6.28;
      for (let j = 0; j < 8; j++) {
        const t = a + j * Math.PI / 4, dx = Math.cos(t), dy = Math.sin(t), z = dice.between(25, 40);
        const c: Colour = j % 2 ? green : i % 2 ? [114, 152, 69] : [81, 143, 97];
        this.rod(c, 3, [x, y, 21], [x + dx * 11, y + dy * 11, z], 6);
        this.rod(c, 6, [x + dx * 11, y + dy * 11, z], [x + dx * 19, y + dy * 19, z + 2], 0.3);
      }
      if (i % 3 === 1) { continue; }
      const z = dice.between(40, 51);
      this.rod(green, 1.5, [x, y, 22], [x + 4, y, z]);
      for (let j = 0; j < 3; j++) {
        this.orb(i % 3 ? paper : [167, 108, 181], x + 3 + j, y, z - j * 4, 3 + j);
      }
    }
  }
  private rail(): void {
    if (!this.it.across) { this.angle -= 0.23; }
    for (const x of [-83, 83]) {
      this.block(dark, x, 0, 0, 12, 49, 6); this.block(oak, x, 0, 5, 7, 7, 94);
    }
    this.rod(pine, 4, [-92, 0, 93], [92, 0, 93]);
  }
  private dryingrack(): void {
    this.rail();
    for (let j = -2; j <= 2; j++) {
      const x = 31 * j, z = 51 + j % 2 * 8;
      this.rod(straw, 2, [x, 0, 96], [x, 0, z]);
      for (const q of [-1, 0, 1]) {
        this.rod(q ? green : [104, 130, 62], 5, [x, 0, z + 9], [x + q * 9, q * 6, z - 16]);
        this.orb([135, 87, 126], x + q * 9, q * 6, z - 17, 5);
      }
    }
  }
  private alembic(): void {
    this.bench(165, 71);
    this.turn(iron, -40, 0, 48, 29, 66, 29, 66, 0); this.orb(copper, -40, 0, 85, 28);
    this.turn(gold, -40, 0, 102, 13, 116, 9, 117, 0);
    this.rod(copper, 5, [-40, 0, 114], [6, 0, 121]); this.rod(copper, 4, [6, 0, 121], [47, 0, 93]);
    this.orb(water, 47, 0, 66, 19); this.turn(steel, 47, 0, 80, 9, 95, 6, 95, 0);
  }
  private phials(): void {
    this.bench(170, 51);
    for (const [j, c] of [green, water, red, gold, green].entries()) {
      const x = 32 * j - 64, h = 82 - j % 2 * 7;
      this.turn(c, x, 0, 48, 11, h - 12, 11, h - 7, 5, h, 5, h, 0);
      this.rod(pine, 5, [x, 0, h], [x, 0, h + 5]); this.block(paper, x, 11, 55, 12, 1, 8);
    }
  }
  private lectern(): void {
    this.block(dark, 0, 0, 0, 55, 42, 7); this.block(oak, 0, 0, 7, 18, 16, 59);
    this.block(oak, 0, 0, 66, 74, 55, 6);
    new StillLife(this.it, this.by).paint('spread', 0.72);
  }
  private writingdesk(): void {
    const w = Math.min(156, 91 * Math.max(this.it.box[2], this.it.box[3]));
    this.bench(w, 66);
    const x = w * 0.28;
    this.block([46, 67, 54], -9, 0, 48, Math.min(w - 25, 83), 57, 1);
    this.block(paper, -15, 0, 49, 37, 46, 1);
    this.orb(red, -4, 16, 51, 5, 5, 2);
    for (let i = -2; i <= 2; i++) { this.block(dark, -15, i * 6 - 3, 50, 24, 2.2, 0.5); }
    this.turn(iron, x, -5, 48, 10, 61, 8, 61, 0);
    this.rod(straw, 1.6, [x, -5, 59], [x + 13, -17, 96]);
    this.orb(paper, x + 10, -14, 87, 4, 4, 13);
  }
  private sundial(): void {
    const bronze: Colour = [126, 78, 35], patina: Colour = [40, 88, 83], rim: Colour = [237, 189, 91];
    this.block(stone, 0, 0, 0, 51, 51, 9, 4);
    this.turn(sand, 0, 0, 9, 24, 14, 24, 20, 15, 51, 11, 57, 18, 60, 18);
    this.turn(bronze, 0, 0, 16, 19, 20, 18, 22, 14);
    this.turn(gold, 0, 0, 50, 14, 53, 15);
    this.turn(bronze, 0, 0, 58, 15, 64, 38, 69, 38, 69, 0);
    this.turn(rim, 0, 0, 68, 39, 71, 39, 72, 37, 72, 34, 70, 34);
    this.turn(patina, 0, 0, 69, 35, 71, 35, 71, 0);
    // The hour lines share the heel of the gnomon. The fan stops at dawn and dusk.
    for (let i = -6; i <= 6; i++) {
      const t = i * Math.PI / 12, u = Math.sin(t), v = -Math.cos(t);
      const r = 8 * Math.cos(t) + Math.sqrt(32 ** 2 - (8 * u) ** 2);
      const a = i % 3 ? r - 8 : r - 17;
      this.rod(i % 3 ? gold : rim, i % 3 ? 1.2 : 1.7, [u * a, 8 + v * a, 71], [u * r, 8 + v * r, 71]);
    }
    this.turn(gold, 0, 9, 71, 6, 73, 5, 73, 0);
    for (const x of [-9, 0, 9]) { this.orb(gold, x, 24, 71, x ? 1.5 : 2.5); }
    this.carve([26, 49, 52], [[0, 8, 0], [24, 16, 0], [21, 22, 0]], 72);
    this.angle = -0.22;
    for (const y of [6, 8]) { this.carve(bronze, [[-2, 72, 0], [23, 72, 0], [23, 95, 0]], y, true); }
    this.rod(rim, 2, [-2, 7, 73], [23, 7, 96]);
    this.rod(gold, 2, [23, 7, 72], [23, 7, 96]);
  }
  private font(): void {
    this.scale = PlanSolids.fontScale(this.it.box[2], this.it.box[3]);
    const ivory: Colour = [227, 210, 168], blue: Colour = [42, 70, 91], gilt: Colour = [199, 145, 56];
    this.angle = Math.PI / 8;
    this.lathe(stone, [0, 0], [0, 37, 6, 37, 9, 33, 9, 0], 8);
    this.lathe(ivory, [0, 0], [9, 30, 14, 30, 18, 24, 18, 0], 8);
    this.turn(blue, 0, 0, 18, 20, 21, 16, 47, 16, 50, 20);
    for (let i = 0; i < 8; i++) {
      const t = i * Math.PI / 4, x = 16 * Math.cos(t), y = 16 * Math.sin(t);
      this.turn(sand, x, y, 18, 6, 23, 4, 43, 4, 48, 7);
    }
    this.turn(gilt, 0, 0, 46, 22, 50, 23);
    this.lathe(ivory, [0, 0], [49, 22, 58, 36, 61, 36, 61, 0], 8);
    this.lathe(blue, [0, 0], [61, 35, 74, 35], 8);
    this.lathe(ivory, [0, 0], [74, 35, 77, 38, 81, 38, 83, 36, 83, 29, 79, 27, 68, 23, 68, 0], 8);
    this.lathe(gilt, [0, 0], [77, 38.5, 79, 38.5], 8);
    for (let i = 0; i < 8; i++) {
      this.angle = i * Math.PI / 4;
      this.block(sand, 13, 32, 60, 5, 5, 15, 1);
      this.orb(gilt, 0, 32, 67, 7, 3, 6);
      this.orb(ivory, 0, 35, 67, 3, 1, 3);
    }
    this.angle = Math.PI / 8;
    this.lathe(gilt, [0, 0], [83, 34, 83.4, 34, 83.4, 32, 83, 32], 8);
    this.turn([31, 99, 122], 0, 0, 76, 26, 76, 0);
    this.turn([51, 146, 161], -2, 1, 76.2, 21, 76.2, 0);
    this.angle = 0;
    this.rod([155, 218, 219], 1.3, [-17, 6, 76.3], [-6, 6, 76.3]);
    this.rod([196, 235, 223], 1, [-8, 10, 76.3], [-2, 10, 76.3]);
  }
  private vestments(): void {
    this.rail();
    for (const x of [-52, 0, 52]) {
      const c = x === 0 ? paper : x < 0 ? red : [93, 55, 93] as const;
      const hem = x ? 18 : 12;
      this.rod(gold, 1.8, [x, 0, 96], [x, 0, 85]);
      for (const side of [-1, 1]) {
        this.rod(c, 7, [x + side * 6, 0, 83], [x + side * 21, 0, 72], 5);
        this.rod(c, 5, [x + side * 21, 0, 72], [x + side * 22, 2, 53], 6);
        this.rod(gold, 6, [x + side * 22, 2, 53], [x + side * 22, 2, 56]);
        this.rod(gold, 1.6, [x + side * 9, 6, 84], [x, 7, 73]);
      }
      for (let j = -2; j <= 2; j++) {
        const y = j % 2 ? -1 : 1;
        this.rod(c, 4.7, [x + j * 7, y, hem], [x + j * 4, y, 84], 5);
        this.rod(gold, 4.9, [x + j * 7, y, hem + 2], [x + j * 7, y, hem + 5]);
      }
      this.block(x ? gold : red, x, 6, hem + 3, 4, 2, 72 - hem);
    }
  }
}
