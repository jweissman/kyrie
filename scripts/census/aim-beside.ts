import { appendFileSync } from 'node:fs';
import { type Entity, EntityIndex, type Objective, World } from 'kyr-lang';
import type { CampaignView } from '../../src/campaign-view';
import { ActSearch, type ActFound } from '../../src/presentation/act-search';
import { type AimLead, AimLeading } from '../../src/presentation/aim-lead';
import { AimSought } from '../../src/presentation/aim-sought';
import { CompanyRecall } from '../../src/presentation/company-recall';
import { Processes } from '../../src/process';
import type { Stand } from '../../src/presentation/stand';

// The search back from an aim (ActSearch) asked beside the aim's own lead (AimLeading.lead) on every page that a spec
// or a led life comes to, and leading nobody (DR-704, OR-14208): each page kept with what the two say, where each first
// goes, and what each took. A page is a world and a place, so each is asked once, as the lead is.
//   KYRIE_BESIDE=<file> bun test --preload ./scripts/census/aim-beside-watch.ts <specs>
//   bun scripts/census/aim-beside-read.ts <file>
export interface Beside {
  aim: string; here: string; turn: number; kind: string; source: string; next: readonly string[];
  // Where each first goes: a place, 'here', or nowhere.
  // dread: the search goes there, and says that it could end the company.
  old: string; now: string; dread?: true; found?: ActFound; threw?: string;
  // What is waited on, and the acts that would bring it, of a page the two differ on.
  waits?: readonly string[]; acts?: readonly string[];
  ms: number; was: number;
}
interface Led { lead: AimLead; was: number }
type Found = Pick<Beside, 'found' | 'threw' | 'ms'>;
export class AimBeside {
  static readonly here = 'here';
  static readonly none = 'nowhere';
  private static asking = false;
  static watch(to?: string): void {
    const own = AimLeading.lead.bind(AimLeading);
    AimLeading.lead = (campaign, stand, def) => {
      const from = performance.now(), lead = own(campaign, stand, def), was = performance.now() - from;
      // The search asks the same lead of its own, where somebody is to be asked along.
      if (!this.asking) {
        this.asking = true;
        try { this.keep(to, this.read(campaign, stand, def, { lead, was })); } finally { this.asking = false; }
      }
      return lead;
    };
  }
  private static keep(to: string | undefined, page: Beside): void {
    const line = `${JSON.stringify(page)}\n`;
    if (to) { appendFileSync(to, line); } else { process.stderr.write(`BESIDE ${line}`); }
  }
  static read(campaign: CampaignView, stand: Stand, def: Objective, { lead, was }: Led): Beside {
    const old = this.led(campaign, stand.here, lead), asked = this.asked(campaign, stand.here, def), { found } = asked;
    const now = !found?.step || found.idle ? this.none : found.first ?? this.here;
    const kind = this.same(campaign, lead, found) ? 'same' : this.kind(old, now);
    const { waitsOn } = Processes.of(campaign, def);
    return { aim: def.id, here: stand.here, turn: campaign.history.length, kind, source: lead.source, next: lead.next,
      old, now, ...found?.price?.[0] ? { dread: true as const } : {}, ...asked, was,
      ...kind === 'same' ? {} : { waits: waitsOn.calls.map(c => World.key(c)),
        acts: waitsOn.every?.ends.map(l => l.act ?? l.at ?? '') ?? [] } };
  }
  private static asked(campaign: CampaignView, here: string, def: Objective): Found {
    const from = performance.now();
    try {
      const found = ActSearch.of(campaign, here, def);
      return { found, ms: performance.now() - from };
    } catch (e) { return { threw: String((e as Error).stack).slice(0, 400), ms: performance.now() - from }; }
  }
  // Where the old lead first goes from here.
  private static led(campaign: CampaignView, here: string, lead: AimLead): string {
    if (lead.source === 'here') { return this.none; }
    return this.places(campaign, lead).includes(here) ? this.here
      : AimLeading.along(campaign, lead, here)[0] ?? AimLeading.told(campaign, here, lead.next)[0] ?? this.none;
  }
  private static places(campaign: CampaignView, lead: AimLead): string[] {
    const { byId } = EntityIndex.of(campaign.module.entities);
    return lead.next.map(id => (byId.get(id)?.space ? id : CompanyRecall.where(campaign, id) ?? id));
  }
  // Both to one place or one site of it, or neither anywhere: whether the lead says so as where it stands, or nowhere.
  private static same(campaign: CampaignView, lead: AimLead, found?: ActFound): boolean {
    const { byId } = EntityIndex.of(campaign.module.entities), { at: to, thing } = found?.step ?? {};
    const at = this.places(campaign, lead);
    return !!to && (at.includes(to) || (!!thing && at.includes(thing))
      || (!found?.step?.hope && at.includes(this.whole(byId, to))));
  }
  private static whole(byId: Map<string, Entity>, id: string): string { return AimSought.site(byId, id) ?? id; }
  private static kind(old: string, now: string): string {
    return old === now ? 'same' : this.said(old) === this.said(now) ? 'another way'
      : `${this.said(old)}, now ${this.said(now)}`;
  }
  private static said(to: string): string { return to === this.here || to === this.none ? to : 'on'; }
}
