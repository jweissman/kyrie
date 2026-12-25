import { AimBesides } from './aim-besides';
import type { Continuance } from './aim-continuity';
import { CompanyLodging, type Earned } from './company-lodging';
import type { Promoted } from './glance-types';
import { Promotion, type Candidate } from './promotion';
import type { Screen } from './screen-types';

// A level earned and not yet taken: it is taken at the next night under a roof (Advancement.train), and nothing led to
// one (OR-11141). Kite's warrior had the second level's experience by her thirty-third move, went by the inn twice, and
// stood before what was beyond her at Joygate, told "more seasoning, first", till the page led nowhere.
// - Where a bed is to be had here and the aim's step is to set out (a journey, a way out of the settlement, a way into
//   a site), the bed leads first, gold, and says why, as for the weary (AimWaits.rested) and the hurt (AimHurt.rested).
//   A step of the aim's about the town stands.
// - Where what the aim goes to is beyond the company as it stands, that night is what it is told it wants (first), and
//   the way to it is the gold from there on (led): told so in the barrow under kite, a thief was led down the
//   stair, back, round the chamber and into the dead of the mound, where one of the four fell (OR-11106).
export class AimGrown {
  static readonly more = 'more hands, or more seasoning, first.';
  private static is({ who, you, level }: Earned): string {
    return `${you ? 'you are' : `${who} is`} ready for level ${level}`;
  }
  // What a company wants before what is beyond it as it stands: the end of what is said of that, wherever it is said.
  // earned: who has a level to take (CompanyLodging.earned), here and below.
  static first(earned: Earned | undefined): string {
    return earned ? `a night under a roof first, for ${this.is(earned)}.` : this.more;
  }
  // setting: where the aim's step goes (CompanyLodging.setting), which nothing here may go on toward (come in to the
  // inn, the way back out is not led again). A bed here is slept in before any way on goes out of it, unless the step
  // is known to lie about the town: led to for the night, the host had been left for the door the company came in by.
  static rested(earned: Earned | undefined, screen: Pick<Screen, 'exits'>, setting: () => { to?: string; out: boolean },
    at: { acts: Promoted[]; cands: Candidate[] }): { acts: Promoted[]; continuance: Continuance } | undefined {
    if (!earned) { return undefined; }
    const gold = at.acts.find(a => a.continues), step = gold && at.cands.find(c => c.choice === gold.choice);
    if (gold && !(step?.exit ?? step?.kind === 'travel')) { return undefined; }
    const bed = at.cands.find(c => !c.barred && !c.held && c.choice !== step?.choice && c.whys.includes('night'));
    if (!bed) { return undefined; }
    const here = !bed.exit && bed.kind !== 'travel', set = setting();
    const door = !!step && (!set.to || set.to === screen.exits.find(e => e.id === step.exit)?.destination.id);
    if (!((here && door) || set.out)) { return undefined; }
    const ready = this.is(earned);
    return this.led(at.acts, bed, `${ready.charAt(0).toUpperCase()}${ready.slice(1)}: a night under a roof before you set out.`);
  }
  // Told what is beyond the company as it stands, and to sleep first (AimContinuity.grown): a bed to be had here or a
  // step from here, and it or the way toward one in gold, what was said still said, and what leads besides after it.
  static bed(cands: Candidate[]): Candidate | undefined {
    return cands.find(c => !c.barred && c.whys.includes('night'));
  }
  static led(acts: Promoted[], bed: Candidate, said: string): { acts: Promoted[]; continuance: Continuance } {
    const led = CompanyLodging.letting(bed), others = AimBesides.of(acts).filter(a => a.choice !== led.choice);
    return { acts: Promotion.continued([Promotion.gild(led), ...others].slice(0, Promotion.all)),
      continuance: { kind: 'gilded', witness: led.choice, need: true, said } };
  }
}
