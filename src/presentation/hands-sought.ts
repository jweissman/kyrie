import { type Entity, EntityIndex } from 'kyr-lang';
import { AimAnswer, type Answer, type Said } from './aim-answer';
import { AimAside } from './aim-aside';
import type { AimCase } from './aim-case';
import { AimGrown } from './aim-grown';
import { AimInstead } from './aim-instead';
import { AimLeading } from './aim-lead';
import { AimMeanwhile } from './aim-meanwhile';
import { AimStride } from './aim-stride';
import { CompanyLodging } from './company-lodging';
import { CompanyRecall } from './company-recall';
import { CompanySenses } from './company-senses';
import { HomeTown } from './home-town';
import { KnownWays } from './known-ways';
import { Outmatched } from './outmatched';
import type { PlayerRevision } from './player-revision';
import { SiteOutsides } from './site-outsides';
import { SiteRest } from './site-rest';
import { WayPast } from './way-past';

type Read = Pick<PlayerRevision, 'campaign'>;
// One alone whose aim's fight is beyond them, and nobody to take along for the coin they have. Whoever would go is led
// to first (AimNeeds.help), from wherever a way the company knows goes to them; but where the purse met nobody's price
// the need was no longer said, and the gold led on into the fight the page had called beyond them a moment before:
// a1's ranger, asked a coin by the one he was sent to and having none, was led from there to a she-bear's den, and died
// of it (OR-12516). So the aim waits, as behind a keeper met (AimAside.of): that is said, with who would go and their
// price, other work leads, and the way there stands on the page for whoever would take it. With the coin, or somebody
// beside them, it leads again. A fight they would likely win but could fall in is led to still; and one where nobody is
// known who would go is led to till the foe is met there, as it was (AimAside.of, AimMeanwhile).
export class HandsSought {
  // Other work first. With none, what the place has, and once it has nothing more but ways, the way to a place of the
  // town not yet been to, for paid work; and from outside the town, the way home for it.
  // Never on into more of the fight's own site, as a company turned back by a keeper is led (AimMeanwhile): one alone
  // is no match for it. A level earned is slept on first (AimInstead.grown).
  static step(c: AimCase): Answer | undefined {
    const dear = c.at.aside && !CompanyLodging.earned(c.campaign) ? this.waits(c, c.here) : undefined;
    if (!dear || dear.said !== c.at.aside) { return undefined; }
    const told = AimInstead.said(c, dear.said), other = AimMeanwhile.barred(c, told);
    return other !== told ? other : this.about(c, told) ?? AimMeanwhile.homeward(c, told, 'paid work') ?? told;
  }
  // Outside the site its aim goes on into, gone into already and left past a fight it could fall in or more than it can
  // take: whoever would come for the coin it has, and is here or in the same town, is asked before it sets out again,
  // one after another until that is so no longer. One had been taken on, and the next asked only at the same foe:
  // kite's thief went home from the pillared hall for Sarra Godsell on the market-place, back to its hounds, and home
  // again for Caradoc, who had been in the taproom the first time (OR-13448).
  static more(c: AimCase): Answer | undefined {
    const { campaign, here } = c, { byId } = EntityIndex.of(campaign.module.entities);
    // A site gone into and left first, which is soon known: who would come is a search of all the company knows.
    const within = SiteOutsides.siteOf(byId, here), sites = [...AimAside.sites(campaign, c.lead.next)]
      .filter(site => site !== within && SiteRest.goneInto({ campaign }, site));
    const hand = sites.length ? Outmatched.hand(campaign) : undefined;
    if (!hand || !this.athand(byId, here, hand.at)) { return undefined; }
    for (const site of sites) {
      const left = SiteRest.wanting({ campaign }, here, site);
      if (left) { return AimMeanwhile.hands(c, c.at, { said: AimAside.past(campaign, site, left.over) }); }
    }
    return undefined;
  }
  private static athand(byId: Map<string, Entity>, here: string, at: string): boolean {
    const town = CompanyRecall.town(byId, here);
    return at === here || (!!town && town === CompanyRecall.town(byId, at));
  }
  // Each step comes to a place not yet seen, and the last of them ends it. Gold wherever the company stood, it led a1's
  // ranger thirty pages round his town past everyone in it, and he earned nothing; with what each place has before it,
  // he had his coin in seventeen.
  private static about(c: AimCase, told: Said): Said | undefined {
    const { campaign, screen, here } = c, inTown = HomeTown.rooms(campaign), recall = CompanyRecall.of(campaign);
    if (!inTown(here)) { return undefined; }
    const on = told.acts.every(a => !!a.exit || !!a.command?.startsWith('travel:'))
      ? WayPast.clear(campaign, here, id => inTown(id) && !recall.been(id)) : undefined;
    const open = c.open.filter(x => !x.barred && !x.marks.some(m => !!m.ask || AimAnswer.grave.includes(m.kind)));
    const step = on && open.find(x => c.to(x) === on[0] || x.choice === `travel:${on.at(-1)!}`);
    if (!step) { return { ...told, acts: AimMeanwhile.passing(c, told.acts) }; }
    const walk = AimStride.of(screen, c.stand.ways, { step, cands: open, grave: AimAnswer.grave, on }) ?? step;
    const town = CompanyRecall.town(EntityIndex.of(campaign.module.entities).byId, here) ?? here;
    return { ...told, ...AimGrown.led(AimStride.besides(screen, walk, told.acts), walk,
      `${told.continuance!.said} Look about ${CompanySenses.label(campaign, town)} for paid work.`) };
  }
  // What the page says of it while the aim waits on it from here; nothing where somebody can be had, or nobody known
  // would go for any coin (Recourse.dear).
  static waits({ campaign }: Read, here: string): { said: string; room: string } | undefined {
    const lead = AimLeading.at(campaign, { place: { id: here } }), next = lead?.next[0];
    const bar = next ? Outmatched.recourse(campaign, here) : undefined;
    if (!next || !bar?.dear || (['hidden', 'taught'].includes(lead.source) && next === here)) { return undefined; }
    const to = CompanyRecall.where(campaign, next), at = CompanyRecall.where(campaign, bar.what);
    // Never of a step about the town that comes before the fight: somebody to be asked, something to be fetched.
    const before = lead.source !== 'route' && !!to && to !== at && HomeTown.rooms(campaign)(to);
    return before && !KnownWays.site(campaign, to) ? undefined
      : { room: at ?? next, said: Outmatched.need(campaign, bar) };
  }
}
