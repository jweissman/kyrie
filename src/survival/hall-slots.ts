import { HallFireball } from './hall-fireball';
import { HallFlames } from './hall-flames';
import { HallLessons } from './hall-lessons';
import { HallSphere } from './hall-sphere';
import type { Around, Stands } from './hall-standing';
import type { Place, SpellId } from './hall-types';
import { HallWard } from './hall-ward';
import { HallWeb } from './hall-web';

// What stands in the slots of whoever plays besides the signature (OR-14260), each a spell of the books that goes off
// by itself, as their Creature has them (Sockets).
export class HallSlots {
  readonly standing = new Map<SpellId, Stands>();
  constructor(private readonly around: Around) {}
  // The spells that stand there now: each that is new begins, and each that is gone is over.
  holds(spells: readonly (string | undefined)[]): void {
    for (const [id, one] of this.standing) { if (!spells.includes(id)) { this.standing.delete(id); one.ends?.(); } }
    for (const id of spells) { if (id && HallLessons.is(id) && !this.standing.has(id)) { this.takes(id); } }
  }
  private takes(spell: SpellId): void {
    const { around } = this, fire = this.fire.bind(this);
    this.standing.set(spell, spell === 'burning_hands' ? new HallFlames(around, fire)
      : spell === 'flaming_sphere' ? new HallSphere(around, fire)
        : spell === 'web' ? new HallWeb(around)
          : spell === 'fireball' ? new HallFireball(around, fire) : new HallWard(around));
  }
  // Fire has come to a place.
  fire(at: Place, far: number): void { for (const spell of this.standing.values()) { spell.burns?.(at, far); } }
  on(tick: number): void { for (const spell of this.standing.values()) { spell.on(tick); } }
  // Where a spell strikes from, if not from whoever plays.
  from(ability: string): Place | undefined {
    const one = ability === 'flaming_sphere' || ability === 'fireball' ? this.standing.get(ability) : undefined;
    return one instanceof HallSphere ? one.at : one instanceof HallFireball ? one.from : undefined;
  }
  // Where the sphere is from whoever plays, where there is one.
  get ball(): Place | undefined {
    const sphere = this.standing.get('flaming_sphere'), { at } = this.around.player;
    return sphere instanceof HallSphere ? [sphere.at[0] - at[0], sphere.at[1] - at[1]] : undefined;
  }
  get webs(): readonly Place[] {
    const web = this.standing.get('web');
    return web instanceof HallWeb ? web.all.map(w => w.at) : [];
  }
}
