import type { Point } from 'kyr-cartographer';
import { HallShooters } from '../../../src/survival/hall-shooters';
import type { Body, Stood } from '../arena-painter';
import { BeastMade } from '../beasts/beast-made';
import { BeastPlayed } from '../beasts/beast-played';
import { Beasts } from '../beasts/beasts';
import { HallBoar } from './hall-boar';
import { HallCaptain } from './hall-captain';
import { HallFalls } from './hall-falls';
import { HallMarks } from './hall-marks';
import { HallRats, type Rat } from './hall-rats';

// The foes of a hall in the round, but the rats (OR-14320, OR-14330): which of the beasts each is, and how far it is
// through whatever the rules have it do, so that its club is up for as long as the red of it closes on the floor, and
// is down as that is whole.
export class HallBeasts {
  static readonly of = { slinger: 'slinger', trapper: 'trapper', archer: 'archer', ogre: 'ogre', goblin: 'goblin',
    wolf: 'wolf', zombie: 'dead', gnoll: 'gnoll',
    adept: 'adept', boar: 'great_boar' } as const;
  static readonly names: readonly string[] = Object.values(HallBeasts.of);
  // Those that walk, with how much of a full pace.
  private static readonly walks = 0.5;
  // In which parts of the time that a blow is up it is drawn back, and comes down.
  private static readonly up = { back: 0.4, down: 0.7 } as const;
  static body(rat: Rat, still: boolean): Body | undefined {
    const { kind } = rat;
    if (kind === 'rat') { return undefined; }
    if (kind === 'captain') {
      const pace = !HallRats.runs(rat) ? 0 : rat.captain?.guards === undefined ? 1 : HallBeasts.walks;
      return HallCaptain.body(rat, { facing: HallFalls.facing(rat, still), gone: rat.gone, pace,
        lies: HallRats.down(rat), hurt: still || rat.flies ? 0 : HallMarks.hurt(rat) });
    }
    const slow = kind === 'ogre' || kind === 'zombie', swing = HallBeasts.swing(rat), hurt = HallMarks.hurt(rat);
    const draws = kind === 'adept' ? undefined : HallBeasts.draws(rat);
    const body = { of: HallBeasts.of[kind], facing: HallFalls.facing(rat, still), gone: rat.gone,
      pace: HallRats.runs(rat) ? slow ? HallBeasts.walks : 1 : 0, lies: HallRats.down(rat),
        swing: rat.flies ? 0 : swing,
      ...rat.whirls !== undefined && { whirls: rat.whirls / 1000 }, ...draws !== undefined && { draws },
      ...!still && !swing && !rat.flies && { hurt } };
    return kind === 'boar' ? HallBoar.body(rat, body) : body;
  }
  // How far through its blow one is: drawn back, held there, and home as the blow falls.
  static swing(rat: Rat): number {
    const { raised, smote, bites } = rat, { blow: { back, home } } = BeastPlayed, { up } = HallBeasts;
    // An adept has its staff up while a spell gathers at the head of it, and brings it down to let that go.
    const casts = rat.kind === 'adept' ? HallBeasts.draws(rat) : undefined;
    if (casts !== undefined) { 
      return casts < 1 ? back * Math.max(0.01, Math.min(1, casts * 3)) : back + (1 - back) * (casts - 1);
    }
    const since = raised ? raised.since / raised.up : bites === undefined ? undefined : bites / HallRats.bites;
    if (since !== undefined) {
      return since < up.back ? back * Math.max(0.01, since / up.back)
        : back + (home - back) * Math.min(1, Math.max(0, (since - up.down) / (1 - up.down)));
    }
    return smote ? home + (1 - home) * Math.min(1, smote.since / HallRats.smites) : 0;
  }
  // The same the other way about: for how long one has been at it that is so far through it.
  static drawing(kind: Rat['kind'], part: number): Pick<Rat, 'draws' | 'looses'> {
    return part > 1 ? { looses: (part - 1) * HallRats.looses }
      : { draws: part * 1000 * (HallShooters.shoots(kind)?.ready ?? 1) };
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
  // A rat: how it goes, or lies; the crouch before its bite, and that; and which way it was struck from. who: whether
  // it is a dire one.
  static rat(rat: Rat, still: boolean): Body {
    const { crouches, snaps, struck, gone, large = 1 } = rat;
    return { of: 'rat', who: large > 1 ? 1 : 0, facing: HallFalls.facing(rat, still), gone,
      pace: HallRats.runs(rat) ? 1 : 0, lies: HallRats.down(rat),
      ...!still && !rat.flies && { hurt: HallMarks.hurt(rat) },
      ...crouches && { gathers: 1 - crouches / HallRats.crouches },
      ...snaps !== undefined && { bites: snaps / HallRats.snaps },
      ...struck && { from: Math.atan2(-struck.way[1], -struck.way[0]) } };
  }
  // How far a bow is drawn, to 1, and from there to 2 how far it is let down.
  static draws({ kind, draws, looses }: Rat): number | undefined {
    return draws === undefined ? looses === undefined ? undefined : 1 + looses / HallRats.looses
      : Math.min(0.999, draws / 1000 / (HallShooters.shoots(kind)?.ready ?? 1));
  }
}
