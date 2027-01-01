import type { Point } from 'kyr-cartographer';
import { HallSlingers } from '../../../src/survival/hall-slingers';
import type { Body, Stood } from '../arena-painter';
import { BeastMade } from '../beasts/beast-made';
import { BeastPlayed } from '../beasts/beast-played';
import { Beasts } from '../beasts/beasts';
import { HallFalls } from './hall-falls';
import { HallMarks } from './hall-marks';
import { HallRats, type Rat } from './hall-rats';

// The foes of a hall in the round, but the rats (OR-14320, OR-14330): which of the beasts each is, and how far it is
// through whatever the rules have it do, so that its club is up for as long as the red of it closes on the floor, and
// is down as that is whole.
export class HallBeasts {
  static readonly of = { slinger: 'slinger', ogre: 'ogre', goblin: 'goblin', wolf: 'wolf', zombie: 'dead',
    gnoll: 'gnoll' } as const;
  static readonly names: readonly string[] = Object.values(HallBeasts.of);
  // Those that walk, with how much of a full pace.
  private static readonly walks = 0.5;
  // In which parts of the time that a blow is up it is drawn back, and comes down.
  private static readonly up = { back: 0.4, down: 0.7 } as const;
  static body(rat: Rat, still: boolean): Body | undefined {
    const { kind } = rat;
    if (kind === 'rat') { return undefined; }
    const slow = kind === 'ogre' || kind === 'zombie', swing = HallBeasts.swing(rat), hurt = HallMarks.hurt(rat);
    return { of: HallBeasts.of[kind], facing: HallFalls.facing(rat, still), gone: rat.gone,
      pace: HallRats.runs(rat) ? slow ? HallBeasts.walks : 1 : 0, lies: HallRats.down(rat), swing,
      ...rat.whirls !== undefined && { whirls: rat.whirls / 1000 }, ...!still && !swing && { hurt } };
  }
  // How far through its blow one is: drawn back, held there, and home as the blow falls.
  static swing({ raised, smote, bites }: Rat): number {
    const { blow: { back, home } } = BeastPlayed, { up } = HallBeasts;
    const since = raised ? raised.since / raised.up : bites === undefined ? undefined : bites / HallRats.bites;
    if (since !== undefined) {
      return since < up.back ? back * Math.max(0.01, since / up.back)
        : back + (home - back) * Math.min(1, Math.max(0, (since - up.down) / (1 - up.down)));
    }
    return smote ? home + (1 - home) * Math.min(1, smote.since / HallRats.smites) : 0;
  }
  static room(kind: keyof typeof HallBeasts.of): Pick<Stood, 'tall' | 'wide'> {
    return BeastMade.room(Beasts.all[HallBeasts.of[kind]]);
  }
  // The sparks that one has gathered, as lights about its breast: whoever wants them must have it down.
  static gathered({ has = 0 }: Rat, [x, y]: Point): { at: Point; up: number }[] {
    return Array.from({ length: Math.min(has, 10) }, (_, i) => {
      const turn = i * 2.39996, out = 0.11 * Math.sqrt(i + 0.5);
      return { at: [x + Math.cos(turn) * out, y + 0.3] as const, up: 1.25 + Math.sin(turn) * out * 1.2 };
    });
  }
  // For how long a sling goes round, in milliseconds.
  static readonly whirls = HallSlingers.whirls * 1000;
}
