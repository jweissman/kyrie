// A note of what came of an act, by what it is (AR-05): a tally of what was spent or got, something learned, an aim
// taken up, one as it stands now, or something heard borne out by coming to it. The terminal prints each in the
// narration's words ("Noted: …", "Aim: …"); the page reads its kind, where it had read those words back.
export type NoteKind = 'tally' | 'learned' | 'aim' | 'offered' | 'amended' | 'borne';
// aim: of an aim's note (one taken up, to take up, or as it stands now), the aim by its id, which the page knows it by
// (a place's own aim folded into another held for it is told as known of that place: Undertakings.folded), never by
// its words.
export interface Note { kind: NoteKind; text: string; aim?: string }
export class Noted {
  // Each kind's word in the narration, and the label the page sets it under.
  // An aim that arose and was not taken up (the company's own errand, or the next part of the one followed, is taken)
  // is one to take up, by the player's choice, not "A new aim" given unasked (OR-248: a question put to Gek had handed
  // over two).
  static readonly words: Record<NoteKind, string | undefined> = { tally: undefined, learned: 'Noted', aim: 'Aim',
    offered: 'To take up', amended: 'Aim now', borne: 'Borne out' };
  static readonly labels: Record<NoteKind, string | undefined> = { tally: undefined, learned: 'You know now',
    aim: 'A new aim', offered: 'An aim to take up', amended: 'The aim now', borne: 'As you were told' };
  // An act's notes: what was spent or got, learned (and the leads it gave), the aims taken up and amended, and what
  // was borne out, in that order.
  // Each aim's note with the aim's id, in the order of its words: those taken up and as they stand now are the act's
  // taken, in that order (ActionFeedbackView.aims), those to take up its offeredIds.
  static of(f: { resources: string[]; learned: string[]; leads?: string[]; aims?: string[]; offered?: string[];
    amended?: string[]; borne: string[]; taken?: { id: string; now?: true }[]; offeredIds?: string[] }): Note[] {
    return [...this.as('tally', f.resources), ...this.as('learned', [...f.learned, ...f.leads ?? []]),
      ...this.as('aim', f.aims, this.ids(f.taken, false)), ...this.as('offered', f.offered, f.offeredIds),
      ...this.as('amended', f.amended, this.ids(f.taken, true)), ...this.as('borne', f.borne)];
  }
  private static ids(taken: { id: string; now?: true }[] = [], now: boolean): string[] {
    return taken.filter(t => !!t.now === now).map(t => t.id);
  }
  private static as(kind: NoteKind, xs: string[] = [], ids: string[] = []): Note[] {
    return xs.map((text, i) => ({ kind, text, ...ids[i] ? { aim: ids[i] } : {} }));
  }
  static said(n: Note): string { return Noted.words[n.kind] ? `${Noted.words[n.kind]}: ${n.text}` : n.text; }
  static aim(n: Note): boolean { return n.kind === 'aim' || n.kind === 'amended'; }
  // Drawn as an aim: one taken up or as it stands now, and one to take up (OR-248), whose own label says which.
  static drawn(n: Note): boolean { return this.aim(n) || n.kind === 'offered'; }
  // Learned, or borne out: what the company knows now.
  static known(n: Note): boolean { return n.kind === 'learned' || n.kind === 'borne'; }
}
