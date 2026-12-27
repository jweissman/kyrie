import type { CampaignView } from '../campaign-view';
import { type Entity, type Module, type Objective, Delta, EntityIndex, Spatial } from 'kyr-lang';
import type { ProcessTarget } from '../process';
import { CompanyRecall } from './company-recall';
import { CompanySenses } from './company-senses';
import { SiteOutsides } from './site-outsides';
import type { Stand } from './stand';
import { Telling } from './telling';

// Someone an aim is toward, by the way its author says they are gone in after (`toward garret by well_head`): the site
// they lie in, and whether they are found (see AimLeading).
export class AimSought {
  // The site a place is in; or, under the ground with no site over it, the ground under the place it is within: the
  // rooms under a town are one site to what an aim waits on there (the first quarter hour's census, 19 November: the
  // undercroft's flag waiting on letters cut in the drain and the ossuary, and the gold had gone back and forth
  // between the undercroft and the charnel passage, each place's lead by a different reading).
  static site(byId: Map<string, Entity>, id: string): string | undefined {
    const line = Spatial.ancestry(byId, id), site = line.find(e => e.space?.kind === 'site')?.id;
    const under = byId.get(id)?.space?.shelter === 'underground' ? line[1]?.id : undefined;
    return site ?? (under && `${under}:under`);
  }
  static level(byId: Map<string, Entity>, id: string): string | undefined {
    return Spatial.ancestry(byId, id).find(e => e.space?.kind === 'level')?.id;
  }
  // The site its author has put whoever it is toward in, not yet found (known: where the company knows them to be),
  // come to by the way its author says: gone into, or its way in stood at. Its unseen rooms, or what bars the way in,
  // are the step, never the way back (under Quell after Garret, every room had said that the way back to the well was
  // shut, and at the well nothing: OR-11775).
  static comeTo(module: Module, stand: Stand, t?: ProcessTarget, known?: string): string | undefined {
    if (!t?.subject || !t.routeTo || known) { return undefined; }
    const { byId } = EntityIndex.of(module.entities), lies = CompanySenses.kept(module, t.subject);
    const site = lies && this.site(byId, lies);
    return site && (stand.here === t.routeTo || this.site(byId, stand.here) === site) ? site : undefined;
  }
  // Gone in by the way its author says, to the one site its place is in, whether or not a way there is known: sent to
  // the undercroft by the churchyard, a company in the ossuary had been led back up to it, and down, and up, the
  // charnel passage beside it never tried (OR-12374).
  static within(byId: Map<string, Entity>, here: string, at: string, by?: string): boolean {
    const site = this.site(byId, at);
    return !!site && !!by && this.site(byId, here) === site && this.site(byId, by) !== site;
  }
  // Whether whoever its author says it is toward is with the company now.
  static found(stand: Stand, t?: ProcessTarget, known?: string): boolean {
    return t?.source === 'authored' && !t.actionAt && known === stand.here;
  }
  // The places out of the site the company stands in that the aim names and it has been to, where the aim is one come
  // to be held since it last left one of them: gone back to, and no place it came in here from for the aim's sake. For
  // a cup taken up in a vault, to be carried back to the moor above, the gold had led on into the rooms not yet seen
  // (OR-12645). An aim held already as it left is the other thing (the debt, from Ironkeep's gate): its business is
  // here. Never where it names a room of the site too.
  static home(campaign: CampaignView, stand: Stand, def: Objective, named: ReadonlySet<string>): string[] {
    const byId = EntityIndex.of(campaign.module.entities).byId, site = SiteOutsides.siteOf(byId, stand.here);
    const recall = CompanyRecall.of(campaign), places = [...named].filter(id => byId.get(id)?.space);
    if (!site || !places.length || places.some(id => SiteOutsides.siteOf(byId, id) === site || !recall.been(id))) {
      return [];
    }
    const { history, playerActor: actor = 'party' } = campaign;
    const left = history.findLastIndex(e => places.some(p => Delta.has(campaign.changed(e), '-', 'at', [actor, p])));
    return left >= 0 && Telling.newly(campaign.world, def.when, { about: new Set([actor]), back: new Set(),
      deltas: history.slice(left).map(e => campaign.changed(e)) }) ? places : [];
  }
}
