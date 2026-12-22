import type { CampaignView } from '../campaign-view';
import { type Objective, type Predicate, EntityIndex, Spatial } from 'kyr-lang';
import { Processes } from '../process';
import { InstalledBy } from '../installed-by';

// Whom and what the company has a stake in, met first wherever they are: its own family, and whoever and wherever an
// aim it holds now turns on, as the aim's condition or its words name them (Garret held in the vault; the bridge the
// father went out by). In a gate-yard of a chandler, a herb-wife, a whaler and the protagonist's brother, the brother
// had been fourth of four alike, and the bridge one of twelve ways (Mission 17, the place by salience).
export class Stakes {
  static of(campaign: CampaignView): Set<string> {
    const w = campaign.world, ids = new Set<string>();
    for (const name of ['kinship', 'kin'].filter(n => w.relates(n))) {
      for (const r of w.related(name)) { ids.add(name === 'kin' ? r.args[1]! : r.args[0]!); }
    }
    for (const o of (campaign.module.objectives ?? []).filter(x => w.test(x.when))) {
      for (const id of Processes.of(campaign, o).about) { ids.add(id); }
    }
    return ids;
  }
  // The places an aim names only as where something else it names stands: those holding another thing it names, or
  // the place someone it names is at.
  // Toward someone its author names, where the company knows them to be is where they are sought (`where`, the
  // company's knowledge, passed in by the player's parts: CompanyRecall.whereabouts). The world's truth had been read
  // here, so that an aim written toward someone never seen said where they stood, and the gold went there (OR-881).
  // Without it, only a place's own and the aim's words: nothing of where anyone stands.
  static addresses(campaign: CampaignView, o: Objective, where?: (id: string) => string | undefined): Set<string> {
    const { places, words } = Processes.of(campaign, o);
    if (!o.toward?.length) { return new Set(words.places.filter(id => !places.includes(id))); }
    // Never seen, where the aim's words say ("the old writing in {hold}"): the first place they name, which the
    // rest only place ("the ossuary under the churchyard").
    const byId = EntityIndex.of(campaign.module.entities).byId, said = words.places.slice(0, 1);
    return new Set(o.toward.flatMap(id => {
      const at = byId.get(id)?.space ? id : where?.(id);
      return (at ? [at] : said).flatMap(p => Spatial.ancestry(byId, p)).filter(e => e.id !== id).map(e => e.id);
    }));
  }
  // The aims, the one that names where the company stands first: in the king-barrow, the crown it holds, not the debt
  // that sent it there (play 13). Then the company's own errand, before whatever the country has told it of since: at
  // the bridge-foot of Brightbridge the father's cart, not the hobs' hold the innkeeper spoke of (the bell had come to
  // lead the page as soon as it was heard of: OWN-28). Otherwise as they were.
  static here<A extends { id: string }>(campaign: CampaignView, aims: A[], place?: string): A[] {
    const defs = new Map((campaign.module.objectives ?? []).map(o => [o.id, o]));
    return aims.map(a => [Stakes.rank(campaign, defs.get(a.id), place), a] as const)
      .toSorted((x, y) => x[0] - y[0]).map(([, a]) => a);
  }
  private static rank(campaign: CampaignView, def: Objective | undefined, place?: string): number {
    if (def && place && Processes.of(campaign, def).about.has(place)) { return 0; }
    return def && Stakes.own(def) ? 1 : 2;
  }
  // The company's own errand: the aim its origin sets, or one that holds while it has kin in the matter (the kin
  // origin's errand is the drover's going-on, asked of the drover's wife as the company's mother), or while someone
  // is waiting on the company (expects(mother, party): the herb-wife's feverwort, carried to the fever's mother, had
  // been one aim among the town's, and the page had led to the rats).
  static own(o: Objective): boolean { return InstalledBy.of(o) === InstalledBy.origin || Stakes.kin(o.when); }
  private static kin(p: Predicate): boolean {
    switch (p.kind) {
      case 'call': return p.name === 'kin' || p.name === 'kinship' || (p.name === 'expects' && p.args[1] === 'party');
      case 'and': case 'or': return Stakes.kin(p.left) || Stakes.kin(p.right);
      default: return false;
    }
  }
}
