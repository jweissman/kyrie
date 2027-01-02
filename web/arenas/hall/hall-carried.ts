import { PackPage } from '../pack/pack-page';
import type { Standing } from '../../../src/survival/hall-types';
import type { HallRules } from './hall-rules';
import type { HallSound } from './hall-sound';

// What whoever plays wears and carries, opened over the hall while it stands still (OR-14294): the pack's own page, and
// what it asks is asked of the run's own rules. stops: that the hall is to stand, or to go on from where it stood.
export class HallCarried {
  private readonly box = document.createElement('section');
  private readonly page: PackPage;
  // Whether the hall stands still for it, from the press that opens it; it is seen as soon as the rules have told it.
  open = false;
  // Whether it was ever opened with something found in it, and with anything learned, so that the key need not be said.
  private readonly known = { found: false, has: false };
  // leaves: out of the hall, and the run with it, which is only ever pressed for here.
  constructor(private readonly rules: HallRules, private readonly on: { stops(still: boolean): void; leaves(): void;
    sound: HallSound }) {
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
    this.page = new PackPage(root, rules.packs.bind(rules), this.box);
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
  private told({ pack, not }: Parameters<NonNullable<HallRules['packed']>>[0]): void {
    if (!this.open) { return; }
    this.box.hidden = false;
    this.page.hears({ told: pack, ...not && { not } });
  }
  // By the one key, opened and shut; and whether there was anything to open or shut.
  turned(): boolean {
    if (this.open) { this.shut(); return true; }
    if (!this.rules.you || this.rules.none) { return false; }
    this.open = true;
    const { level, things } = this.rules.you;
    this.known.has ||= level > 1;
    this.known.found ||= !!things;
    this.on.stops(true);
    this.rules.packs('shown');
    return true;
  }
  // What there is to be told of its key: that something was found, or that there is something to be seen there.
  asks(you: Standing | undefined): 'found' | 'has' | undefined {
    const { found, has } = this.known;
    return !found && you?.things ? 'found' : !has && (you?.level ?? 1) > 1 ? 'has' : undefined;
  }
  // Whether something of them is in the hand, which Escape lets go of first.
  get holds(): boolean { return this.open && !!this.box.querySelector('[data-holds]'); }
  // The run is over, and all of this with it.
  ends(): void { this.page.ends(); this.box.remove(); }
  private shut(): void {
    this.open = false;
    this.page.lets();
    this.box.hidden = true;
    this.on.stops(false);
  }
}
