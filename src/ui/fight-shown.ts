import { EntityIndex } from 'kyr-lang';
import type { Battle } from '../battle';
import type { CampaignView } from '../campaign-view';
import { AimLeading } from '../presentation/aim-lead';
import { Knowing } from '../presentation/knowing';
import { KnownWays } from '../presentation/known-ways';
import { Words } from '../presentation/words';
import { Keepers } from '../process';
import { Portraits } from './portraits';

// The fights fought on their own page however easily they are won (DR-539; careful-reader-v3-16, P80: the church's dead
// cat, "the best-introduced creature I have met in a while", gone at one press in one sentence, and with it the first
// fight of a life): that first one, which is where a player learns what a fight is, and one with somebody of a name or
// a look of their own who stands in the way of the aim followed. Every other easily won is told in a line (Foregone).
export class FightShown {
  static of(campaign: CampaignView, battle: Battle): boolean {
    return this.first(campaign, battle) || this.barring(campaign, battle);
  }
  // None fought before it, in an act before this one or in this one.
  private static first({ history }: CampaignView, battle: Battle): boolean {
    return !battle.previous && !history.some(e => e.combat.some(x => x.type === 'initiative'));
  }
  // One alone, never a band of a kind: called as nobody else is ("the dead cat of the bone-house", never "a rat"), or
  // drawn by their own painting; and what the aim followed waits on, or who holds the way it goes on by.
  private static barring(campaign: CampaignView, battle: Battle): boolean {
    const foes = battle.state.combatants.filter(f => f.team !== 'fighters'), [foe] = foes;
    const band = foe && foes.length === 1 && campaign.actors.find(a => a.members.includes(foe.id))?.id;
    if (!band || !campaign.following) { return false; }
    const name = EntityIndex.of(campaign.module.entities).byId.get(band)?.name;
    return ((!!name && Words.definite(name) === name) || Portraits.foes(campaign).has(foe.id))
      && this.stands(campaign, band);
  }
  private static stands(campaign: CampaignView, band: string): boolean {
    const here = Knowing.here(campaign);
    const lead = here && AimLeading.at(campaign, { place: { id: here } });
    if (!here || !lead) { return false; }
    const way = KnownWays.way(campaign, here, id => lead.next.includes(id))?.legs[0]?.to;
    return AimLeading.heading(campaign, here).terms.has(band)
      || [...lead.next, ...way ? [way] : []].some(to => Keepers.across(campaign, here, to) === band);
  }
}
