import type { CampaignView } from '../campaign-view';
import { AimAnswer, type Answer } from './aim-answer';
import { AimBesides } from './aim-besides';
import type { AimCase } from './aim-case';
import type { Screen } from './screen-types';
import { Promotion, type Candidate } from './promotion';
import type { Promoted } from './glance-types';
import type { Continuance } from './aim-answer';
import { Undertakings } from './undertakings';
import { EntityIndex, Spatial } from 'kyr-lang';

// Standing in the dark with a light carried and not lit, lighting it is the aim's step, gold: the way on is not seen
// until it is, so no lead is had there (the owner, 13 December, OR-8551: on tazegoze the deep's aim led down the stair
// from the stones, and at the stair, dark, nothing was gold, so the way back up was taken and the gold led down again,
// three times over). CompanyLight counts a light carried as light brought, lit or not; the screen's darkness (what
// the company sees) says whether to light it.
export class AimKindle {
  static readonly said = 'Your aim’s way goes on into the dark: light what you carry.';
  static led(campaign: CampaignView, screen: Screen, at: { acts: Promoted[]; cands: readonly Candidate[] }):
    { acts: Promoted[]; continuance: Continuance } | undefined {
    // Where an aim is held and none followed (the gold that led down the stair was a held aim's): a followed aim's way
    // into the dark has its light gilded already, by the glance's reading (why 'dark': test/small/dark-first).
    const held = Undertakings.held(campaign).length > 0 && !Undertakings.followed(campaign);
    const light = held ? at.cands.find(c => c.kind === 'light' && !c.held) : undefined;
    if (!light || !screen.dark || !AimKindle.within(campaign, screen.place.id)) { return undefined; }
    const rest = at.acts.filter(a => a.choice !== light.choice).map(a => AimBesides.plain(a));
    return { acts: Promotion.continued([Promotion.gild(light), ...rest].slice(0, Promotion.all)),
      continuance: { kind: 'gilded', witness: light.choice, said: AimKindle.said } };
  }
  // With an aim followed, a place stood in unlit is lit before the page says what is left of the site, leads on or
  // sends the company home for hands (AimNeeds.kindle says where): nothing of it is seen till then. With a candle to
  // hand a monk was led into three dark rooms of a cave and out of each, the bell she had come for in the first, and
  // told at the end that she had been everywhere in it (OR-13286). Never where lighting it would begin a fight. Gold
  // already by the glance's own reading, it keeps its reason (test/small/dark-first).
  static first({ screen, acts, open }: AimCase): Answer | undefined {
    const light = screen.dark ? open.find(c => c.kind === 'light' && !c.barred && !AimAnswer.risky(c)) : undefined;
    const lit = light && acts.find(a => a.choice === light.choice && a.continues);
    return lit ? AimAnswer.first(lit, AimAnswer.plain(acts, lit.choice)) : light && AimAnswer.interim(acts, light);
  }
  // Whether the aim's next step is into a place under the ground, or is made in one: a town's crypt on the way to the
  // deep under it is a room of the town and no site, and come into it a second time in pitch dark, the gold had gone on
  // to the bone-house past a lantern with no mark (careful-reader-v3-16, P113; OR-13286). A site alone is not asked
  // for: the head of a shaft is a wood's, in the daylight. Nor where the company is turned for home (Outing), out by
  // the rooms it came in by.
  static below({ campaign, lead, at }: AimCase): boolean {
    if (at.turn) { return false; }
    const { byId } = EntityIndex.of(campaign.module.entities);
    return lead.next.some(id => byId.get(id)?.space?.shelter === 'underground');
  }
  // Whether the dark stands within a place a held aim names (its site, its room), never the country it is all in:
  // only there does the aim's way go on into it. An opening's confinement (the hole, the ravine's scree, the
  // undercroft) is no part of the errand the life holds, and its light is the senses' to find, not the errand's gold.
  private static within(campaign: CampaignView, here: string): boolean {
    const held = new Set(Undertakings.aimed(campaign).held), byId = EntityIndex.of(campaign.module.entities).byId;
    return Spatial.ancestry(byId, here).some(e => !['plane', 'region'].includes(e.space?.kind ?? '') && held.has(e.id));
  }
}
