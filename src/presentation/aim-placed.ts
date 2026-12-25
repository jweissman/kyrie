import type { CampaignView } from '../campaign-view';
import { type Objective, ModuleWriter } from 'kyr-lang';
import { Acts, Processes, type ProcessWait, WayBars } from '../process';
import { CompanyRecall } from './company-recall';
import { KnownWays } from './known-ways';

// Where what the aim followed waits on comes true by the company standing somewhere (ProcessView.standing; CL-65). No
// other lead reads such a place, so the hall with the barrow's crown in hand had said the barrow was still to be
// explored. The step is the nearest place the company knows the way to where it would, the company moved there; here,
// where only the night stands in its way, the step is to wait for the day.
export class AimPlaced {
  // The place, or here (to be waited at, for the day), or none: where it comes true so nowhere the company knows.
  static of(campaign: CampaignView, def: Objective): { place: string; day: boolean } | undefined {
    const { w, here } = this.stood(campaign), aim = Processes.of(campaign, def);
    // Holding here already, it is come true, and nothing is to be gone to.
    if (!here || !aim.placed || aim.standing(here)) { return undefined; }
    for (const day of w.test(ModuleWriter.call('dark')) ? [false, true] : [false]) {
      if (aim.standing(here, day)) { return { place: here, day }; }
      const to = KnownWays.way(campaign, here, id => aim.standing(id, day), { barred: true })?.legs.at(-1)?.to;
      if (to) { return { place: to, day }; }
    }
    return undefined;
  }
  // Where what it waits on opens only at its hour, and is waited out (ProcessView.openings; OR-10561), or the way to
  // its place does (WayBars.waits): the places its author names besides, not yet been to and to be come to now, first
  // (the inn, to ask what the valley is like); then the place it is waited for at, here or by a way the company knows,
  // where the wait could be sat out now.
  static waited(campaign: CampaignView, def: Objective): { next: string[]; acts: ReadonlySet<string> } | undefined {
    const { here } = this.stood(campaign), aim = Processes.of(campaign, def);
    const open = here ? [...aim.openings, ...this.shut(campaign, here, aim.about)]
      .filter(w => Acts.at(campaign, w.at, new Set([w.act])).length) : [];
    if (!here || !open.length || this.sooner(campaign, def, here, new Set(open.map(w => w.act)))) { return undefined; }
    const at = new Set(open.map(w => w.at)), recall = CompanyRecall.of(campaign);
    const first = (def.toward ?? []).filter(id => aim.places.includes(id) && id !== here && !at.has(id)
      && !recall.been(id) && this.known(campaign, here, id));
    const next = first.length ? first : [...at].filter(id => id === here || this.known(campaign, here, id));
    return next.length ? { next, acts: new Set(open.map(w => w.act)) } : undefined;
  }
  // Whoever its author names, seen where a way open now goes, who can be asked now for what would further it, or an
  // act so done at a place.
  private static sooner(campaign: CampaignView, def: Objective, here: string, waits: ReadonlySet<string>): boolean {
    const named = new Set(def.toward ?? []);
    const speaker = new Map(campaign.module.actions.flatMap(a => a.speaker ? [[a.id, a.speaker] as const] : []));
    return Processes.of(campaign, def).steps.some(s => {
      const who = speaker.get(s.act), at = who ? named.has(who) && CompanyRecall.where(campaign, who) : s.at;
      return !waits.has(s.act) && !s.bars.length && !!at && (at === here || this.known(campaign, here, at))
        && Acts.at(campaign, at, new Set([s.act])).length > 0;
    });
  }
  // The waits for the first way shut on the way it knows to a place the aim is about, where no way open now goes: of
  // those not been to, where any is not.
  private static shut(campaign: CampaignView, here: string, about: ReadonlySet<string>): readonly ProcessWait[] {
    const recall = CompanyRecall.of(campaign), away = [...about].filter(id => id !== here);
    const fresh = away.filter(id => !recall.been(id)), to = new Set(fresh.length ? fresh : away);
    if (KnownWays.first(campaign, here, id => to.has(id), { able: true })) { return []; }
    const legs = KnownWays.way(campaign, here, id => to.has(id), { barred: true })?.legs ?? [];
    // Or, shut by the hour alone, the common wait for night or for day, sat out where that way starts (OR-10860).
    return legs.map(l => {
      const hour = WayBars.hour(campaign, l.passage);
      return [...WayBars.waits(campaign, l.passage), ...hour ? [{ act: hour, at: l.from }] : []];
    }).find(w => w.length) ?? [];
  }
  // The world, and where the company stands in it.
  private static stood(campaign: CampaignView) {
    const w = campaign.world;
    return { w, here: w.one('at', campaign.playerActor ?? 'party') };
  }
  private static known(campaign: CampaignView, here: string, place: string): boolean {
    return !!KnownWays.first(campaign, here, id => id === place, { able: true });
  }
}
