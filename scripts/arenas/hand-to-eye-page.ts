/// <reference lib="dom" />
import type { ArenaPage } from '../../web/arenas/arena-page';
import type { ArenaPainters } from '../../web/arenas/arena-painters';
import type { Frame } from '../../web/arenas/arena-painter';
import type { ArenaPlay } from '../../web/arenas/arena-play';
import type { ArenaView } from '../../web/arenas/arena-view';
import type { HallPage } from '../../web/arenas/hall/hall-page';
import type { HallStage } from '../../web/arenas/hall/hall-stage';
import type { Kept } from '../../src/survival/hall-kept';
import type { Pressed, Seen } from './hand-to-eye-reads';

type Point = readonly [number, number];
// What the tool reads of the pages, as they are, whatever of it is their own.
interface Castle { view: Pick<ArenaView, 'lens' | 'stands'> & { painters: ArenaPainters }; play?: ArenaPlay;
  shown?: { kind: string }; below?: HallPage; passing: boolean }
type Basement = Pick<HallPage, 'lens' | 'play'> & { painters: HallStage['painters'] };

// The page's part of the measure from the hand to the eye (scripts/arenas/hand-to-eye.ts). All that the page does in a
// frame is done between two readings of its own, so that it can say what was to be seen in each, and when that was
// shown: as the next frame begins, by when the card has the last one. So a program that the card finishes, or a picture
// that is unpacked on the page's own thread, counts for as long as the eye waits for it. It changes nothing there.
class HandToEyePage {
  private readonly all: Seen[] = [];
  private readonly keys: Pressed[] = [];
  private readonly asks = window.requestAnimationFrame.bind(window);
  private on?: Document;
  private queue = new Map<number, FrameRequestCallback>();
  private last?: Omit<Seen, 'shown'>;
  private painted?: Frame;
  private paints = 0;
  private id = 0;
  private readonly met = new WeakSet<object>();
  constructor() {
    window.requestAnimationFrame = this.asked.bind(this);
    window.cancelAnimationFrame = this.lets.bind(this);
    this.begins();
  }
  // A page within a page has the window of the empty one that it was at first, and begins in that; but its frames and
  // its keys end with it. So it is begun again as the page that has come there asks for its first frame.
  private begins(): void {
    if (this.on === document) { return; }
    this.on = document;
    for (const what of ['keydown', 'keyup', 'click']) { window.addEventListener(what, this.hears.bind(this), true); }
    this.asks(this.frame.bind(this));
  }
  private asked(does: FrameRequestCallback): number {
    this.begins();
    this.queue.set(++this.id, does);
    return this.id;
  }
  private lets(id: number): void { this.queue.delete(id); }
  private static get castle(): Castle | undefined {
    return (window as unknown as { kyrieArenasPage?: ArenaPage }).kyrieArenasPage as unknown as Castle | undefined;
  }
  private static get hall(): Basement | undefined {
    return (window as unknown as { kyrieHall?: HallPage }).kyrieHall as unknown as Basement | undefined;
  }
  // The run, while it is the run that is played.
  private static get run(): Basement | undefined {
    const { castle, hall } = this;
    return castle && !castle.below ? undefined : hall;
  }
  private hears(e: Event): void {
    if (e instanceof KeyboardEvent && e.repeat) { return; }
    this.keys.push({ what: `${e.type} ${e instanceof KeyboardEvent ? e.code : ''}`.trim(),
      when: performance.timeOrigin + e.timeStamp });
  }
  private frame(now: number): void {
    const began = performance.now();
    if (this.last) { this.all.push({ ...this.last, shown: performance.timeOrigin + began }); }
    this.asks(this.frame.bind(this));
    this.wraps();
    const all = this.queue;
    this.queue = new Map();
    for (const does of all.values()) {
      try { does(now); } catch (e) { reportError(e); }
    }
    this.last = { ...this.reads(), when: performance.timeOrigin + now, took: performance.now() - began };
  }
  // Whoever paints tells of each frame that they are given: the castle and the run have the same painters.
  private wraps(): void {
    const painters = HandToEyePage.castle?.view.painters ?? HandToEyePage.hall?.painters;
    if (!painters || this.met.has(painters)) { return; }
    this.met.add(painters);
    painters.paint = this.paint.bind(this, painters.paint.bind(painters));
  }
  private paint(paints: ArenaPainters['paint'], frame: Frame): boolean | undefined {
    [this.painted, this.paints] = [frame, this.paints + 1];
    return paints(frame);
  }
  private reads(): Omit<Seen, 'shown' | 'when' | 'took'> {
    const { castle, run } = HandToEyePage, { painted } = this, who = painted?.who[0];
    const lens = run?.lens ?? castle?.view.lens, body = who?.body;
    return { place: run ? 'run' : painted?.arena.kind ?? '', paints: this.paints, words: HandToEyePage.words,
      light: HandToEyePage.light, points: lens?.scale ?? 0, view: lens ? [...lens.at] : [0, 0],
      at: who ? [...who.at] : [0, 0], swing: body?.swing ?? painted?.swing?.part ?? 0,
      bolts: run?.play.bolts.all.length ?? 0,
      rings: run?.play.feel.rings([0, 0], false).length ?? 0, outlined: painted?.outlined?.name ?? '' };
  }
  // All that is said on the page, but what goes on by itself; and how light the picture is.
  private static get words(): string {
    const own = document.querySelector('.arena-card, .hall-told');
    if (!own) {
      const frames = [...document.querySelectorAll('iframe')].filter(f => getComputedStyle(f).visibility !== 'hidden');
      return `${frames.length} ${document.body?.innerText ?? ''}`;
    }
    return [...document.querySelectorAll<HTMLElement>('.arena-card, .hall-told')]
      .filter(e => !e.hidden && e.offsetParent !== null).map(e => e.textContent).join('\n');
  }
  private static get light(): number {
    let light = 1;
    const all = document.querySelectorAll('.arena-frame > canvas');
    for (let e: Element | null = all[all.length - 1] ?? null; e; e = e.parentElement) {
      light *= Number(getComputedStyle(e).opacity);
    }
    return light;
  }
  // Everything since it last was asked, and the last few of what was told then: what stood as the next key came, and
  // how fast they went.
  says(): { seen: Seen[]; keys: Pressed[] } {
    const seen = this.all.splice(0);
    this.all.push(...seen.slice(-14));
    return { seen, keys: this.keys.splice(0) };
  }
  // Whoever walks the castle, stood before a thing of it so that they face it, by its name. Whether there is a place.
  stands(name: string): boolean {
    const { castle } = HandToEyePage, play = castle?.play, thing = play?.pointed.find(p => p.name === name);
    if (!castle || !play || !thing) { return false; }
    const [x, y] = HandToEyePage.middle(thing.outline);
    for (let far = 0.6; far < 4; far += 0.3) {
      for (let n = 0; n < 16; n++) {
        const way = n * Math.PI / 8;
        play.walk.set([x + Math.cos(way) * far, y + Math.sin(way) * far]);
        play.walk.facing = way + Math.PI > Math.PI ? way - Math.PI : way + Math.PI;
        if (play.faced?.name === name) { castle.view.stands(); return true; }
      }
    }
    return false;
  }
  private static middle(all: readonly Point[]): Point {
    const [x, y] = [0, 1].map(i => (Math.min(...all.map(p => p[i]!)) + Math.max(...all.map(p => p[i]!))) / 2);
    return [x!, y!];
  }
  // What is pointed at of a way of this arena, by its name.
  by(way: string): string | undefined {
    return HandToEyePage.castle?.play?.pointed.find(p => p.of === way)?.name;
  }
  // The run taken up as it was kept.
  opens(kept: Kept): void { HandToEyePage.hall?.play.opens('hand-to-eye', kept); }
  get still(): { place: string; passing: boolean; ready: number; offers: boolean; lit: boolean } {
    const { castle, run } = HandToEyePage, painters = castle?.view.painters ?? run?.painters;
    return { place: run ? 'run' : castle?.shown?.kind ?? '', passing: !!castle?.passing,
      ready: run?.play.ready ?? 0, offers: !!run?.play.offers, lit: !!painters?.now.ahead };
  }
}
Object.assign(window, { kyrieHandToEye: new HandToEyePage() });
