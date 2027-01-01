import type { Parts } from '../../../src/looks/parts';
import type { Point } from '../../effects/effect-types';
import { type Cast, type Seen, SpellCast } from '../../effects/grammar/spell-cast';
import type { Stands } from './spell-stage';

// How a spell is played on the stage: from the mage, to whoever it is for. A spell is shown at no more than the stage
// has room for, and for no longer than is needed to know it.
export class SpellScene {
  private static readonly mage: Point = [3.2, 5.9];
  private static readonly foes: readonly Point[] = [[10.6, 5.3], [11.9, 6.8], [12.1, 4.1]];
  private static readonly friends: readonly Point[] = [[5.1, 7.3], [4.9, 4.4]];
  private static readonly most = { wide: 3.3, line: 9, cone: 5.4, lasts: 1.9 } as const;
  // How long after one that is cast at several the next goes.
  private static readonly after = 0.16;
  private static readonly others: readonly Stands[] = [
    ...SpellScene.friends.map(at => ({ at, who: 'friend' as const })),
    ...SpellScene.foes.map(at => ({ at, who: 'foe' as const }))];
  readonly people: readonly Stands[];
  private readonly casts: readonly Cast[];
  readonly long: number;
  constructor(key: string, parts: Parts) {
    const { most, after } = SpellScene, { shape, measure } = parts;
    const wide = Math.min(measure.wide, shape === 'line' ? most.line : shape === 'cone' ? most.cone : most.wide);
    const shown = { ...parts, measure: { ...measure, wide, lasts: Math.min(measure.lasts, most.lasts) } };
    const from = SpellScene.stands(shape), finds = SpellScene.found(shown, from);
    this.people = [{ at: from, who: 'mage' }, ...SpellScene.others];
    this.casts = SpellScene.aims(parts).map((to, i) =>
      ({ key: `${key}/${i}`, parts: shown, from, up: 0.85, to, since: -i * after, ...finds && { finds } }));
    this.long = this.casts.map(c => Object.values(SpellCast.times(c)).reduce((a, b) => a + b, 0) - c.since)
      .reduce((a, b) => Math.max(a, b), 0);
  }
  // Where the mage stands: near enough for a cone to come to somebody; and for a wall, which goes up across the way to
  // it, so that it is on the slant and the face of it is seen.
  private static stands(shape: Parts['shape']): Point {
    return shape === 'wall' ? [5.6, 8.6] : shape === 'cone' ? [7.3, 5.7] : SpellScene.mage;
  }
  // Everybody that it falls on, where it is over so much of the floor; and nobody where it stands by itself.
  private static found(parts: Parts, from: Point): readonly Point[] | undefined {
    const { shape, means, measure: { wide } } = parts;
    if (shape === 'wall' || shape === 'calling') { return []; }
    if (!['burst', 'spread', 'cone', 'line', 'aura'].includes(shape)) { return undefined; }
    const { foes, friends } = SpellScene, kind = means === 'help' ? friends : foes, about = shape === 'aura';
    const [x, y] = ['cone', 'line'].includes(shape) || about ? from : SpellScene.aims(parts)[0]!;
    return [...about && means === 'help' ? [from] : [], ...kind.filter(([a, b]) => Math.hypot(a - x, b - y) < wide
      && (shape !== 'line' || Math.abs(b - y) < 0.8))];
  }
  private static aims({ shape, means, measure: { far, each } }: Parts): readonly Point[] {
    const { mage, foes, friends } = SpellScene, kind = means === 'help' ? friends : foes, one = kind[0]!;
    if (shape === 'aura' || !far && shape === 'touch') { return [mage]; }
    if (shape === 'calling' || shape === 'spread' && means === 'help') { return [[7.4, 6.2]]; }
    if (shape === 'wall') { return [[8.2, 4.9]]; }
    if (shape === 'burst') { return [means === 'help' ? [5, 5.9] : [11.5, 5.4]]; }
    return ['bolt', 'ray', 'touch'].includes(shape) ? kind.slice(0, each) : [one];
  }
  at(since: number): Seen {
    const all = this.casts.map(c => SpellCast.of({ ...c, since: since + c.since }));
    return { drawn: all.flatMap(s => s.drawn), lights: all.flatMap(s => s.lights) };
  }
}
