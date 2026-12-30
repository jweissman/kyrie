import type { Asking } from '../process';
import { AimBesides } from './aim-besides';
import type { Continuance } from './aim-answer';
import type { Promoted } from './glance-types';
import { Promotion, type Candidate } from './promotion';

// What one who goes with the company has asked, against the step the page leads with (OR-11494). A step that would run
// past the hour it is wanted by does not lead before it is answered: a life led by the page, asked to have a bite cut
// out within eight hours, was led on for two of them and then to a rest of six, and whoever had asked died of it while
// the company slept. Till then the answers are no row of the page's own away from where they were asked (Leaves).
// One whose own words ask a fight again, that could be lost, is led first and plain: the gold never carries one, nor
// goes to the refusal in its stead (Thea asked along to an aim's hands, and what followed her up the road to be faced).
// Nor does one lead that would keep the company where something may well find it, or till its light gives out, before a
// step that would not: told that a night under a roof came first, s4's warrior had been led, in gold, to two hours in
// the stores of the deep workings while Diggory went back to a wall, and what goes about there killed both (OR-13413).
// The step leads as it did, the answers next, and the asking is said with it.
// lasts: how long an act takes by its command, in minutes, as its row was worked out. A talk led for the bed within
// it takes the night, though its own row says no time: sent to a shrine's pallet, three led lives of three had buried
// whoever they took on (OR-12170). One that ends on the very hour is too late: what is asked is over at it (bonds.kyr's
// favourDue).
export class AimAsked {
  static before<T extends { acts: Promoted[]; continuance?: Continuance }>(
    asks: ReadonlyMap<string, Asking> | undefined, cands: readonly Candidate[], led: T,
    lasts?: (command: string) => number): T {
    const first = led.acts.find(a => a.continues) ?? led.acts[0];
    if (!asks?.size || !first) { return led; }
    const row = cands.find(c => c.choice === first.choice)?.minutes ?? 0;
    const minutes = Math.max(row, lasts?.(first.for ?? first.command ?? '') ?? 0);
    const late = cands.filter(c => !c.barred && (asks.get(c.command ?? '')?.left ?? Infinity) <= minutes);
    if (!late.length) { return led; }
    if (this.stays(late[0]!) && !this.stays(cands.find(c => c.choice === first.choice))) {
      return this.beside(led, first, late, asks);
    }
    const rest = AimBesides.of(led.acts).filter(a => !late.some(c => c.choice === a.choice));
    const [answer, ...others] = late, plain = others.map(c => AimBesides.plain(Promotion.gild(c)));
    const grave = answer!.marks.some(m => !!m.ask), top = Promotion.gild(answer!);
    const acts = [grave ? AimBesides.plain(top) : top, ...plain, ...rest].slice(0, Promotion.all);
    return { ...led, acts: grave ? acts : Promotion.continued(acts),
      continuance: { kind: grave ? 'led' : 'gilded', witness: answer!.choice, need: true,
        said: this.said(answer!, asks) } };
  }
  private static said(answer: Candidate, asks: ReadonlyMap<string, Asking>): string {
    const by = asks.get(answer.command ?? '')?.by;
    return `${by ? `What ${by} asks` : 'What is asked'} of you will not wait that long.`;
  }
  private static stays(c: Candidate | undefined): boolean {
    return !!c?.marks.some(m => m.kind === 'roused' || m.kind === 'gutters');
  }
  private static beside<T extends { acts: Promoted[]; continuance?: Continuance }>(led: T, first: Promoted,
    late: readonly Candidate[], asks: ReadonlyMap<string, Asking>): T {
    const answers = late.map(c => AimBesides.plain(Promotion.gild(c))), said = this.said(late[0]!, asks);
    const rest = led.acts.filter(a => a !== first && !late.some(c => c.choice === a.choice)), was = led.continuance;
    return { ...led, acts: [first, ...answers, ...rest].slice(0, Promotion.all),
      continuance: { ...was ?? { kind: 'led', witness: first.choice }, need: true,
        ...was?.said ? { was: was.said, said: `${was.said} ${said}` } : { said } } };
  }
  // Whose each asking is, by name, for the page to say: "What is asked of you" had named nobody, two hours after they
  // asked (OR-12507).
  static named(asks: ReadonlyMap<string, Asking> | undefined, name: (who: string) => string)
    : ReadonlyMap<string, Asking> | undefined {
    return asks && new Map([...asks].map(([command, a]) => [command, a.by ? { ...a, by: name(a.by) } : a]));
  }
}
