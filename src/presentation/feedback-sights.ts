import type { Observation, Predicate } from 'kyr-lang';
import type { CampaignView } from '../campaign-view';
import type { Skill } from '../rules/catalog-schema';
import { PartyCapabilities } from '../rules/party-capabilities';
import { LineMoments, type SightPart } from './line-moments';
import { CompanySenses } from './company-senses';
import type { ActionFeedback } from './action-feedback';

// What an act's feedback says of what was seen from up high (OR-5204): each line seen with the part of a view it is,
// as its observation says (ObservationView), and whose knowledge made out what only a skill shows, as the feedback
// says it; never read back from the lines' words (the page had read a panorama's bearings and its parts out of them).
export class FeedbackSights {
  // What was found only with a skill says whose it was (the free play of M16 read the Mower's breastplate by a
  // scribe's lore, and nothing said so): "Hild's lore makes it out." Where it was the one
  // who plays, it is "your lore".
  // named: a skill by its record (the canon's), which says whether its name is of several things (OR-12146).
  static credit(campaign: CampaignView, when: Predicate,
    named: (skill: string) => Pick<Skill, 'name' | 'several'> | undefined): string | undefined {
    const skills = this.capabilities(when), live = campaign.readout;
    const members = live.creatures.filter(c => live.partyIds.includes(c.id));
    for (const skill of skills) {
      const who = PartyCapabilities.providers(campaign.catalog, skill, members);
      const known = named(skill), whose = members.length === 1 ? ['your']
        : who.map(c => c.id === live.partyIds[0] ? 'your' : `${c.name}'s`);
      if (who.length && known) {
        const by = `${this.list(whose)} ${known.name.toLowerCase()}`;
        return `${by.charAt(0).toUpperCase()}${by.slice(1)} ${known.several ? 'make' : 'makes'} it out.`;
      }
    }
    return undefined;
  }
  private static capabilities(p: Predicate): string[] {
    if (p.kind === 'call') { return p.name === 'capable' && p.args[1] ? [p.args[1]] : []; }
    return p.kind === 'and' || p.kind === 'or' ? [...this.capabilities(p.left), ...this.capabilities(p.right)] : [];
  }
  private static list(items: string[]): string {
    return items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)!}`;
  }
  // What part of a view each line seen is, in step with them (observation: the module's, by a perception's id); given
  // only where one is.
  static viewed(campaign: CampaignView, seen: { id: string; credit?: true }[],
    observation: (campaign: CampaignView, id: string) => Observation | undefined): Pick<ActionFeedback, 'viewed'> {
    const viewed = seen.map((o): SightPart | null => {
      if (o.credit) { return { part: 'credit' }; }
      const view = observation(campaign, o.id)?.view;
      return view ? LineMoments.viewed(view, CompanySenses.label.bind(CompanySenses, campaign)) : null;
    });
    return viewed.some(v => v) ? { viewed } : {};
  }
  // The observations not said already, each with its part of a view where it has one.
  static unsaid(feedback: ActionFeedback, said: Set<string>): Pick<ActionFeedback, 'observations' | 'viewed'> {
    const kept = feedback.observations.map((t, i) => ({ t, v: feedback.viewed?.[i] ?? null }))
      .filter(x => !said.has(x.t));
    return { observations: kept.map(x => x.t), ...feedback.viewed ? { viewed: kept.map(x => x.v) } : {} };
  }
  // The lines seen, each with its part of a view where it has one (Readings: what was seen where the company stayed).
  static lines(feedback: ActionFeedback): { text: string; kind: 'change'; sight?: SightPart }[] {
    return feedback.observations.map((text, i) => {
      const sight = feedback.viewed?.[i];
      return { text, kind: 'change' as const, ...sight ? { sight } : {} };
    });
  }
}
