import { EntityIndex } from 'kyr-lang';
import { AimAnswer, type Answer, type Said } from './aim-answer';
import type { AimCase } from './aim-case';
import { AimGrown } from './aim-grown';
import { AimInstead } from './aim-instead';
import { AimLeading, type AimLead } from './aim-lead';
import { AimMeanwhile } from './aim-meanwhile';
import { AimStride } from './aim-stride';
import { CharacterSheets } from './character-sheet';
import { Companions } from './companions';
import { CompanyLodging } from './company-lodging';
import { CompanyRecall } from './company-recall';
import { CompanySenses } from './company-senses';
import { KnownWays } from './known-ways';
import { Outmatched } from './outmatched';
import type { PlayerRevision } from './player-revision';
import type { Stand } from './stand';
import { Undertakings } from './undertakings';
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
    const dear = c.at.aside && !CompanyLodging.earned(c.campaign) ? this.dear(c, c.here, c.lead) : undefined;
    if (!dear || dear.said !== c.at.aside) { return undefined; }
    const told = AimInstead.said(c, dear.said), other = AimMeanwhile.barred(c, told);
    return other !== told ? other : this.about(c, told) ?? AimMeanwhile.homeward(c, told, 'paid work') ?? told;
  }
  // Each step comes to a place not yet seen, and the last of them ends it. Gold wherever the company stood, it led a1's
  // ranger thirty pages round his town past everyone in it, and he earned nothing; with what each place has before it,
  // he had his coin in seventeen.
  private static about(c: AimCase, told: Said): Said | undefined {
    const { campaign, screen, here } = c, inTown = WayPast.townly(campaign), recall = CompanyRecall.of(campaign);
    if (!inTown(here)) { return undefined; }
    const on = told.acts.every(a => !!a.exit || !!a.command?.startsWith('travel:'))
      ? WayPast.clear(campaign, here, id => inTown(id) && !recall.been(id)) : undefined;
    const open = c.open.filter(x => !x.barred && !x.marks.some(m => !!m.ask || AimAnswer.grave.includes(m.kind)));
    const step = on && open.find(x => c.to(x) === on[0] || x.choice === `travel:${on.at(-1)!}`);
    if (!step) { return { ...told, acts: AimMeanwhile.passing(c, told.acts) }; }
    const walk = AimStride.of(screen, c.stand.ways, { step, cands: open, grave: AimAnswer.grave, on }) ?? step;
    const town = CompanyRecall.town(EntityIndex.of(campaign.module.entities).byId, here) ?? here;
    return { ...told, ...AimGrown.led(told.acts, walk,
      `${told.continuance!.said} Look about ${CompanySenses.label(campaign, town)} for paid work.`) };
  }
  static dear({ campaign }: Read, here: string, lead: AimLead): { said: string; room: string } | undefined {
    const def = Undertakings.followed(campaign), [first] = def ? this.asking({ campaign }) : [];
    const band = first && !Outmatched.helper(campaign) ? Outmatched.over(campaign, def!) : undefined;
    if (!first || !band) { return undefined; }
    const to = CompanyRecall.where(campaign, lead.next[0]!), at = CompanyRecall.where(campaign, band);
    // Never of a step about the town that comes before the fight: somebody to be asked, something to be fetched.
    const before = lead.source !== 'route' && !!to && to !== at && WayPast.townly(campaign)(to);
    if (before && !KnownWays.site(campaign, to)) { return undefined; }
    return { room: at ?? lead.next[0]!, said: `Your aim's fight is beyond you alone. ${Outmatched.called(campaign, first.who)}, at `
      + `${CompanySenses.label(campaign, first.at)}, would go with you for ${first.hire} coin: more than you have.` };
  }
  // Whether the aim's step goes on toward the fight and away from whoever would go: in the open, before going in to it.
  // Once within, or where they are on its way, it goes on: led up from the undercroft for one at the landing, a warrior
  // had not come to the vault a room off.
  static behind({ campaign }: Read, stand: Stand, at: string): boolean {
    const { here } = stand, { shelter = '' } = EntityIndex.of(campaign.module.entities).byId.get(here)?.space ?? {};
    const lead = AimLeading.of(campaign, stand), on = lead && AimLeading.along(campaign, lead, here)[0];
    return !!on && !['indoors', 'underground'].includes(shelter) && on !== this.first({ campaign }, here, at);
  }
  private static first({ campaign }: Read, here: string, to: string): string | undefined {
    return KnownWays.first(campaign, here, id => id === to);
  }
  // Whether whoever would go along is here, or a way the company knows goes to them.
  static reached({ campaign }: Read, here: string, at: string): boolean {
    return at === here || !!this.first({ campaign }, here, at);
  }
  // Whoever it has met that would come for more than it has, the least asked first.
  private static asking({ campaign }: Read): { who: string; at: string; hire: number }[] {
    return Companions.dear(campaign).flatMap(who => {
      const at = CompanySenses.met(campaign, who) ? CompanyRecall.where(campaign, who) : undefined;
      return at ? [{ who, at, hire: CharacterSheets.hire(campaign, who) }] : [];
    }).toSorted((a, b) => a.hire - b.hire);
  }
}
