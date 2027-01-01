import { PackPage } from '../pack/pack-page';
import type { HallRules } from './hall-rules';

// What whoever plays wears and carries, opened over the hall while it stands still (OR-14294): the pack's own page, and
// what it asks is asked of the run's own rules. stops: that the hall is to stand, or to go on from where it stood.
export class HallThings {
  private readonly box = document.createElement('section');
  private readonly page: PackPage;
  // Whether the hall stands still for it, from the press that opens it; it is seen as soon as the rules have told it.
  open = false;
  // Whether it was ever opened, so that the key need not be said any more.
  known = false;
  constructor(private readonly rules: HallRules, private readonly stops: (still: boolean) => void) {
    const back = Object.assign(document.createElement('button'), { type: 'button', className: 'hall-back',
      textContent: 'Back to the hall' }), root = document.createElement('div');
    this.box.className = 'hall-things';
    this.box.hidden = true;
    this.box.setAttribute('aria-label', 'What you wear and carry');
    root.className = 'pack-page';
    back.addEventListener('click', this.shut.bind(this));
    this.box.append(root, back);
    document.body.append(this.box);
    this.page = new PackPage(root, rules.packs.bind(rules));
    rules.packed = this.told.bind(this);
  }
  private told({ pack, not }: Parameters<NonNullable<HallRules['packed']>>[0]): void {
    if (!this.open) { return; }
    this.box.hidden = false;
    this.page.hears({ told: pack, ...not && { not } });
  }
  // By the one key, opened and shut.
  turned(): void {
    if (this.open) { this.shut(); return; }
    if (!this.rules.you || this.rules.none) { return; }
    this.open = this.known = true;
    this.stops(true);
    this.rules.packs('shown');
  }
  // Shut, but where something is in the hand, which is let go of first; and whether there was anything to shut.
  leaves(): boolean {
    if (this.open && !this.box.querySelector('[data-holds]')) { this.shut(); return true; }
    return this.open;
  }
  private shut(): void {
    this.open = false;
    this.page.lets();
    this.box.hidden = true;
    this.stops(false);
  }
}
