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
  private static readonly most = { wide: 3.3, line: 9, cone: 6, lasts: 1.9 } as const;
  // How long after one that is cast at several the next goes.
  private static readonly after = 0.16;
  readonly people: readonly Stands[] = [{ at: SpellScene.mage, who: 'mage' },
    ...SpellScene.friends.map(at => ({ at, who: 'friend' as const })), 
    ...SpellScene.foes.map(at => ({ at, who: 'foe' as const }))];
  private readonly casts: readonly Cast[];
  readonly long: number;
  constructor(key: string, parts: Parts) {
    const { mage, most, after } = SpellScene, { shape, measure } = parts;
    const wide = Math.min(measure.wide, shape === 'line' ? most.line : shape === 'cone' ? most.cone : most.wide);
    const shown = { ...parts, measure: { ...measure, wide, lasts: Math.min(measure.lasts, most.lasts) } };
    // A wall goes up across the way to it, and is thrown on the slant so that the face of it is seen.
    const from: Point = shape === 'wall' ? [5.6, 8.6] : mage;
    if (shape === 'wall') { this.people = this.people.map(p => p.who === 'mage' ? { ...p, at: from } : p); }
    this.casts = SpellScene.aims(parts).map((to, i) =>
      ({ key: `${key}/${i}`, parts: shown, from, up: 0.85, to, since: -i * after }));
    this.long = this.casts.map(c => Object.values(SpellCast.times(c)).reduce((a, b) => a + b, 0) - c.since)
      .reduce((a, b) => Math.max(a, b), 0);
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
