import { HallClock } from './hall-clock';
import type { Around, Stands, Target } from './hall-standing';
import type { Likeness, Place } from './hall-types';

// One of them: its name, and which way it stands from whoever plays, as an angle.
interface Image { id: string; turn: number; at: Place }

// Fork alone in the aura: mirror images stand about whoever has it, as many as the spell of that name has for them,
// each on a side of its own and as far off as one can take it for whoever plays; and they go as whoever plays goes.
// Each foe goes for one of them all (HallBeliefs), and an image that is struck is gone. There are others a while after
// the last.
export class HallImages implements Stands {
  static readonly spell = 'mirror_image';
  // off: how far off they stand, in squares; nearer: by how much less where there is a wall, and how near at the least.
  private static readonly is = { status: 'mirror_images', rests: 6, most: 4, off: 2.7, nearer: 0.45,
    least: 0.9 } as const;
  readonly ability = HallImages.spell;
  private ready = 0;
  private all: Image[] = [];
  private made = 0;
  // How many times they have stood up.
  stood = 0;
  constructor(private readonly around: Around) {}
  get many(): number { return this.all.length; }
  get shown(): readonly Likeness[] { return this.all.map(({ id, at }) => ({ id, as: 'image', at })); }
  get targets(): readonly Target[] {
    return this.all.map(({ id, at }) => ({ image: id, at, round: this.around.player.round }));
  }
  again(tick: number): void { if (!this.many) { this.ready = tick; } }
  on(tick: number): void {
    if (this.many) { this.ready = tick + HallImages.is.rests * HallClock.ticks; } else if (tick >= this.ready) {
      this.stands(tick);
    }
    for (const one of this.all) { one.at = this.off(one.turn); }
  }
  // The rules say how many; and from then on the hall has them, and not the rules, which would have one in the way of a
  // blow of somebody's who has found whoever plays.
  private stands(tick: number): void {
    const { player: { fighter }, self } = this.around, { status, most } = HallImages.is;
    self(this.ability, String(tick));
    const many = Math.min(most, fighter.statuses.find(s => s.id === status)?.images ?? 0);
    fighter.statuses = fighter.statuses.filter(s => s.id !== status);
    this.stood++;
    // Toward the nearest foe there is whoever plays, and none of them before them: the first two go out to the sides.
    const [x, y] = this.around.way(), from = Math.atan2(y, x);
    this.all = Array.from({ length: many }, (_, n) => this.one(from + 2 * Math.PI * (n + 0.5) / many));
  }
  private one(turn: number): Image { return { id: `image-${++this.made}`, turn, at: this.off(turn) }; }
  private off(turn: number): Place {
    const { player: { at: [x, y], round }, ground } = this.around, { off, nearer, least } = HallImages.is;
    for (let far: number = off; ; far -= nearer) {
      const to = ground.stood([x + Math.cos(turn) * far, y + Math.sin(turn) * far], round);
      if (far - nearer < least || ground.clear([x, y], to)) { return to; }
    }
  }
  // One of them is struck, and is no more. Where it stood.
  struck(id: string): Place | undefined {
    const one = this.all.find(o => o.id === id);
    this.all = this.all.filter(o => o !== one);
    return one?.at;
  }
  // One more, in the widest gap of those that stand there; or all of them anew, where none does.
  joins(tick: number): void {
    if (!this.many) { this.ready = tick; return; }
    if (this.many >= HallImages.is.most) { return; }
    const whole = 2 * Math.PI, turns = this.all.map(o => (o.turn % whole + whole) % whole).sort((a, b) => a - b);
    const gaps = turns.map((t, n) => ({ t, wide: (turns[n + 1] ?? turns[0]! + whole) - t }));
    const { t, wide } = gaps.reduce((a, b) => b.wide > a.wide ? b : a);
    this.all.push(this.one(t + wide / 2));
  }
  ends(): void { this.all = []; }
}
