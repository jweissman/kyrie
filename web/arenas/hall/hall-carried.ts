import { BuildPage, type BuildSeen } from '../pack/build-page';
import { HallReels } from './hall-reels';
import type { HallRules } from './hall-rules';
import type { HallSound } from './hall-sound';
import type { Film, ThingAsked } from './hall-told';

// What whoever plays wears and carries, opened over the hall while it stands still (OR-14294): the pack's own page, and
// what it asks is asked of the run's own rules. stops: that the hall is to stand, or to go on from where it stood.
export class HallCarried {
  private readonly box = document.createElement('section');
  private readonly page: BuildPage;
  // Whether the hall stands still for it, from the press that opens it; it is seen as soon as the rules have told it.
  open = false;
  // Whether it was ever opened with something found in it, so that the key need not be said any more.
  known = false;
  // leaves: out of the hall, and the run with it, which is only ever pressed for here.
  constructor(private readonly rules: HallRules, private readonly on: { stops(still: boolean): void; leaves(): void;
    sound: HallSound; reels: HallReels }) {
    const ways = document.createElement('nav'), root = document.createElement('div');
    this.box.className = 'hall-things';
    this.box.hidden = true;
    this.box.setAttribute('aria-label', 'What you wear and carry');
    root.className = 'pack-page';
    ways.className = 'hall-ways';
    ways.append(HallCarried.way('Back to the run', this.shut.bind(this)), HallCarried.way('Leave the run', on.leaves),
      this.sounds(on.sound));
    this.box.append(root, ways);
    document.body.append(this.box);
    this.page = new BuildPage(root, rules.packs.bind(rules), this.box, { sees: this.sees.bind(this) });
    for (const what of ['pointermove', 'pointerdown', 'keydown']) {
      window.addEventListener(what, this.stirs.bind(this), { signal: this.heard.signal });
    }
    rules.packed = this.told.bind(this);
  }
  // The one line there is of the sound: whether it is on, and its key.
  private sounds(sound: HallSound): HTMLElement {
    const way = HallCarried.way('', sound.turned.bind(sound));
    sound.shown = HallCarried.says.bind(this, way, sound);
    sound.shown();
    return way;
  }
  private static says(way: HTMLElement, { isOn }: HallSound): void {
    way.textContent = `Sound is ${isOn ? 'on' : 'off'} (M)`;
  }
  private static way(textContent: string, goes: () => void): HTMLElement {
    const way = Object.assign(document.createElement('button'), { type: 'button', textContent });
    way.dataset.nav = '';
    way.addEventListener('click', goes);
    return way;
  }
  // The thing that one is on, at work in a place (HallReels): a part of the line, as its words are, and gone with them.
  private readonly reel = Object.assign(document.createElement('div'), { className: 'hall-reel' });
  private readonly films = new Map<string, Film>();
  private seen?: BuildSeen | undefined;
  // What is pointed at; and whether the hand has done anything since the page was opened: until then no film is made.
  private at?: BuildSeen | undefined;
  private hand = false;
  private readonly heard = new AbortController();
  private stirs(e: Event): void {
    const still = e instanceof PointerEvent && e.type === 'pointermove' && !e.movementX && !e.movementY;
    if (this.hand || this.box.hidden || still) { return; }
    this.hand = true;
    this.sees(this.at);
  }
  private static of({ thing, at }: ThingAsked): string { return `${thing} ${at}`; }
  private sees(seen?: BuildSeen): void {
    const was = this.seen, now = this.open && this.hand ? seen : undefined;
    [this.at, this.seen] = [seen, now];
    if (!now) { this.reel.remove(); this.on.reels.drops(HallReels.thing); return; }
    if (this.reel.parentElement !== now.line) { now.line.append(this.reel); }
    if (was && HallCarried.of(was) === HallCarried.of(now)) { return; }
    const { thing, at } = now, film = this.films.get(HallCarried.of(now));
    this.reel.replaceChildren();
    this.on.reels.drops(HallReels.thing);
    if (film) { this.draws(film); } else { this.rules.films({ thing, at }); }
  }
  private draws(film: Film): void {
    const { reels } = this.on, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.reel.replaceChildren(reels.shows(film, HallReels.thing, still));
    reels.first(HallReels.thing);
  }
  // One of them has come.
  shows({ film, ...of }: { film: Film } & ThingAsked): void {
    this.films.set(HallCarried.of(of), film);
    if (this.seen && HallCarried.of(this.seen) === HallCarried.of(of)) { this.draws(film); }
  }
  private told({ pack, not }: Parameters<NonNullable<HallRules['packed']>>[0]): void {
    if (!this.open) { return; }
    this.box.hidden = false;
    this.page.hears({ told: pack, ...not && { not } });
  }
  // By the one key, opened and shut; and whether there was anything to open or shut.
  turned(): boolean {
    if (this.open) { this.shut(); return true; }
    if (!this.rules.you || this.rules.none) { return false; }
    [this.open, this.hand] = [true, false];
    this.films.clear();
    this.known ||= !!this.rules.you.things;
    this.on.stops(true);
    this.rules.packs('shown');
    return true;
  }
  // Whether something of them is in the hand, which Escape lets go of first.
  get holds(): boolean { return this.open && !!this.box.querySelector('[data-holds]'); }
  // The run is over, and all of this with it.
  ends(): void { this.page.ends(); this.heard.abort(); this.box.remove(); }
  private shut(): void {
    this.open = false;
    this.page.lets();
    this.sees();
    this.box.hidden = true;
    this.on.stops(false);
  }
}
