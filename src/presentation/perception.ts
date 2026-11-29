import type { Campaign } from '../campaign/campaign';
import { PresentationResources } from '../ports/presentation-resources';
import type { Screen } from '../ui/screen-types';
import type { Aspect, Sensed } from './glance-types';
import { AtlasRead } from './atlas-read';
import { Companions } from './companions';
import { Emphasis } from './emphasis';
import { PassageModel } from '../ui/passage-model';
import { CompanySenses } from './company-senses';

// What a company perceives beyond where it stands, apart from what it can do here (the owner, 11 November: perception
// range is not actionability). Each kind of opportunity is perceived so many ways off along the world's connections:
// a possible companion one place away, for anyone; a Gregarious company (a perk or a bard's gift, not yet in the
// game) three; a danger one, for a company with woodcraft (a ranger). What is perceived farther off is less said:
// which way, and what kind of thing, never who or what to do. It guides going to look; it never offers the act from
// here. Nothing hidden is perceived: only the ways the company can see from here are gone along, and only those within
// the reach. Each reach is the setting's Atlas's (its Reach instances, data/rules/atlas.mercy), never a table here.
export class Perception {
  // How far the company perceives a kind of thing: the farthest of the Atlas's reaches for it that the company has,
  // each for anyone or by a capability; none, nothing.
  static range(campaign: Campaign, aspect: Aspect): number {
    const actor = campaign.playerActor;
    if (!actor) { return 0; }
    return Math.max(0, ...AtlasRead.of(PresentationResources.atlas()).reach
      .filter(r => r.aspect === aspect && (r.by === undefined || CompanySenses.capable(campaign, actor, r.by)))
      .map(r => r.places));
  }
  // What the engine knows how to find off along a way: who could join (Companions), and who would be a danger were
  // the company there (CompanySenses.dangers), each read from what the world would do. A reach the Atlas declares for
  // an aspect not here finds nothing: the setting says how far, the engine what is there.
  static readonly found: readonly Aspect[] = ['companionship', 'danger'];
  // By each way the company can see from here: what lies along it within the reach of each aspect the company
  // perceives, and how many places off the nearest is; along a way where more than one is, the one the Atlas orders
  // first (a danger before a companion).
  static sensed(campaign: Campaign, screen: Screen): Sensed[] {
    const senses = Emphasis.order.flatMap(aspect => {
      const range = this.found.includes(aspect) ? this.range(campaign, aspect) : 0;
      // Who could join, where each stands: a few lookups, not every fact of where everyone is; a danger is looked for
      // only at the places the ways reach.
      const at = range && aspect === 'companionship'
        ? CompanySenses.standing(campaign, Companions.possible(campaign)) : undefined;
      return range && (!at || at.size) ? [{ aspect, range, at }] : [];
    });
    if (!senses.length) { return []; }
    // The ways on from each place, as the company would find them (PassageModel), read only where a reach goes past
    // the next place: a shut door, a guarded way or one that wants a skill is not seen past, as the first step's is
    // not (a Gregarious company had perceived someone three places off through a padlocked shed door: the atlas
    // characterized).
    const ways = senses.some(s => s.range > 1) ? CompanySenses.passages(campaign, PassageModel) : undefined;
    const out: Sensed[] = [];
    for (const to of new Set(screen.exits.filter(e => !e.blocked).map(e => e.destination.id))) {
      for (const sense of senses) {
        const near = this.nearest(campaign, to, { ways, here: screen.place.id, ...sense });
        if (!near) { continue; }
        // Who is perceived is kept only for a companion, whom the company may know by name (notes); a danger is
        // only perhaps one, never who or what.
        const who = sense.aspect === 'companionship' ? near.who : undefined;
        out.push({ to, aspect: sense.aspect, far: near.far, ...who ? { who } : {} });
        break;
      }
    }
    return out;
  }
  // Who of an aspect stands at a place: those found for it where they stand, or a danger there.
  private static held(campaign: Campaign, p: string, at?: Map<string, string[]>): string[] | undefined {
    const here = at ? at.get(p) : CompanySenses.dangers(campaign, p);
    return here?.length ? here : undefined;
  }
  // How many places off the nearest place along a way holds one, counting the way's own end as one, and the first
  // one there; none past reach.
  private static nearest(campaign: Campaign, first: string, { ways, here, range, at }: { ways?: PassageModel;
    here: string; range: number; at?: Map<string, string[]> }): { far: number; who?: string } | undefined {
    const seen = new Set([here, first]);
    for (let frontier = [first], far = 1; frontier.length && far <= range; far++) {
      for (const p of frontier) {
        const who = this.held(campaign, p, at);
        if (who) { return { far, who: who[0] }; }
      }
      if (far === range || !ways) { break; }
      frontier = frontier.flatMap(p => ways.ways(p).filter(w => !Perception.shut.has(w.status) && !seen.has(w.to))
        .map(w => { seen.add(w.to); return w.to; }));
    }
    return undefined;
  }
  // What a way that is not gone along is: shut, guarded, or wanting what the company has not got.
  private static readonly shut = new Set(['blocked', 'guarded', 'needs']);
  // What a way's row says of whoever is perceived along it (the owner, 17 November: a companion's icon on the Go lens
  // and no one on its rows broke its promise): them by name where the company knows them (has met them and been told
  // their name), else someone; and further on where they are past the way's own end.
  static notes(campaign: Campaign, sensed: Sensed[]): Map<string, string> {
    return new Map(sensed.filter(x => x.aspect === 'companionship').map(x => [x.to, x.who
      && CompanySenses.acquainted(campaign, x.who)
      ? `${CompanySenses.label(campaign, x.who)}${x.far > 1 ? ', further on,' : ','} who might go with you`
      : `someone${x.far > 1 ? ' further on' : ''} who might go with you`]));
  }
  static shown(campaign: Campaign, screen: Screen): { sensed?: Sensed[] } {
    const sensed = this.sensed(campaign, screen);
    return sensed.length ? { sensed } : {};
  }
}
