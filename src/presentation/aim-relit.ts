import { Lights } from '../process';
import { FictionalTime } from '../time';
import { AimAnswer, type Aimed } from './aim-answer';
import { AimBack } from './aim-back';
import type { AimCase } from './aim-case';
import { Kindling } from './kindling';
import { PlayerFrame } from './player-frame';
import { Presence } from './presence';
import type { Candidate } from './promotion';
import type { Promoted } from './glance-types';
import type { Screen } from './screen-types';

type Campaign = AimCase['campaign'];
// The light the company goes by is in its last minutes, another is to hand, and the gold goes on into the dark or to
// what takes longer than the light has: the next is lit first, the aim's step before its own, and said. On s4 the gold
// went on to the ore bin by a candle in its last ten minutes, a torch and a candle in the pack; it went out as the
// company came in, and what waits there fell on the three in the dark, and all of them died (OR-12836).
// Never one whose lighting would begin a fight the page asks of: lit on the way back (AimBack), or not led to.
export class AimRelit {
  static led<T extends Aimed>(campaign: Campaign, screen: Screen, at: T, cands: readonly Candidate[]): T {
    const flame = screen.expedition.flame, gold = at.acts.find(a => a.continues);
    if (!gold || !flame || !Kindling.failing(screen)) { return at; }
    const light = cands.find(c => c.kind === 'light' && !c.held && this.longer(screen, c, flame.left!));
    if (!light || light.choice === gold.choice || !this.outlasts(campaign, screen, gold)) { return at; }
    const last = `The ${flame.kind === 'conjured' ? 'conjured light' : flame.kind} is in its last minutes`;
    const back = light.marks.length ? AimBack.from(campaign, screen, cands) : undefined;
    if (!back && AimAnswer.risky(light)) { return at; }
    return { ...at, ...AimAnswer.needed(back
      ? AimAnswer.interim(at.acts, back.way, `${last}, with ${back.by} at hand: go back, and light the next there.`)
      : AimAnswer.interim(at.acts, light, `${last}: light the next before you go on.`)) };
  }
  // Whether a light would burn longer than the one that burns has left, once it is lit: a spell of light, whose whole
  // watches are the least it lasts (OR-13495), twice as long, or a page is spent on a minute or two. s0's thief was led
  // to have the cleric cast a low caster's Light again over each of the four, twice each, and again a room further on
  // (OR-13333).
  private static longer(screen: Screen, { does, binds }: Candidate, left: number): boolean {
    const caster = does === 'field_spell' ? screen.party.find(m => (m.ref ?? m.id) === binds?.caster) : undefined;
    return !caster || Lights.burns(binds!.technique!, caster.level) * FictionalTime.minutesPerTick > 2 * left;
  }
  // Whether the light would be out before what the gold asks is done: a way that comes out somewhere dark, or an act
  // here longer than it has left.
  private static outlasts(campaign: Campaign, screen: Screen, gold: Promoted): boolean {
    const way = screen.exits.find(e => `exit:${e.id}` === gold.choice || e.destination.id === this.to(gold));
    const to = way?.destination.id ?? this.to(gold);
    if (to) { return Presence.unlit(campaign, to); }
    const time = PlayerFrame.of(campaign).row(gold.command ?? '')?.choice.time ?? 0;
    return time * FictionalTime.minutesPerTick >= screen.expedition.flame!.left!;
  }
  private static to(gold: Promoted): string | undefined { return /^(?:exit|travel):(.+)$/.exec(gold.choice)?.[1]; }
}
