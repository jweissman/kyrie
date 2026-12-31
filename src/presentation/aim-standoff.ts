import type { Screen } from './screen-types';
import type { Candidate } from './promotion';
import { Engaged } from './engaged';
import { Counted } from '../counted';
import type { Promoted } from './glance-types';

// The aim's step while a threat warns the company off where it stands (OR-6020; the lead's ruling, 2 December: the
// gold never lies). Engaged, the page offers only what answers the threat (Engaged.screen, Engaged.rows): no step
// across the country, no journey, no map. On s0 a boar stood off the company in the woods of Bearhurst on the road to
// Skelder Moor, and the aim's step stayed the way on past it, which was not among the rows, so nothing was gold and
// the continuance named a way the page did not offer. Now, where the aim's step is not one of the answers, the gold
// goes to an answer that meets the threat safely (done to it, or a way round within the hex); where the only answer
// is a fight the company could lose, which the gold never leads into (PB-16b, GoldPath's grave), what bars the way is
// said.
// What leads: the answer made the aim's step, gold, and what is said; or, with none, only what bars the way (a need).
// out: led plain, where it is all there is to do.
export type Standoff = { step?: Candidate; out?: Candidate; said: string };
export class AimStandoff {
  // acting: the offered acts that act on the aim's step (AimActing.of); grave: the marks never led in gold;
  // past: the act that makes the way on past the threat safe, where there is one (SnareRound); held: whether the way to
  // the aim's step is one the threat stands across; beyond: whether whoever warns it off is beyond the company; out:
  // the walk out of the site it stands in, whole.
  static of(screen: Screen,
    at: { acts: Promoted[]; cands: Candidate[]; acting: Candidate[]; grave: readonly string[];
      past?: () => Candidate | undefined; held?: boolean; beyond?: () => boolean;
      out?: () => Candidate | undefined }): Standoff | undefined {
    const threat = Engaged.threat(screen);
    if (!threat || !screen.warned) { return undefined; }
    const gold = at.acts.find(a => a.continues), own = gold && at.cands.find(c => c.choice === gold.choice);
    const subjects = new Set(Engaged.subjects(screen));
    // An act of the aim's own there that the threat will not wait for is no answer to it, where the fight it means is
    // one the company could lose: a cat's bell in a boar's wallow, searched for with the boar standing over them, had
    // led two thieves on by the page's first row till it fell on them, and the way back was never led (OR-14120).
    const answered = own ? this.answers(own) && !this.journey(own)
      : at.acting.some(c => this.answers(c) && (this.at(c, subjects) || !this.lost(c, at.grave)));
    if (answered && !this.astray(at)) { return undefined; }
    const by = screen.warned.by, who = `${by.charAt(0).toUpperCase()}${by.slice(1)}`, many = Counted.several(by);
    // (Words at a toss that fail into a fight meet nothing safely: OR-13194.)
    const safe = at.cands.find(c => this.answers(c) && !c.toss && c.kind !== 'wait' && (this.round(c) || this.at(c, subjects))
      && !this.lost(c, at.grave)) ?? at.past?.();
    // Met safely, it does not stand in the aim's way, and is not said to (impatient-presser-v3-3, P143: "The sacred
    // beetles stands in your aim's way", said of them and of the hound while the way on went by them, gold).
    if (safe) { return { step: safe, said: `${who} ${many ? 'warn' : 'warns'} you off.` }; }
    // Beyond the company, it is left while it lets the company go: nothing here is worth its wait running out, and past
    // that way the aim waits for more hands (Guarded.beyond), and does not turn round to it again. Porthalen's warrior,
    // alone before the keeper of the vault, was led to its rings and its moonstone, and it fell on her at the second.
    const back = at.cands.find(c => c.kind === 'way' && c.whys.includes('retreat') && this.answers(c)
      && !this.lost(c, at.grave));
    // Out of doors the way back is a journey, and none is gold while somebody warns the company off: a monk stopped on
    // her road by two footpads had it gold on to the bridge she came by (OR-13422). It leads plain, the same said.
    if (back && at.beyond?.()) {
      const said = `${who} ${many ? 'warn' : 'warns'} you off, and ${many ? 'are' : 'is'} beyond you as you are: `
        + 'go back while you can.';
      return this.journey(back) ? { said } : { step: back, said };
    }
    // Nor is one said to let nobody by where a way out of the place is open past it, which it does not hold
    // (impatient-presser-v3-4, P94: the swift beetles "will not let you by", and the next press walked past them).
    // One that stands across the aim's own way is said to, whatever way is open back out (OR-12515).
    // With nothing led that is done to the threat, or goes from it, the walk out leads, plain as any journey here:
    // between cave hounds that would have her gone and a room of spiders she might fall to, a cleric bound for her bed
    // was told that the hounds would let nobody by, and led nowhere, the way out to the church on the page (OR-14093).
    const led = new Set(at.acts.map(a => a.choice));
    const met = at.cands.some(c => led.has(c.choice) && (c.kind === 'way' || this.at(c, subjects)));
    const out = met ? undefined : at.out?.(), leads = out ? { out } : {};
    return !at.held && (out || at.cands.some(c => c.kind === 'way' && !!c.exit && this.answers(c)))
      ? { ...leads, said: `${who} ${many ? 'warn' : 'warns'} you off here, but ${many ? 'do' : 'does'} not bar the way out.` }
      : { ...leads, said: `${who} ${many ? 'stand' : 'stands'} in your aim's way, and will not let you by.` };
  }
  // Whether what the page leads with, whatever it is done to, could mean a fight with one beyond the company. The same
  // search, once it calmed the boar where it came off, was done to the boar and "likely", and led again: failing it was
  // the same fight (OR-14122).
  private static astray(at: { acts: Promoted[]; cands: Candidate[]; grave: readonly string[];
    beyond?: () => boolean }): boolean {
    const first = at.cands.find(c => c.choice === at.acts[0]?.choice);
    return !!first && this.lost(first, at.grave) && !!at.beyond?.();
  }
  // At a risk never led in gold.
  private static lost(c: Candidate, grave: readonly string[]): boolean {
    return c.marks.some(m => grave.includes(m.kind));
  }
  // Offered while engaged: neither a step across the country nor a journey (Engaged.rows).
  private static answers(c: Candidate): boolean {
    return !c.barred && !c.held && !['step', 'travel'].includes(c.kind);
  }
  // A way within the hex round toward the aim, which the threat allows. Never the way back from one that is not beyond
  // the company, plain where it is led: in gold it would turn round at the threat and come back to it, turn after turn.
  private static round(c: Candidate): boolean {
    return c.kind === 'way' && c.whys.includes('toward') && !c.whys.includes('retreat') && !this.journey(c);
  }
  // A way into the next hex, set out on from the map (Affordances.way).
  private static journey(c: Candidate): boolean { return !!c.command?.startsWith('travel:'); }
  // Done to the threat itself.
  private static at(c: Candidate, subjects: ReadonlySet<string>): boolean {
    return [c.subject, c.for, c.choice.split('/')[0], c.choice.split('#')[0]].some(x => !!x && subjects.has(x));
  }
}
