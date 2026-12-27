import { SecondPerson, type Operator } from 'kyr-lang';
import type { CampaignView } from '../campaign-view';
import type { CampaignEvent } from '../record';
import { Acting } from '../narrative/acting';
import { CampaignReading } from './campaign-reading';
import { ChoiceKind } from './choice-kind';
import type { Choice } from './choice-list';
import { PlayerView } from './player-view';
import { Spoken } from './spoken';
import { Words } from './words';

interface Member { name: string; hp: number }
type Row = Pick<Choice, 'label' | 'command' | 'does' | 'tone' | 'moves'>;
// Whose hand does the company's acts while the one who plays lies senseless (OR-12803: "You ask Colin Brook to come
// with you", told of a warrior at 0 of 12, and he "gets up against you", with the minstrel the only one on his feet).
// The first of the company still standing is named, in the row and in what is told of it; while the one who plays is
// up, nobody is. What the company does together (a way taken, a wait, a rest) is nobody's.
export class Hand {
  // The rows drawn, each said by whose hand does it.
  static rows<T extends Row>(rows: T[], party: readonly Member[]): T[] {
    const by = Acting.of(party);
    return by ? rows.map(r => ({ ...r, label: this.led(r, r.label, by) })) : rows;
  }
  // A row's words with that one before them ("Aelric: talk to Colin Brook"), unless they say already who does it.
  static led(row: Row, words: string, by: string | undefined): string {
    return !by || !row.command || row.tone === 'way' || row.moves || ChoiceKind.time.has(row.does ?? '')
      || /^focus:(?!talk:|ask:)|^view:/.test(row.command) || words.includes(by) || words.includes(': ') ? words
      : `${Words.upper(by)}: ${words.charAt(0).toLowerCase()}${words.slice(1)}`;
  }
  // The act as the page says it was done, by the words of the row it was chosen by; done to the one who plays, to
  // them ("Aelric binds your wounds.").
  static saying(campaign: CampaignView, event: CampaignEvent, words: string): string {
    const action = campaign.operator(event.action), said = Spoken.said(action, words), by = Acting.did(campaign, event);
    const who = by && action ? CampaignReading.player(campaign) : undefined;
    return this.told(action, (who && PlayerView.yours(campaign, action!, who)) ?? said, by);
  }
  // An act as it is told, of whoever did it: "Aelric asks Colin Brook to come with you."; the company's own as it is.
  static told(action: Operator | undefined, words: string, by: string | undefined): string {
    const label = by ? words.replace(`${Words.upper(by)}: `, '') : words, first = label.split(/\s/)[0]!.toLowerCase();
    if (!by || !action || action.movement || ChoiceKind.time.has(action.schema ?? '') || label.includes(by)
      || label.includes(':') || !Words.verbs.has(first)) { return words; }
    const said = `${Words.upper(by)} ${SecondPerson.third(first)}${label.slice(first.length)}`
      .replace(/ and ([a-z]+)\b/g, (all, v: string) => (Words.verbs.has(v) ? ` and ${SecondPerson.third(v)}` : all));
    return /[.!?]$/.test(said) ? said : `${said}.`;
  }
}
