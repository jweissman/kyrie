import { HallFlames } from './hall-flames';
import { HallSphere } from './hall-sphere';
import type { Around, Stands } from './hall-standing';
import type { Place, SpellId } from './hall-types';
import { HallWeb } from './hall-web';

// The four slots of whoever plays, and what stands in them (OR-14260): the missile in the first, always, and in each
// other a spell of the books that goes off by itself. They differ in where one has to stand for them, and not by how
// much they do.
export class HallSlots {
  static readonly most = 4;
  // From which level of a mage the books let them cast each.
  static readonly from: Readonly<Record<SpellId, number>> = { hands: 1, sphere: 3, web: 3 };
  readonly standing = new Map<SpellId, Stands>();
  constructor(private readonly around: Around) {}
  // Whether a spell can be taken into a slot at a level.
  open(spell: SpellId, level: number): boolean {
    return !this.standing.has(spell) && this.standing.size + 1 < HallSlots.most && level >= HallSlots.from[spell];
  }
  takes(spell: SpellId): void {
    const { around } = this, fire = this.fire.bind(this);
    this.standing.set(spell, spell === 'hands' ? new HallFlames(around, fire)
      : spell === 'sphere' ? new HallSphere(around, fire) : new HallWeb(around));
  }
  private fire(at: Place, far: number): void { for (const spell of this.standing.values()) { spell.burns?.(at, far); } }
  on(tick: number): void { for (const spell of this.standing.values()) { spell.on(tick); } }
  // Where the sphere is from whoever plays, where there is one.
  get ball(): Place | undefined {
    const sphere = this.standing.get('sphere'), { at } = this.around.player;
    return sphere instanceof HallSphere ? [sphere.at[0] - at[0], sphere.at[1] - at[1]] : undefined;
  }
  get webs(): readonly Place[] {
    const web = this.standing.get('web');
    return web instanceof HallWeb ? web.all.map(w => w.at) : [];
  }
}
