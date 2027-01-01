import type { Point } from 'kyr-cartographer';
import { ArenaCanvas } from '../arena-canvas';
import { ArenaFrames } from '../arena-frames';
import { ArenaLens } from '../arena-lens';
import type { ArenaPainter } from '../arena-painter';
import { ArenaPainters } from '../arena-painters';
import { ArenaPlain } from '../arena-plain';
import { ArenaRests } from '../arena-rests';
import { HallHands } from './hall-hands';
import { HallPlay } from './hall-play';
import { HallRoom } from './hall-room';
import type { HallRules } from './hall-rules';
import { HallScene } from './hall-scene';

// The plain hall on the page (OR-13983). In every frame the hand is read first, whoever it walks is moved, and the view
// with them, and only then is anything else thought of (OR-14205): they stand always at the middle of it, and the floor
// goes by.
export class HallPage {
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  readonly lens = new ArenaLens(this.still);
  readonly play: HallPlay;
  private readonly page: ArenaCanvas;
  private readonly hands: HallHands;
  private readonly scene: HallScene;
  private readonly painters: ArenaPainters;
  private readonly frames: ArenaFrames;
  private readonly card = document.createElement('section');
  private readonly rests = new ArenaRests();
  private last = 0;
  // How many points of the page there are to a square, as it is, and as it is going to be.
  private nearer = 0;
  // How many squares are seen across the page at first, and how long it takes to be brought nearer, in milliseconds.
  private static readonly across = 28;
  private static readonly slow = 60;
  // others: whoever else can draw it, asked for by X; it begins with the plain painter, always (ArenaPainters).
  constructor(readonly box: HTMLElement, private readonly rules: HallRules,
    others: readonly (() => ArenaPainter)[] = []) {
    this.card.className = 'arena-card';
    this.page = new ArenaCanvas(box, this.sized.bind(this));
    this.frames = new ArenaFrames(box);
    this.play = new HallPlay(rules);
    this.scene = new HallScene(this.play, this.lens);
    this.painters = new ArenaPainters([...others, HallPage.plain], this.taken.bind(this));
    this.hands = new HallHands({ box, square: this.square.bind(this), stands: this.stands.bind(this),
      uses: this.play.uses.bind(this.play), nearer: this.zoomed.bind(this), other: this.other.bind(this) });
    box.after(this.card, this.choice());
    this.page.fit();
    this.sized();
    requestAnimationFrame(this.drawn.bind(this));
  }
  private static plain(this: void): ArenaPainter { return new ArenaPlain(); }
  private taken({ canvas }: ArenaPainter): void { this.box.prepend(canvas); }
  private square(view: Point): Point { return this.lens.square(view); }
  private stands(): Point { return this.play.walk.at; }
  private other(key: string): void {
    if (key === 'KeyF') { this.frames.turned(); }
    if (key === 'KeyX') { this.painters.turned(); }
  }
  // Fewer squares on a phone.
  private sized(): void {
    const { lens, page: { size, points } } = this, [wide] = size;
    lens.points = points;
    lens.fit(size);
    this.nearer ||= wide / (wide < 600 ? 13 : HallPage.across);
    this.zoomed(1);
    lens.scale = this.nearer;
  }
  private zoomed(times: number): void {
    const [wide, tall] = this.page.size, [across, down] = HallRoom.size,
      least = Math.max(wide / across, tall / down), most = Math.min(wide, tall) / 6;
    this.nearer = this.lens.whole(Math.max(least, Math.min(most, this.nearer * times)));
  }
  private drawn(now: number): void {
    requestAnimationFrame(this.drawn.bind(this));
    if (this.rests.due(now, performance.now() - now)) { return; }
    const gap = this.last && now - this.last, ms = Math.min(50, gap || 16);
    this.last = now;
    this.play.on(ms, this.hands.read(now));
    this.looks(ms);
    const { page: { size, points, dots } } = this;
    this.painters.paint(this.scene.frame({ size, points, canvas: dots, seconds: now / 1000,
      still: this.still }));
    this.frames.drawn(now, gap, () => `${dots.join(' by ')} points, ${this.painters.now.name}`);
    this.says();
    this.rests.done(performance.now() - now, true);
  }
  // Over whoever walks, to the whole point of the screen, so that neither they nor the floor tremble.
  private looks(ms: number): void {
    const { lens, nearer, play: { walk: { at } } } = this, part = this.still ? 1 : 1 - Math.exp(-ms / HallPage.slow);
    lens.scale = Math.abs(lens.scale / nearer - 1) < 0.002 ? nearer : lens.scale + (nearer - lens.scale) * part;
    lens.resting = lens.scale === nearer;
    const unit = lens.scale * lens.points;
    lens.at = [Math.round(at[0] * unit) / unit, Math.round(at[1] * unit) / unit];
    // What is seen, told only once the view is at rest, and not on every frame of its coming nearer.
    const [wide, tall] = this.page.size;
    if (lens.resting) { this.play.shows([Math.floor(wide / 2 / nearer), Math.floor(tall / 2 / nearer)]); }
  }
  // How many rats there may be, each offered by a button.
  private static readonly many = [[0, 'The straw alone'], [30, 'Thirty rats'], [100, 'A hundred rats']] as const;
  private choice(): HTMLElement {
    const choice = Object.assign(document.createElement('nav'), { className: 'arena-choice' });
    choice.setAttribute('aria-label', 'What is in the hall');
    for (const [rats, textContent] of HallPage.many) {
      const b = Object.assign(document.createElement('button'), { type: 'button', textContent });
      b.addEventListener('click', this.opens.bind(this, rats, choice, b));
      b.setAttribute('aria-pressed', String(!rats));
      choice.append(b);
    }
    return choice;
  }
  private opens(rats: number, choice: HTMLElement, pressed: HTMLElement): void {
    for (const b of choice.children) { b.setAttribute('aria-pressed', String(b === pressed)); }
    this.rats = rats;
    this.play.opens(rats);
    // Or the space bar would press it again, and not strike.
    pressed.blur();
  }
  private rats = 0;
  private said = '';
  private says(): void {
    const { rules: { none, hp }, play: { straw, walk, ground, left, done: { met, harm, fell, downs } } } = this;
    const lines = this.rats ? [hp && `${left || hp} of ${hp} hit points`, `${fell} fallen`,
      downs && `Brought down ${downs === 1 ? 'once' : `${downs} times`}, and whole again`]
      : ['Magic missile goes off by itself, once a second.', met && `The straw has taken ${harm} in ${met}.`,
        !ground.clear(walk.at, straw.at) && 'A wall is in its way.'];
    if (none) { lines.push('The rules are not to be had here, and nothing goes off.'); }
    const said = lines.filter(Boolean).map(String);
    if (this.said === (this.said = said.join('\n'))) { return; }
    this.card.replaceChildren(Object.assign(document.createElement('h1'), { textContent: 'A mage' }),
      ...said.map(textContent => Object.assign(document.createElement('p'), { textContent })));
  }
}
