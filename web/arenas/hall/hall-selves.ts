import type { Point } from 'kyr-cartographer';
import type { Likeness, Receipt, Standing } from '../../../src/survival/hall-types';
import { FireParts, type Shown } from '../../effects/spells/fire-parts';
import { Shiver, type Shivers } from '../../effects/spells/shiver';
import { ArenaGait } from '../arena-gait';

// One who looks like whoever plays, as they are seen now: where, which way they face, how many double steps they have
// gone and at how much of their pace, and how long since they came, in milliseconds.
export interface Alike { id: string; as: Likeness['as']; at: Point; facing: number; gone: number; pace: number;
  since: number }

// All who look like whoever plays (DR-727): the likenesses that run from them, the double that casts, and the mirror
// images about them, which do as they do. The rules say where each is; the page carries them from one word of theirs to
// the next.
export class HallSelves {
  static readonly shared = 320;
  all: Alike[] = [];
  // To where a blow has gone on from whoever plays, and how long since.
  shares: { to: Point; since: number }[] = [];
  // Where one of them was struck of late.
  private shivers: Shivers[] = [];
  private many = 0;
  clear(): void { [this.all, this.shares, this.shivers] = [[], [], []]; }
  told(r: Receipt): void {
    if (r.kind === 'shared') { this.shares.push({ to: r.at, since: 0 }); }
    if (r.kind !== 'shivers') { return; }
    // Where it is seen, which is a little behind where the rules have it.
    const at = this.all.find(a => a.id === r.who)?.at ?? r.at;
    this.shivers.push({ key: `shiver/${++this.many}`, at, since: 0, last: !r.left });
  }
  // how: whoever plays, as they are seen to go.
  on(ms: number, how: Pick<Alike, 'facing' | 'gone' | 'pace'>, { likenesses = [] }: Partial<Standing> = {}): void {
    const had = new Map(this.all.map(a => [a.id, a]));
    for (const one of this.shares) { one.since += ms; }
    this.shares = this.shares.filter(s => s.since < HallSelves.shared);
    for (const one of this.shivers) { one.since += ms / 1000; }
    this.shivers = this.shivers.filter(s => s.since < Shiver.lasts);
    this.all = likenesses.map(({ id, as, at }) => {
      const was = had.get(id) ?? { id, as, at, facing: Math.PI / 2, gone: 0, pace: 0, since: 0 };
      const near = 1 - Math.exp(-ms / 60), dx = (at[0] - was.at[0]) * near, dy = (at[1] - was.at[1]) * near;
      const went = Math.hypot(dx, dy), pace = went > 0.003 ? 1 : 0, since = was.since + ms;
      const to: Point = [was.at[0] + dx, was.at[1] + dy];
      return as === 'image' ? { id, as, at: to, since, facing: how.facing, gone: how.gone, pace: how.pace }
        : { ...was, at: to, facing: pace ? Math.atan2(dy, dx) : was.facing, pace,
          gone: was.gone + went / ArenaGait.of(pace).whole, since };
    });
  }
  // How those that were struck break, for a painter of effects; and where, for one without.
  shown(still: boolean): Shown {
    return still ? FireParts.nothing : this.shivers.map(s => Shiver.at(s)).reduce(FireParts.both, FireParts.nothing);
  }
  rings(): { at: Point; wide: number; part: number; thick: number }[] {
    return this.shivers.filter(s => s.since < 0.3)
      .map(({ at, since }) => ({ at, wide: 0.3 + since * 2, part: 1, thick: 2 }));
  }
}
