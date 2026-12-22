import type { CampaignView } from '../campaign-view';
import type { CampaignEvent } from '../campaign/campaign-types';
import { NightSky } from '../campaign/night-sky';
import { Voice } from './voice';
import { Editor } from './editor';
import { Journeys } from './journeys';
import type { Voiced } from './telling';

// The night sky as it is tonight, told when the company lies back to watch it (watch_sky; Fun Friday, 20 November:
// doc/design/fun-fridays.md (archived: docs-prune-2026-12-28)), read from the sky instrument and nothing else
// (NightSky.of): the moon by its phase,
// the sign rising this month only where one of the company reads the stars, and whose sign it is. So the telling and
// the instrument the page shows never disagree (the owner, 20 November: does the night sky use our sky instrument?).
// Anyone sees the moon by its phase and the month's bright star by its common name (Fun Friday, 24 December: a thief
// had been told only "The stars come out one at a time, then all at once").
// Written once in data/voice/day.json (kind sky) and chosen by what is so, the weather too (Journeys.sky); not the
// same line twice running while another fits (see Days).
export class NightSkies {
  static readonly kind = 'sky';
  static tell(campaign: CampaignView, event: CampaignEvent, used: Set<string>): Voiced[] {
    if (campaign.operator(event.action)?.schema !== 'watch_sky' || event.result !== 'success') { return []; }
    // Watched only in the dark (watch_sky asks it), and read mid-act, where no frame is built (MT-24).
    const at = campaign.world.one('at', campaign.playerActor ?? 'party') ?? '';
    const night = NightSky.of(campaign, { place: at, daylight: 'night' });
    if (!night) { return []; }
    // Who does not read the stars still sees the moon and the month's bright star, by the name everyone knows it by.
    const context = { sky: Journeys.sky(campaign, at, event.elapsed), riding: night.sign ? 'yes' : 'no',
      ...night.star ? { known: 'yes' } : {},
      ...night.own ? { own: night.own.alone ? 'mine' : 'yes' } : {} };
    const tiers = Voice.tiers(this.kind, context);
    const pool = tiers.find(t => t.some(l => !used.has(l.id))) ?? tiers[0] ?? [];
    const line = Editor.choose(pool, `${campaign.readout.seed}:${event.elapsed}:${this.kind}`, used);
    if (!line) { return []; }
    Editor.said(used, line.id);
    const values = { moon: night.moon, ...night.star ? { star: night.star } : {},
      ...night.sign ? { sign: night.sign.name, signline: night.sign.line } : {},
      ...night.own ? { who: night.own.name } : {} };
    return [{ id: line.id, kind: this.kind, text: Voice.render(line.text, { actor: '', values }) }];
  }
}
