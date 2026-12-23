import { PresentationResources } from '../ports/presentation-resources';
import type { CampaignView } from '../campaign-view';
import type { Screen } from './screen-types';
import { NightSky } from '../narrative/night-sky';

// An instrument of observation, as the company has it now (the owner, 14 November: earned, contextual, optional,
// authoritative and honest): what it reads, in words no more precise than the company could know, the emblem it is
// drawn with, and whether it bears on the moment (a client shows a relevant one on a slow surface, Look, waiting,
// camp, and any the player has pinned; the rest stay out of sight). Its value and what the company may know of it are
// the engine's; a client draws it and estimates nothing.
// Its label and gloss say what it reports (data/voice/instruments.json), and what the sign named means where one is.
// open: opened by the act just done (the sky by lying back to watch it: Fun Friday, 24 December), for a client to
// draw it whole, as the stars page does at creation, rather than as a quiet line; phase: the moon's age, opened, a
// share of its month (0 new, .5 full), which the page draws it by (OR-9700) and reckons nothing of its own.
export interface Instrument { id: 'sky' | 'provisions'; label: string; gloss: string; said: string; emblem?: string;
  name?: string; relevant: boolean; open?: true; phase?: number }
// Two instruments that are earned differently. The sky is seen only in the open, its moon by anyone; the sign
// rising this month is named only by someone who reads the stars (wayfinding, or lore), and is otherwise just stars.
// The provisions are known exactly, for the company can count its own pack; they bear on the moment when they run
// short, or when night or the dark comes on.
export class Instruments {
  static of(campaign: CampaignView, screen: Screen): Instrument[] {
    return [...this.sky(campaign, screen), this.provisions(screen)];
  }
  private static named(id: Instrument['id'], extra?: string): Pick<Instrument, 'label' | 'gloss'> {
    const voice = PresentationResources.voice<{ instruments: Record<string, { label: string; gloss: string }> }>('instruments');
    const v = voice?.instruments[id] ?? { label: id === 'sky' ? 'Sky' : 'Provisions', gloss: '' };
    return { label: v.label, gloss: extra ? `${v.gloss} ${extra}`.trim() : v.gloss };
  }
  private static sky(campaign: CampaignView, screen: Screen): Instrument[] {
    const n = NightSky.of(campaign, { place: screen.place.id, daylight: screen.expedition.daylight });
    if (!n) { return []; }
    const whose = n.own && (n.own.alone ? 'your own sign' : `${n.own.name}'s own sign`);
    // Anyone sees the moon and the month's bright star (by its common name); one who reads the stars names the sign.
    const said = !n.dark ? 'Daylight.'
      : `${n.moon[0]!.toUpperCase()}${n.moon.slice(1)}${n.sign ? `, and ${n.sign.name} rising${whose ? `, ${whose}` : ''}`
        : n.star ? `, and ${n.star} in the south` : ''}.`;
    const told = n.dark && n.sign ? `${n.sign.name}: ${n.sign.line}` : undefined;
    return [{ id: 'sky', ...this.named('sky', told), said, ...n.dark && n.sign
      ? { emblem: n.sign.id, name: n.sign.name.replace(/^the /i, '') } : {}, relevant: n.dark,
      ...n.dark && this.watched(campaign) ? { open: true as const, phase: n.phase } : {} }];
  }
  // Whether the act just done was lying back to watch the sky: it opens the instrument.
  private static watched(campaign: CampaignView): boolean {
    const last = campaign.history.at(-1);
    return !!last && last.result === 'success' && campaign.operator(last.action)?.schema === 'watch_sky';
  }
  private static provisions(screen: Screen): Instrument {
    const e = screen.expedition, days = e.rations;
    const food = days < 1 ? 'No food' : `Food for ${days} ${days === 1 ? 'day' : 'days'}`;
    return { id: 'provisions', ...this.named('provisions'), said: `${food}${e.light ? ` · ${e.light}` : ''}.`,
      relevant: days <= 1 || e.hungry || !!screen.dark || e.daylight === 'night' };
  }
}
