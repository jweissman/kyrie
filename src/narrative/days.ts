import type { CampaignView } from '../campaign-view';
import type { CampaignEvent } from '../record';
import { Voice } from './voice';
import { Editor } from './editor';
import { FictionalTime } from '../time';
import { Journeys } from './journeys';
import { PlaceShelter } from '../place-shelter';
import type { Voiced } from './telling';

// The day's turn as a wait comes to it (data/voice/day.json): first light, or dark, or the hour a watch in which nobody
// came was kept to, told by where the company waits and the sky over it, and not as it was told the last time while
// another line fits (the boredom census, BO-08: "The sky greys, then lightens. It is morning." 23 times in eight
// walks). What the campaign has told (used, from its history: see Telling) is the record; the line told stands for the
// wait's own result (see ActionFeedbackView), but one it has of how the company stands (Result … when weary: the hours
// were no sleep, OR-7991) is told after it.
export class Days {
  static readonly kinds: Record<string, string> = { wait_for_light: 'day-dawn', wait_for_dark: 'day-dusk',
    wait_watch: 'day-watch' };
  static tell(campaign: CampaignView, event: CampaignEvent, used: Set<string>): Voiced[] {
    const act = campaign.operator(event.action), kind = this.kinds[act?.schema ?? ''];
    if (!kind || event.result !== 'success' || event.cut) { return []; }
    const at = campaign.world.one('at', campaign.playerActor ?? 'party');
    const shelter = (at && PlaceShelter.of(campaign, at)) ?? 'outdoors';
    const context = { shelter, time: FictionalTime.part(event.elapsed),
      ...shelter === 'outdoors' ? { sky: Journeys.sky(campaign, at ?? '', event.elapsed) } : {} };
    // The closest fit not said yet, else a looser one not said yet, else the closest said longest ago.
    const tiers = Voice.tiers(kind, context), pool = tiers.find(t => t.some(l => !used.has(l.id))) ?? tiers[0] ?? [];
    const line = Editor.choose(pool, `${campaign.readout.seed}:${event.elapsed}:${kind}`, used);
    if (!line) { return []; }
    Editor.said(used, line.id);
    const own = act?.told?.find(t => t.when && t.text === event.response)?.text;
    return [{ id: line.id, kind, text: own ? `${line.text} ${own}` : line.text }];
  }
  // The day's turn told of a command, if one was: what the wait came to, in place of its own words.
  static told(event: CampaignEvent): string | undefined {
    return event.voiced?.find(v => v.kind.startsWith('day-'))?.text;
  }
}
