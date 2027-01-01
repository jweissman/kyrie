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
  private static readonly pieces = ['millstone', 'sacks', 'skep', 'well', 'printingpress', 'orrery', 'breadoven', 'coldoven',
    'telescope', 'hay', 'manger', 'trough', 'handcart', 'sawbench', 'bellows', 'grindstone',
    'quintain', 'shields', 'kneadingboard', 'washstand', 'herbbed', 'dryingrack', 'alembic', 'phials',
    'pew', 'lectern', 'writingdesk', 'sundial', 'font', 'vestments', 'anvil'] as const;
  static paint(kind: StructureThing, it: Placed, by: ThingBrush): boolean {
    if (kind === 'counter' || kind === 'pilgrimcot' || kind === 'reliquary' || kind === 'foldingscreen'
      || kind === 'audiencechair') {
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
    if (kind === 'settle' || kind === 'daybed' || kind === 'foldingbench') {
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
  private well(): void {
    this.scale = Math.min(this.it.box[2], this.it.box[3], 1.6);
    this.turn(stone, 0, 0, 0, 42, 41, 42, 41, 32, 5, 32);
    this.turn(sand, 0, 0, 39, 45, 46, 45, 46, 32, 39, 32);
    this.turn(water, 0, 0, 23, 33, 23, 0);
    for (const x of [-38, 38]) { this.block(oak, x, -4, 44, 8, 10, 58); }
    this.rod(dark, 5, [-45, -4, 91], [46, -4, 91]);
    this.rod(pine, 8, [-13, -4, 91], [13, -4, 91]); this.rod(straw, 1.5, [0, 1, 90], [0, 1, 23]);
    this.rod(oak, 3, [45, -4, 91], [45, 9, 79]);
  }
  // A long seat with a back to it and its ends closed. It looks to where it is turned.
  private pew(): void {
    const long = Math.max(this.it.box[2], this.it.box[3]) * 100 - 34, light: Colour = [166, 110, 64];
    this.block(oak, 1, 0, 23, 36, long, 5); this.block(dark, -3, 0, 0, 5, long - 8, 23);
    this.block(oak, -20, 0, 20, 5, long, 34); this.block(light, -21, 0, 54, 9, long + 4, 4);
    for (const y of [-long / 2, long / 2]) {
      this.block(oak, -1, y, 0, 42, 7, 44); this.block(light, -1, y, 44, 45, 9, 4);
    }
  }
  private hay(): void {
    for (let i = 0; i < 5; i++) {
      this.block(i % 2 ? pine : straw, 0, 0, i * 9, 83 - i % 2 * 5, 60, 9);
    }
    for (const x of [-23, 23]) { this.block(dark, x, 0, 0, 4, 63, 47); }
  }
  private trough(): void {
    this.block(dark, 0, 0, 7, 168, 61, 29);
    for (const x of [-62, 62]) {
      this.block(oak, x, 0, 0, 13, 74, 39, 4);
      this.block(iron, x, 0, 4, 9, 76, 32, 2);
    }
    for (const y of [-12, -3, 13]) {
      const x = this.it.dice.either(40);
      this.rod([117, 177, 177], 1.6, [x - 13, y, 38], [x + 9, y, 38]);
    }
    this.block(water, 0, 0, 36, 161, 53, 2);
    for (const y of [-30, 30]) { this.block(oak, 0, y, 35, 178, 7, 10); }
    for (const x of [-85, 85]) { this.block(pine, x, 0, 35, 8, 54, 10); }
  }
  private manger(): void {
    for (const x of [-72, 72]) {
      for (const y of [-32, 32]) { this.rod(dark, 5, [x, y, 2], [x, -y, 56]); }
    }
    for (const y of [-32, 32]) { this.block(oak, 0, y, 48, 174, 8, 9); }
    for (let i = -5; i <= 5; i++) {
      for (const y of [-32, 32]) { this.rod(pine, 4, [15 * i, y, 50], [15 * i, 0, 31]); }
      this.orb(i % 2 ? straw : pine, 14 * i, 0, 48, 13, 24, 14 + i % 3 * 3);
    }
  }
  private handcart(): void {
    this.angle += 0.1;
    for (const y of [-40, 40]) {
      this.rod(dark, 27, [-32, y - 4, 27], [-32, y + 4, 27]);
      this.rod(oak, 22, [-32, y - 5, 27], [-32, y + 5, 27]);
      this.rod(pine, 8, [-32, y - 7, 27], [-32, y + 7, 27]);
      this.block(oak, -26, y * 0.74, 37, 104, 6, 21);
      this.block(pine, 43, y * 0.6, 28, 105, 5, 6);
    }
    this.block(dark, -26, 0, 30, 104, 60, 7);
    for (const y of [-19, 0, 19]) { this.block(oak, -26, y, 37, 97, 17, 2, 1); }
    for (const x of [-75, 23]) { this.block(pine, x, 0, 37, 6, 55, 21); }
  }
  private sawbench(): void {
    this.bench(Math.min(240, Math.max(this.it.box[2], this.it.box[3]) * 90), 58);
    this.rod(steel, 6, [-63, -9, 54], [48, 10, 54]);
    this.block(dark, 60, 12, 48, 28, 19, 9); this.block(oak, 60, 12, 57, 14, 8, 1);
    for (let i = 0; i < 13; i++) { this.orb(steel, i * 8 - 59, i * 1.38 - 3, 53, 3); }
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
      this.rod(gold, 27, [x, -7, 32], [x, 3, 31]);
      this.rod(x ? red : water, 23, [x, 3, 31], [x, 6, 30]); this.orb(gold, x, 7, 30, 8);
    }
  }
  private kneadingboard(): void {
    this.bench(168, 73);
    this.block(pine, 0, 0, 48, 140, 60, 3);
    for (const x of [-38, 3]) {
      this.orb(straw, x, 0, 56, 16, 23, 10);
      for (const y of [-7, 3]) { this.rod(paper, 1.8, [x - 9, y + 4, 64], [x + 8, y - 4, 64]); }
    }
    this.rod(dark, 3, [49, -33, 58], [49, 33, 58]); this.rod(oak, 7, [49, -22, 58], [49, 22, 58]);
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
    const n = Math.min(3, Math.min(this.it.box[2], this.it.box[3]) > 1 ? 3 : 2);
    this.block(oak, 0, 0, 0, 176, 51 * n, 21); this.block([68, 48, 35], 0, 0, 21, 167, 51 * n - 8, 1);
    for (let i = 0; i < 4 * n; i++) {
      const x = (i % 4 - 1.5) * 40, y = (Math.floor(i / 4) - (n - 1) / 2) * 47;
      for (let j = 0; j < 6; j++) {
        const dx = Math.cos(j * 1.05) * 11, dy = Math.sin(j * 1.05) * 11;
        this.orb(j % 2 ? green : [94, 131, 62], x + dx, y + dy, 30, 9, 8, 10);
      }
      this.orb(i % 3 ? [163, 104, 139] : paper, x, y, 42, 6);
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
    this.turn(stone, 0, 0, 0, 30, 9, 30, 15, 15, 58, 15, 66, 36, 70, 36, 70, 0);
    this.turn(sand, 0, 0, 71, 35, 71, 0);
    for (let i = 0; i < 12; i++) {
      this.angle = i * Math.PI / 6; this.block(dark, 27, 0, 71, 9, 2, 1);
    }
    this.rod(iron, 3, [0, 0, 72], [13, 0, 99]);
  }
  private font(): void {
    this.turn(sand, 0, 0, 0, 31, 7, 31, 18, 14, 49, 14, 63, 37, 75, 37, 75, 29, 64, 22);
    this.turn(water, 0, 0, 69, 28, 69, 0);
  }
  private vestments(): void {
    this.rail();
    for (const x of [-52, 0, 52]) {
      const c = x === 0 ? paper : x < 0 ? red : [93, 55, 93] as const;
      this.block(c, x, 0, 21, 35, 11, 75);
      this.block(c, x, 0, 65, 49, 9, 24); this.block(gold, x, 6, 23, 6, 2, 67);
      this.block(gold, x, 6, 24, 35, 2, 4);
    }
  }
}
