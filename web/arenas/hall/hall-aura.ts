import type { Point } from 'kyr-cartographer';
import type { Happening } from '../../../src/survival/hall-types';
import { Aura, type Answer } from '../../effects/spells/aura';
import { FireParts, type Shown } from '../../effects/spells/fire-parts';
import type { HallRats } from './hall-rats';
import { HallTaken } from './hall-taken';

// The spell that is always about whoever plays (HallThorns), as it waits and as it goes off at whoever struck them.
export class HallAura {
  private all: (Answer & { on: string })[] = [];
  private many = 0;
  private t = 0;
  private went = Infinity;
  clear(): void { [this.all, this.t, this.went] = [[], 0, Infinity]; }
  told(r: Happening): void {
    if (r.kind !== 'answers') { return; }
    this.went = 0;
    this.all.push({ key: `answer/${++this.many}`, on: r.on, from: { at: [r.from[0], r.from[1]], up: 0.75 },
      to: { at: [r.at[0], r.at[1]], up: HallTaken.meets(r.on).up }, since: 0 });
  }
  on(ms: number): void {
    [this.t, this.went] = [this.t + ms / 1000, this.went + ms / 1000];
    for (const one of this.all) { one.since += ms / 1000; }
    this.all = this.all.filter(a => a.since < Aura.lasts);
  }
  // at: where whoever plays is; about: whether there is such a spell about them.
  shown(at: Point, about: boolean, rats: HallRats, still: boolean): Shown {
    const { t, went } = this, answers = this.all.map(one => {
      const now = rats.stands(one.on), to = now ? { ...one.to, at: now } : one.to;
      return Aura.answers({ ...one, to, since: still ? 0.13 : one.since });
    });
    return FireParts.all([FireParts.nothing, ...answers, ...about ? [Aura.waits({ at, t, went }, still)] : []]);
  }
}
