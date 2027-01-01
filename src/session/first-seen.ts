import type { CampaignView } from '../campaign-view';
import { ArrivalAttention, type AttentionReason } from '../presentation/arrival-attention';
import { ChoiceList } from '../presentation/choice-list';
import { CompanyRecall } from '../presentation/company-recall';
import { CompanySenses } from '../presentation/company-senses';
import { GlanceLines } from '../presentation/glance-lines';
import { Knowing } from '../presentation/knowing';
import { Onward } from '../presentation/onward';
import { PlayerView } from '../presentation/player-view';
import { FictionalTime } from '../time';

// What stops the aim's own walk (Onward) where no other journey stops: it goes in one press over ground that had a page
// for every step, so that nobody is met, and nothing found, by going by (OR-14182). Somebody the company has never
// seen, wherever that is; and on ground first seen, whatever asks anything of it there (ArrivalAttention.asks), said or
// not.
export class FirstSeen {
  // Whether a walk set out on is the aim's own.
  static own(campaign: CampaignView, destination: string): boolean {
    return Onward.walks(campaign, Knowing.here(campaign) ?? '').some(w => w.id === destination);
  }
  // Why it stops where a leg has come, and in what words.
  static asks(campaign: CampaignView): { reasons: AttentionReason[]; stop: string } | undefined {
    const recall = CompanyRecall.of(campaign), newcomer = this.stranger(campaign, recall);
    const reasons = recall.been(Knowing.here(campaign) ?? '') ? [] : ArrivalAttention.asks(campaign);
    const stop = newcomer ? `${newcomer} is here` : this.words.find(([on]) => on.some(r => reasons.includes(r)))?.[1];
    return stop ? { reasons, stop } : undefined;
  }
  // A place first seen, gone by: its name, and the first sentence of what it tells of itself, where it tells any.
  static sight(campaign: CampaignView, to: string): string[] {
    if (CompanyRecall.of(campaign).been(to)) { return []; }
    const { location, observations } = PlayerView.observe(campaign), defs = CompanySenses.observations(campaign);
    if (location?.id !== to) { return []; }
    const own = observations.find(({ id }) => {
      const def = defs.get(id.split('@')[0]!);
      return def?.place === to && !def.about && (def.aspect ?? 'fixture') === 'fixture';
    });
    const first = own && GlanceLines.recalled(FictionalTime.prose(own.text), 0), name = location.name;
    return [first?.includes(name) ? first : [`You pass ${ChoiceList.inline(name)}.`, ...first ? [first] : []].join(' ')];
  }
  private static readonly words: readonly [AttentionReason[], string][] = [
    [['threat', 'warning'], 'There is danger here'], [['answer'], 'You are asked something here'],
    [['aim'], 'What you came for can be gone on with here'],
    [['wonder', 'sign', 'unlooked'], 'There is something to look at here'],
    [['companion'], 'Somebody here might come along with you'], [['payoff'], 'There is something here worth having'],
  ];
  // By their own name alone ("Tam Godsell, the smith").
  private static stranger(campaign: CampaignView, recall: CompanyRecall): string | undefined {
    const ours = new Set(campaign.readout.partyIds);
    const who = PlayerView.observe(campaign).present.find(p => !ours.has(p.id) && !p.state && p.members?.length === 1
      && !recall.sighted(p.id) && !recall.talkedTo(p.id) && !recall.sawAt(p.id))?.name.split(', ')[0];
    return who && who.charAt(0).toUpperCase() + who.slice(1);
  }
}
