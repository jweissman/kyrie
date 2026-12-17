interface Linked { id: string; refs?: readonly string[] }

// What an entry names besides itself, under its heads: a creature's traits under "Feats", each still a link to its
// entry (the owner, 24 December: "the section should just be called 'Feats', not 'See also' (but it can still have wiki
// links to the traits)"; OR-9725), and the rest (its kin, the kind it is altered from) under "See also". Every client
// heads them so: the book apart (EncyclopediaHtml) and the book in the frame (BookEntries), by the entries' anchors.
export class BookFeats {
  static readonly feats = 'Feats';
  static readonly also = 'See also';
  // The heads a page's cross-links stand under, which are never its cards.
  static readonly heads: ReadonlySet<string> = new Set([this.feats, this.also]);
  // Under which head an entry's link stands: a creature's trait among its feats, else among what it names besides.
  static head(entry: string, link: string): string {
    return /^species[:-]/.test(entry) && /^trait[:-]/.test(link) ? this.feats : this.also;
  }
  // An entry's links, other than itself, by their heads: its feats first, then the rest; a head with none left out.
  static groups(e: Linked): [string, string[]][] {
    const ids = [...new Set(e.refs ?? [])].filter(id => id !== e.id);
    return [this.feats, this.also].map(h => [h, ids.filter(id => this.head(e.id, id) === h)] as [string, string[]])
      .filter(([, of]) => of.length);
  }
}
