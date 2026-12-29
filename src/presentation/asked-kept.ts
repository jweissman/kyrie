import { EntityIndex, type Objective } from 'kyr-lang';
import type { CampaignView } from '../campaign-view';
import { Processes } from '../process';
import { CompanyKnowledge } from './company-knowledge';
import { CompanySenses } from './company-senses';
import { PlayerView } from './player-view';
import type { Screen } from './screen-types';
import { Typography } from './typography';

// What the company asked after (DR-541): what somebody told it because it asked, and it has not been to see since. It
// is kept beside what it means to do and is no aim: one of them chosen (seeks: data/rules/discovery.kyr) is an aim like
// any other, and leaves the list; and so does one it has been to, or met whoever it was about, or whose story is over,
// with no press. What was only told it unasked is in neither list. The champion's dog asked after at the shrine was
// nowhere among a company's aims, and a mill it had never asked about stood first (returner-v3-3, P82 and P191).
export class AskedKept {
  // The last asked first, each with who told it, and the aim it is once chosen: none to follow yet where it lies past
  // the edge of what the company has a map of.
  static shown(campaign: CampaignView, aims: Screen['aims'] = []): Pick<Screen, 'askedAfter'> {
    const open = new Map(Processes.sought(campaign).map(s => [s.fact, s]));
    // Nor where an aim already leads.
    const led = new Set(aims.filter(a => !a.unasked).flatMap(a => a.places ?? []));
    const list = this.asked(campaign, [...open.keys()]).flatMap(({ fact, who, said }) => {
      const { aim, near } = open.get(fact)!, to = aim.toward?.[0];
      const text = Typography.curl(PlayerView.aim(campaign, aim));
      const told = `${this.name(campaign, who)} told you: ${Typography.curl(said)}`;
      return to && led.has(to) ? [] : [{ id: aim.id, text, told: this.whom(campaign, to) ? `${told} ${text}` : told,
        ...near ? { follow: `follow:${aim.id}` } : {}, ...to ? { places: [to] } : {} }];
    });
    return list.length ? { askedAfter: list } : {};
  }
  // Whether it is of somebody and not of somewhere: whom to go to is said after it.
  private static whom(campaign: CampaignView, to?: string): boolean {
    return !!to && EntityIndex.of(campaign.module.entities).byId.get(to)?.type === 'group';
  }
  private static name(campaign: CampaignView, who: string): string {
    return CompanySenses.label(campaign, who).split(',')[0]!;
  }
  // Whether an aim is of something of the country only told the company unasked, and not chosen since.
  static unasked(campaign: CampaignView, aim: Objective): boolean {
    const facts = Processes.unsought(campaign, aim);
    return facts.length > 0 && !this.asked(campaign, facts).length;
  }
  private static asked(campaign: CampaignView, facts: readonly string[]) {
    return CompanyKnowledge.asked(campaign, campaign.playerActor ?? 'party', new Set(facts));
  }
}
