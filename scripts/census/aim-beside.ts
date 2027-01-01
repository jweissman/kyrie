import { appendFileSync } from 'node:fs';
import { type Entity, EntityIndex, type Objective, World } from 'kyr-lang';
import type { CampaignView } from '../../src/campaign-view';
import { ActSearch, type ActFound } from '../../src/presentation/act-search';
import { type AimLead, AimLeading } from '../../src/presentation/aim-lead';
import { AimSought } from '../../src/presentation/aim-sought';
import { CompanyRecall } from '../../src/presentation/company-recall';
import { DangerSense } from '../../src/presentation/danger-sense';
import { Outmatched } from '../../src/presentation/outmatched';
import { Undertakings } from '../../src/presentation/undertakings';
import { Processes } from '../../src/process';
import type { Stand } from '../../src/presentation/stand';
import { HonestPlayer } from '../../test/support/honest-player';
import { AimUntold } from './aim-untold';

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
  // told: of a life whose pages are read; untold: what the search's reason names that none of them has told.
  told?: true; untold?: readonly string[];
  // Asked of a place the company does not stand in, for what would be led to there.
  ahead?: true;
  // Which life it is of, and whether the aim is the one followed.
  life: string; followed?: true;
  // How long each took; and how many fights the search played out for it that were not kept already.
  ms: number; was: number; fights: number;
}
interface Led { lead: AimLead; was: number }
type Found = Pick<Beside, 'found' | 'threw' | 'ms' | 'fights'>;
export class AimBeside {
  static readonly here = 'here';
  static readonly none = 'nowhere';
  private static asking = false;
  // The pages asked of and not yet drawn, where whoever leads a life says what it is told (drawn).
  private static waiting: { campaign: CampaignView; page: Beside }[] = [];
  private static telling = false;
  private static to?: string;
  static watch(to?: string): void {
    this.to = to;
    AimLeading.lead = this.beside.bind(this, AimLeading.lead.bind(AimLeading));
    // A life led: each page is read before it is answered.
    if (/met(-night)?\.ts$/.test(Bun.main)) {
      this.step = HonestPlayer.prototype.step;
      HonestPlayer.prototype.step = this.stepped;
      process.on('exit', () => { this.waiting.forEach(w => { this.write(w.page); }); });
    }
    Outmatched.warning = this.warning.bind(this, Outmatched.warning.bind(Outmatched));
  }
  private static beside(own: typeof AimLeading.lead, campaign: CampaignView, stand: Stand, def: Objective): AimLead {
    const from = performance.now(), lead = own(campaign, stand, def), was = performance.now() - from;
    // The search asks the same lead of its own, where somebody is to be asked along.
    if (!this.asking) {
      this.asking = true;
      try { this.keep(campaign, this.read(campaign, stand, def, { lead, was })); } finally { this.asking = false; }
    }
    return lead;
  }
  private static warning(own: typeof Outmatched.warning, ...of: Parameters<typeof Outmatched.warning>):
    string | undefined {
    const said = own(...of), [campaign, , taken] = of;
    if (said) { taken.forEach(t => AimUntold.of(campaign).warned.add(t.id)); }
    return said;
  }
  private static step: typeof HonestPlayer.prototype.step;
  private static stepped(this: HonestPlayer): Promise<boolean> {
    AimBeside.drawn(this.s.campaign, [this.glanced.glance, this.glanced.screen]);
    return AimBeside.step.call(this);
  }
  // A life's next page as it is drawn: what the search's reason names that no page of it has told is kept with each.
  static drawn(campaign: CampaignView, page: unknown): void {
    const told = AimUntold.of(campaign);
    this.telling = true;
    told.page(campaign, page);
    for (const { campaign: of, page: p } of this.waiting.splice(0)) {
      const untold = p.found && of === campaign ? told.untold(campaign, p.aim, p.found) : [];
      this.write({ ...p, told: true, ...untold.length ? { untold } : {} });
    }
  }
  private static readonly lives = new WeakMap<object, string>();
  private static count = 0;
  private static life(campaign: CampaignView): string {
    const was = this.lives.get(campaign) ?? `${process.pid}.${++this.count}`;
    this.lives.set(campaign, was);
    return was;
  }
  private static keep(campaign: CampaignView, page: Beside): void {
    if (this.telling) { this.waiting.push({ campaign, page }); } else { this.write(page); }
  }
  private static write(page: Beside): void {
    const line = `${JSON.stringify(page)}\n`;
    if (this.to) { appendFileSync(this.to, line); } else { process.stderr.write(`BESIDE ${line}`); }
  }
  static read(campaign: CampaignView, stand: Stand, def: Objective, { lead, was }: Led): Beside {
    const old = this.led(campaign, stand.here, lead), asked = this.asked(campaign, stand.here, def), { found } = asked;
    const now = !found?.step || found.idle ? this.none : found.first ?? this.here;
    const kind = this.same(campaign, lead, found) ? 'same' : this.kind(old, now);
    const { waitsOn } = Processes.of(campaign, def);
    return { aim: def.id, life: this.life(campaign),
      ...Undertakings.followed(campaign)?.id === def.id ? { followed: true } : {},
      here: stand.here, turn: campaign.history.length, kind, source: lead.source, next: lead.next,
      ...campaign.world.one('at', campaign.playerActor ?? 'party') === stand.here ? {} : { ahead: true as const },
      old, now, ...found?.price?.[0] ? { dread: true as const } : {}, ...asked, was,
      ...kind === 'same' ? {} : { waits: waitsOn.calls.map(c => World.key(c)),
        acts: waitsOn.every?.ends.map(l => l.act ?? l.at ?? '') ?? [] } };
  }
  private static asked(campaign: CampaignView, here: string, def: Objective): Found {
    const from = performance.now(), before = DangerSense.played;
    const said = this.answer(campaign, here, def);
    return { ...said, ms: performance.now() - from, fights: DangerSense.played - before };
  }
  private static answer(campaign: CampaignView, here: string, def: Objective): Pick<Found, 'found' | 'threw'> {
    try { return { found: ActSearch.of(campaign, here, def) }; } catch (e) {
      return { threw: String((e as Error).stack).slice(0, 400) };
    }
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
