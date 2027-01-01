import type { Point } from 'kyr-cartographer';
import { ArenaCanvas } from '../arena-canvas';
import { ArenaLens } from '../arena-lens';
import type { ArenaPainter } from '../arena-painter';
import { ArenaPainters } from '../arena-painters';
import { ArenaPlain } from '../arena-plain';
import { HallTiles, type HallFloor } from '../hall/hall-floor';
import { HallLights } from '../hall/hall-lights';
import { HallRoom, type Room } from '../hall/hall-room';
import { DivePlay } from './dive-play';
import { DiveScene } from './dive-scene';
import type { Said, Told } from '../../../src/dive/dive-told';
import { DiveWords } from './dive-words';

export interface DiveFar { postMessage(told: Told): void; onmessage: ((e: MessageEvent<Said>) => void) | null }
// The dive on the page: the arena under the hall, drawn by whoever draws any arena (ArenaPainters), the four and their
// foes in it as the rules tell of them, and the words beside it. Nothing is asked of the hand but an answer.
export class DivePage {
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  readonly lens = new ArenaLens(this.still);
  readonly play: DivePlay;
  private readonly page: ArenaCanvas;
  private readonly scene: DiveScene;
  private readonly painters: ArenaPainters;
  private readonly words: DiveWords;
  private readonly names = new Map<string, HTMLElement>();
  private readonly floors = new Map<string, HallFloor>();
  private readonly small = matchMedia('(pointer: coarse)').matches;
  private readonly lights = new HallLights({ ready: this.readies.bind(this), on: this.isLit.bind(this),
    turns: this.turns.bind(this), why: this.why.bind(this) });
  private last = 0;
  // How many squares are seen beside the words, across and down, and over them on a phone; and how soon the eye goes
  // after them.
  private static readonly seen = { desk: [11, 9], phone: [7, 7.5] } as const;
  private static readonly slow = 420;
  constructor(readonly box: HTMLElement, private readonly how: { far: DiveFar | undefined; room: Room; key(): string;
    full(): ArenaPainter; leaves(): void }) {
    const { far, room } = how;
    this.page = new ArenaCanvas(box, this.sized.bind(this));
    this.play = new DivePlay(HallRoom.ground(HallRoom.floor(room)));
    this.scene = new DiveScene(this.play, this.lens, room.arena);
    this.painters = new ArenaPainters([how.full.bind(how), DivePage.plain], this.taken.bind(this));
    this.words = new DiveWords({ takes: this.takes.bind(this), again: this.begins.bind(this),
      leaves: how.leaves.bind(how) });
    box.after(this.words.box, this.lights.line);
    if (far) { far.onmessage = this.hears.bind(this); }
    this.page.fit();
    this.sized();
    this.lens.at = [...this.play.middle] as [number, number];
    requestAnimationFrame(this.drawn.bind(this));
    if (!this.small) { void this.lights.set(); }
  }
  private static plain(this: void): ArenaPainter { return new ArenaPlain(); }
  private static async waits(this: void): Promise<void> { await new Promise(done => { setTimeout(done, 4); }); }
  private taken({ canvas }: ArenaPainter): void { this.box.prepend(canvas); }
  private isLit(): boolean { return !!this.painters.now.ahead; }
  private turns(): void { this.painters.turned(); }
  private why(): string { return this.painters.why; }
  private hears({ data }: MessageEvent<Said>): void {
    if ('ready' in data) { this.begins(); } else { this.play.hears(data); }
  }
  private begins(): void {
    this.clears();
    this.how.far?.postMessage({ key: this.how.key() });
  }
  private clears(): void {
    this.play.clear();
    for (const name of this.names.values()) { name.remove(); }
    this.names.clear();
  }
  private takes(id: string): void {
    if (!this.play.asked && !this.play.ended) { return; }
    // A dive that is seen again is seen from its first room on, by people who are up.
    if (this.play.ended && id === 'see') { this.clears(); }
    [this.play.asked, this.play.ended] = [undefined, undefined];
    this.how.far?.postMessage({ takes: id });
  }
  private floor(by: ArenaPainter): HallFloor {
    const had = this.floors.get(by.name) ?? HallTiles.of(this.how.room.arena, this.lens, by, this.small);
    this.floors.set(by.name, had);
    return had;
  }
  private async readies(): Promise<boolean> {
    await this.painters.ready({ arena: this.how.room.arena, canvas: this.page.dots }, DivePage.waits, () => false);
    const by = this.painters.other();
    if (by) { await this.floor(by).ready?.(); }
    return !!by;
  }
  // The part of the page that no words lie over: beside them on a desk, over them on a phone.
  private get clear(): readonly [number, number] {
    const [wide, tall] = this.page.size;
    return wide > 900 ? [wide * 0.53, tall] : [wide, tall * 0.5];
  }
  private sized(): void {
    const { lens, page: { size, points }, clear } = this;
    const [across, down] = DivePage.seen[size[0] > 900 ? 'desk' : 'phone'];
    lens.points = points;
    lens.fit([...size]);
    lens.scale = lens.whole(Math.min(clear[0] / across, clear[1] / down));
  }
  private looks(ms: number): void {
    const { lens, clear, page: { size: [wide, tall] }, play } = this, unit = lens.scale * lens.points;
    const aside: Point = [(wide - clear[0]) / 2 / lens.scale, (tall - clear[1]) / 2 / lens.scale];
    const to = play.middle, part = this.still ? 1 : 1 - Math.exp(-ms / DivePage.slow);
    this.eye = this.eye ? [this.eye[0] + (to[0] - this.eye[0]) * part, this.eye[1] + (to[1] - this.eye[1]) * part] : to;
    lens.at = [Math.round((this.eye[0] + aside[0]) * unit) / unit, Math.round((this.eye[1] + aside[1]) * unit) / unit];
    lens.resting = true;
  }
  private eye?: Point;
  private drawn(now: number): void {
    requestAnimationFrame(this.drawn.bind(this));
    const ms = Math.min(50, this.last ? now - this.last : 16);
    this.last = now;
    this.play.on(ms);
    this.looks(ms);
    const { page: { size, points, dots }, painters } = this;
    this.scene.floor = this.floor(painters.now);
    if (painters.paint(this.scene.frame({ size, points, canvas: dots, seconds: now / 1000, still: this.still,
      lit: this.isLit() })) === undefined) { this.lights.failed(); }
    this.named();
    const { asked, ended, stands, lines, room } = this.play;
    this.words.says({ title: room ? `${room.name.charAt(0).toUpperCase()}${room.name.slice(1)}` : 'The way down',
      stands, lines, ...asked && { asked }, ...ended && { ended }, ...!this.how.far && { none: true } });
  }
  // The name of each of the four, at their feet.
  private named(): void {
    for (const { id, name, ours } of this.play.stands) {
      const p = this.play.people.get(id);
      if (!ours || !p) { continue; }
      let el = this.names.get(id);
      if (!el) {
        el = Object.assign(document.createElement('span'), { className: 'dive-name', textContent: name });
        this.names.set(id, el);
        this.box.append(el);
      }
      // And which stone it is, while it moves them.
      const { moved } = this.play, says = moved?.id === id ? `${name}: the ${moved.of}` : name;
      if (el.textContent !== says) { el.textContent = says; }
      const [x, y] = this.lens.view([p.at[0], p.at[1] + 0.28]);
      el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translateX(-50%)`;
    }
  }
}
