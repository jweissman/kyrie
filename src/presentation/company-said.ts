import type { CampaignView } from '../campaign-view';

// The company, as what is said of its strength addresses whoever plays: one alone is "you" (OR-12813). "What is left of
// the old cisterns lies past more than the company can take as it stands" had been told to one who had come by herself.
export class CompanySaid {
  static alone({ readout }: Pick<CampaignView, 'readout'>): boolean { return readout.partyIds.length === 1; }
  // "more than you can take", of a danger; as it stands: "more than you can take as you stand".
  static more(alone: boolean): string { return `more than ${alone ? 'you' : 'the company'} can take`; }
  static moreNow(alone: boolean): string { return `${this.more(alone)} as ${alone ? 'you stand' : 'it stands'}`; }
  // "beyond you as you are", of who holds a way; "open to you as you are", of a room.
  static asIs(alone: boolean): string { return alone ? 'you as you are' : 'the company as it is'; }
}
