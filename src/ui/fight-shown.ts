import { EntityIndex } from 'kyr-lang';
import type { Battle } from '../battle';
import type { CampaignView } from '../campaign-view';
import { AimLeading } from '../presentation/aim-lead';
import { Knowing } from '../presentation/knowing';
import { KnownWays } from '../presentation/known-ways';
import { Words } from '../presentation/words';
import { KindDefenses } from '../kind-defenses';
import type { Danger } from '../presentation/danger-sense';
import { Keepers, Stakes, type Stake } from '../process';
import { Portraits } from './portraits';

// Which fights are put to whoever plays, on a page of their own, and which are told in a line (Foregone). Two of the
// four things that make one worth it must stand (DR-547, OR-13520; Stakes): a single beetle, "easily won", with nothing
// behind it, had been a page of rounds. And of those easily won, two alone (DR-539; careful-reader-v3-16, P80: the
// church's dead cat, "the best-introduced creature I have met in a while", gone at one press in one sentence): the
// first fight of a life, which is where a player learns what a fight is, and one with somebody of a name or a look of
// their own who stands in the way of the aim followed.
export class FightShown {
  static of(campaign: CampaignView, battle: Battle, danger: Danger): boolean {
    if (!FightShown.doubtful.has(danger)) { return true; }
    return (danger !== 'slight' || this.first(campaign, battle) || this.barring(campaign, battle))
      && this.stakes(campaign, battle, danger).length >= Stakes.least;
  }
  // The reckonings a fight may be told in a line at. One that could go against the company is always the player's.
  private static readonly doubtful: ReadonlySet<Danger> = new Set(['slight', 'fair']);
  // Those of the four that stand. What it costs is its reckoning's: "no match for you" leaves nobody much hurt. And one
  // of a kind that shrugs off some harm, or mends as it fights, has a way of its own to be met.
  static stakes(campaign: CampaignView, battle: Battle, danger: Danger): Stake[] {
    const foes = battle.state.combatants.filter(f => f.team !== 'fighters' && f.hp > 0);
    const band = campaign.actors.find(a => a.members.some(m => foes.some(f => f.id === m)))?.id;
    const out = new Set<Stake>(danger === 'slight' ? [] : ['cost']);
    if (band) { Stakes.of(campaign, band, foes.length).forEach(s => out.add(s)); }
    if (band && this.barring(campaign, battle)) { out.add('wanted'); }
    if (foes.some(f => this.proof(f))) { out.add('way'); }
    return [...out];
  }
  private static proof(f: Parameters<typeof KindDefenses.told>[0]): boolean {
    const t = KindDefenses.told(f);
    return !!(t.immune.length || t.halved.length || t.blows || t.turned || t.mends);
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
