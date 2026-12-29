import type { CampaignView } from '../campaign-view'; import type { CampaignEvent } from '../record';
import { CombatProjection } from '../combat-projection';
import type { Creature } from '../creature';
import type { BattleState, CombatEvent, Fighter } from '../model';
import { BandNames } from '../narrative/band-names';
import { CompanySenses } from './company-senses';
import { Knowing } from './knowing';
import { Words } from './words';

// The creatures the fights of some events name, anywhere in what they tell (who struck whom, who fled, the order of
// battle): only they need be drawn as fighters to tell those fights (CombatPresenter finds each by its id), not every
// creature the world holds, a full copy of each one's sheet, for every act of a game with a fight anywhere in its log
// (OR-91: the chronicle's whole cost).
export class Fought {
  static of(campaign: CampaignView, events: readonly CampaignEvent[]): Creature[] {
    const ids = new Set<string>();
    for (const e of events) { for (const c of e.combat) { this.named(c, ids); } }
    return ids.size ? campaign.readout.creatures.filter(c => ids.has(c.id)) : [];
  }
  // The fighters some events' fights are told by once they are over: those creatures, and whoever was made for a fight
  // alone and is no creature of the world's (the company's doubles in a standing glass, one called to a fight), by the
  // name the fight had for it: "Double_region__party_1 falls." (OR-12143).
  static told(campaign: CampaignView, events: readonly CampaignEvent[], called?: ReadonlyMap<string, string>):
    BattleState {
    const at = CombatProjection.told(campaign.catalog, this.of(campaign, events), campaign.readout.partyIds, called);
    const known = new Map(at.combatants.map(f => [f.id, f])), [like] = at.combatants;
    if (!like) { return at; }
    for (const c of events.flatMap(e => e.combat)) {
      for (const { id, name, team } of this.made(c, known)) {
        if (!known.has(id)) { known.set(id, { ...like, id, name, team }); }
      }
    }
    return { ...at, combatants: [...known.values()] };
  }
  // What each creature is called in its own fight: as BandNames has it, but one named by the place the company stands
  // in without that place. The page is headed "the bone-house", and "the dead cat of the bone-house" had stood in each
  // of six lines of its fight, and broken the row that aims at it (OR-13462). Told of somewhere else, as in an
  // obituary, it is called by all of its name (BandNames).
  static called(campaign: CampaignView): Map<string, string> {
    return new Map([...BandNames.of(campaign)].map(([id, name]) => [id, this.there(campaign, name)]));
  }
  static there(campaign: CampaignView, name: string): string {
    const here = / of /.test(name) && /^(the|a|an) /i.test(name) && Knowing.here(campaign);
    return here ? name.replace(` of ${Words.definite(CompanySenses.label(campaign, here))}`, '') : name;
  }
  // Whom one thing told of a fight says was made for it.
  private static made(c: CombatEvent, known: ReadonlyMap<string, Fighter>): Pick<Fighter, 'id' | 'name' | 'team'>[] {
    if (c.type === 'summon') { return [{ id: c.target, name: c.detail, team: known.get(c.actor)?.team ?? 'goblins' }]; }
    return c.type !== 'initiative' ? []
      : c.order.flatMap(({ id, name }) => name ? [{ id, name, team: 'goblins' as const }] : []);
  }
  private static named(v: unknown, ids: Set<string>) {
    if (typeof v === 'string') { ids.add(v); return; }
    if (v && typeof v === 'object') { for (const x of Object.values(v)) { this.named(x, ids); } }
  }
}
