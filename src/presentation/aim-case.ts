import type { CampaignView } from '../campaign-view';
import { AimActing } from './aim-acting';
import { AimAnswer, type Aimed, type Led } from './aim-answer';
import { AimAside } from './aim-aside';
import { AimInstead } from './aim-instead';
import type { AimLead } from './aim-lead';
import type { AimStand } from './aim-stand';
import { AimStops } from './aim-stops';
import { CompanyLight } from './company-light';
import { DailyNeeds } from './daily-needs';
import type { Promoted } from './glance-types';
import { Guarded } from './guarded';
import { Homeward, type Way } from './homeward';
import { Promotion, type Candidate } from './promotion';
import type { Screen } from './screen-types';
import { SnareRound } from './snare-round';

type Exit = Screen['exits'][number];
// The aim followed at one glance, as the rules of its order read it (AimOrder): the page's rows, the lead, what stands
// in its way (AimStand), and what of the rows bears on either, each read once and when first asked. A rule reads and
// answers; nothing here decides.
export class AimCase {
  private readonly kept = new Map<string, unknown>();
  readonly lead: AimLead;
  // rest: what the rules say of the same case changed, for the one that adds to their answer (AimBarred.far).
  readonly rest: (at: Led) => Aimed;
  constructor(readonly campaign: CampaignView, readonly screen: Screen, readonly at: Led,
    { lead, rest }: Pick<AimCase, 'lead' | 'rest'>) { this.lead = lead; this.rest = rest; }
  get here(): string { return this.screen.place.id; }
  get acts(): Promoted[] { return this.at.acts; }
  get cands(): Candidate[] { return this.at.cands; }
  get open(): Candidate[] { return this.once('open', () => this.cands.filter(c => !c.held)); }
  get stand(): AimStand { return this.once('stand', () => AimAside.standing(this.campaign, this.screen, this.lead)); }
  get stops(): AimStops {
    return this.once('stops', () => new AimStops(this.screen, this.stand.ways, () => AimInstead.sooner(this)));
  }
  // The rows that could be led with. A wait is only in the dark, except where the aim's step is to stand here until
  // the day (AimPlaced).
  get able(): Candidate[] {
    const dawn = this.lead.source === 'placed' && this.lead.next[0] === this.here;
    return this.once('able', () => this.cands.filter(c => !c.barred && !c.held
      && (Promotion.eligible(c, this.at.s) || (dawn && c.kind === 'wait'))));
  }
  // Those whose way comes to no stop of the aim's (AimStops).
  get eligible(): Candidate[] { return this.once('eligible', () => this.able.filter(c => !this.stops.said(c))); }
  // Those that act on the lead's step: of every row not held, and of those that could be led with.
  get bearing(): Candidate[] { return this.once('bearing', () => this.acting(this.open)); }
  get stepping(): Candidate[] { return this.once('stepping', () => this.acting(this.eligible)); }
  // The places on the way to it from here, for the gold to go along (AimStride): as the lead has them, or to where the
  // one it names is said to be found. Told only that Finnan keeps a house on the green, s0's cleric was led to him from
  // the hall of the bones a room at a time, eight presses, the walk out to the church on every page (OR-13449).
  get along(): readonly string[] {
    return this.once('along', () => {
      const on = this.stand.ways.from(this.here);
      return on.length ? on : AimActing.along(this.campaign, this.screen, this.lead);
    });
  }
  acting(cands: Candidate[]): Candidate[] { return AimActing.of(this.campaign, this.screen, this.lead, cands); }
  // The row the glance's own reading made gold, the candidate it was, and the way out of here it goes by.
  get gold(): Promoted | undefined { return this.once('gold', () => this.acts.find(a => a.continues)); }
  get candidate(): Candidate | undefined {
    return this.once('candidate', () => this.gold && this.cands.find(c => c.choice === this.gold!.choice));
  }
  get back(): Exit | undefined {
    return this.once('back', () => this.candidate?.exit
      ? this.screen.exits.find(e => e.id === this.candidate!.exit) : undefined);
  }
  // Whether the gold goes somewhere, or there is none.
  get going(): boolean { return !this.gold || !!this.back || !!this.gold.command?.startsWith('travel:'); }
  get exits(): ReadonlyMap<string, Exit> {
    return this.once('exits', () => new Map(this.screen.exits.map(e => [e.id, e])));
  }
  to(c: Pick<Candidate, 'exit'>): string | undefined { return this.exits.get(c.exit ?? '')?.destination.id; }
  // The places a way from here goes to in the dark, with nothing to see by.
  get unlit(): Set<string> | undefined { return this.once('unlit', () => CompanyLight.of(this.campaign, this.screen).dark); }
  dark(c: Pick<Candidate, 'exit'>): boolean { return !!this.unlit?.has(this.to(c) ?? ''); }
  // The way toward a healer or a bed, or a bed alone.
  care(to: 'care' | 'bed' = 'care'): Way {
    return this.once(`care ${to}`, () => Homeward.way(this.campaign, this.screen, this.open, to));
  }
  get abed(): Candidate | undefined {
    const { bed, short } = this.care('bed');
    return bed && DailyNeeds.toward(bed, short);
  }
  // The act that makes the way on past a threat here safe, where there is one.
  round(cands: Candidate[] = this.open): Candidate | undefined {
    return SnareRound.past(this.screen, cands, AimAnswer.grave, Guarded.hostile.bind(Guarded, this.campaign));
  }
  private once<T>(name: string, read: () => T): T {
    if (!this.kept.has(name)) { this.kept.set(name, read()); }
    return this.kept.get(name) as T;
  }
}
