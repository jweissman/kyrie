// Layer: the generic player (frame). Knows no setting; reads the campaign's record.
import { ObservationText, type Operator } from 'kyr-lang';
import type { CampaignView } from '../campaign-view';
import { Processes } from '../process';
import type { CampaignEvent } from '../record';
import { FictionalTime } from '../time';
import { Typography } from '../presentation/typography';
import { Undertakings } from '../presentation/undertakings';

// What one who goes with the company asked of it, in their own words, as they are turned to while they wait for an
// answer. Giles had asked for an hour at a wall; at the choir, two hours on, his talk opened on two answers and what he
// looks like, and said nowhere what was asked (impatient-presser-v3-11, P81; OR-13342).
// The words are those the company heard (the record's), their speech alone, with where they said it and how long ago:
// "Giles Marsh has stopped where a hare is cut in the wall" is true of that wall, and not of where it is said again.
export class AskedAloud {
  private static readonly speech = /‘([^‘]*?[.,!?;:…—])’/g;
  // offered: the acts on offer now, among which are the answers they wait for.
  static again(campaign: CampaignView, who: string, offered: readonly Operator[]): string | undefined {
    const { history, world } = campaign, asked = Processes.unanswered(campaign, who, offered);
    const heard = asked && history.map(e => ({ at: e.elapsed, said: this.said(asked.story, e) })).find(h => h.said);
    if (!heard) { return undefined; }
    const where = asked.away ? ` at ${ObservationText.label(world, asked.away)}` : '';
    const hours = Math.floor((campaign.elapsed - heard.at) / 6), ago = hours ? `, ${FictionalTime.spoken(hours * 6)} ago` : '';
    return `${ObservationText.label(world, who)} asked you${where}${ago}: ‘${heard.said}’`;
  }
  // The first speech of theirs that the company heard in an event, if any.
  private static said(story: string, event: CampaignEvent): string | undefined {
    return (event.perceptions ?? []).filter(p => Undertakings.story(p.id) === story)
      .map(p => this.spoken(p.text)).find(t => t);
  }
  // The speech of a telling: "'From my brother,' she says. 'Two years ago.'" as "From my brother. Two years ago."
  private static spoken(text: string): string {
    const parts = [...Typography.curl(text).matchAll(this.speech)].map(m => m[1]!);
    return parts.map((p, i) => p.endsWith(',') && !/^[a-z]/.test(parts[i + 1] ?? '') ? `${p.slice(0, -1)}.` : p)
      .join(' ');
  }
}
