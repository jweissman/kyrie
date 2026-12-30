import type { Recourse } from '../process';
import { Outmatched } from './outmatched';
import type { CampaignView } from '../campaign-view';
import { AimAside } from './aim-aside';
import { AimCare } from './aim-care';
import { AimRecourses } from './aim-recourses';
import { Attending } from './attending';
import { CompanyRecall } from './company-recall';
import { GlanceLeads, type Leads } from './glance-leads';
import { GlanceLines } from './glance-lines';
import { GlanceReading } from './glance-reading';
import { GlanceRows, type Rows } from './glance-rows';
import { GlanceSituation } from './glance-situation';
import type { Arrival, Glance, Sensed } from './glance-types';
import type { Reading } from './affordances';
import type { Told } from './narrator';
import { Outing, type Turning } from './outing';
import { Perception } from './perception';
import type { Situation } from './promotion';
import { SceneModel, type Scene } from './scene';
import type { Screen } from './screen-types';
import { Threshold } from './threshold';
import { Undertakings } from './undertakings';

// What the narrator hands the glance: the lines it tells of the place now, whether the company has been here before,
// and what has changed since it was.
// opened: an opening told why the company came just before, so the first place does not say the aim again (OWN-17).
// apart: what that opening told (its beats, the meeting on the road), said again in no line of the first place's.
// gone: what was seen or heard on coming and shows no more, told with the place this once (Leaf.gone).
// spent: how many sentences what came of coming here has told (SceneBudget.came), where the company has come somewhere.
export interface Telling { kept: { id: string; text: string }[]; known: boolean; changed: string[]; opened?: boolean;
  gone?: string[]; spent?: number; apart?: { texts: ReadonlySet<string>; met: boolean } }

// One pass over the page in the making: its name, and what it leaves of what it is given (GlanceRows, GlanceLeads).
export interface GlancePass<T> { readonly name: string; of(made: T, page: GlancePage): T }

// A place's page in the making (Glance.of), as the passes over it read it: the place as it stands and as it is told,
// what the reading of it finds (GlanceReading), how it stands for choosing (GlanceSituation), then its rows
// (GlanceRows) and what it leads with (GlanceLeads), each made once, when first asked. Nothing here decides: what is
// held back, led or put before what is a pass's, and the two lists of passes say in what order (DR-429).
export class GlancePage {
  private readonly kept = new Map<string, unknown>();
  constructor(readonly campaign: CampaignView, readonly screen: Screen, readonly told: Told | undefined,
    readonly telling: Telling) {}
  get here(): string { return this.screen.place.id; }
  get recall(): CompanyRecall { return this.once('recall', () => CompanyRecall.of(this.campaign)); }
  get arrival(): Arrival {
    return !this.told ? 'opening' : !this.told.moved ? 'stay'
      : this.recall.knew(this.here) || this.telling.known ? 'return' : 'first';
  }
  get lines(): ReturnType<typeof GlanceLines.of> {
    return this.once('lines', () => GlanceLines.of(this.campaign, this.screen, { ...this.telling,
      arrival: this.arrival, recall: this.recall,
      ...this.told ? { delta: this.campaign.changed(this.told.event) } : {} }));
  }
  get scene(): Scene { return this.once('scene', () => Attending.place(SceneModel.build(this.screen))); }
  get sensed(): Sensed[] { return this.once('sensed', () => Perception.sensed(this.campaign, this.screen)); }
  get reading(): Reading { return this.once('reading', () => GlanceReading.of(this)); }
  get s(): Situation {
    return this.once('s', () => GlanceSituation.of(this.screen, this.scene, this.reading.needs,
      AimCare.dying(this.campaign, this.screen)));
  }
  // What stands in the way of the aim followed and what gets the company past it, the runtime's records (Recourses)
  // that the rows, the gold, the need, the reasons and the frame are all given; and whoever is to be asked along.
  get recourses(): readonly Recourse[] {
    return this.once('recourses', () => AimRecourses.all(this.campaign, this.here));
  }
  // Why the company should turn back, and the row that is next for it: the one record of it (Outing).
  get turning(): Turning | undefined { return this.once('turning', () => Outing.turning(this)); }
  // The records of both, as the reasons and every client are given them.
  get records(): Pick<Glance, 'recourses' | 'turn'> {
    return { ...this.recourses.length ? { recourses: this.recourses } : {},
      ...this.turning ? { turn: Outing.drawn(this.turning, this) } : {} };
  }
  get hand(): Recourse['hand'] { return Outmatched.recourse(this.campaign, this.here)?.hand; }
  // Help at hand for it, as the world has it (OR-8741), never by whether a row leads to it.
  get helped(): boolean { return !!AimAside.helped(this.campaign, { here: this.here }); }
  // What stands beside the aim here, whose rows are not the aim's.
  get aside(): ReturnType<typeof AimAside.of> {
    return this.once('aside', () => AimAside.of(this.campaign, this.screen, this.helped));
  }
  // The ways out over a threshold the aim leaves by.
  get out(): ReturnType<typeof Threshold.leaving> {
    return this.once('out', () => Threshold.leaving(this.campaign, this.screen, this.reading.named));
  }
  get rows(): Rows { return this.once('rows', () => GlanceRows.of(this)); }
  get leads(): Leads { return this.once('leads', () => GlanceLeads.of(this)); }
  // The page as it would be with one of the aims held followed: worked out beside this one, and shown to nobody.
  following(id: string): GlancePage {
    const aims = this.screen.aims?.map(a => a.id === id ? { ...a, followed: true as const } : a);
    const page = new GlancePage(Undertakings.as(this.campaign, id), { ...this.screen, ...aims ? { aims } : {} },
      this.told, this.telling);
    // What the place is and what is told of it turn on no aim: handed on as this page has them.
    for (const part of GlancePage.unaimed) { page.kept.set(part, this[part]); }
    return page;
  }
  private static readonly unaimed = ['recall', 'lines', 'scene', 'sensed'] as const;
  // What is made, taken through each pass in turn.
  through<T>(passes: readonly GlancePass<T>[], start: T): T {
    return passes.reduce((made, pass) => pass.of(made, this), start);
  }
  private once<T>(key: string, read: () => T): T {
    if (!this.kept.has(key)) { this.kept.set(key, read()); }
    return this.kept.get(key) as T;
  }
}
