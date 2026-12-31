import record from '../../data/paintings/likeness.json';

// Who is painted in the clothes of the rich, and whose they are (OR-13768: a village boy with no trade said of him had
// been a courtier of the Emperor's in black velvet, with an order on his breast). A painting's station says what its
// sitter did, and a banker is of the middling folk as a baker is; what they have on is a mark of its own, made by
// looking (`dress` in data/paintings/seen.json: furs, silk, a jewel, a great ruff). Such a painting is given to
// somebody whose work or name says that they are rich or of the court, and to nobody else.
export class Finery {
  static readonly worn: ReadonlySet<string> = new Set(record.fine);
  private static readonly rich: ReadonlySet<string> = new Set(['merchant', 'banker', 'financier', 'moneylender',
    'shipowner', 'silversmith', 'goldsmith', 'jeweller', 'furrier', 'landowner', 'burgess', 'alderman', 'mayor',
    'governor', 'heiress', 'heir', 'noble', 'nobleman', 'noblewoman', 'aristocrat', 'royalty', 'courtier', 'baron',
    'baroness', 'countess', 'duke', 'duchess', 'king', 'queen', 'prince', 'gentlewoman', 'wealthy', 'rich',
    'art-dealer', 'arms-dealer']);
  private static readonly titled = new RegExp(`^(?:${['sir', 'lady', 'lord', 'dame', 'king', 'queen', 'prince',
    'princess', 'duke', 'duchess', 'count', 'countess', 'baron'].join('|')})\\b`, 'i');
  // courtly: whether a word's own painting is of somebody at court (an ambassador, a magistrate).
  static theirs(name: string | undefined, words: readonly string[], courtly: (word: string) => boolean): boolean {
    return this.titled.test(name ?? '') || words.some(w => this.rich.has(w) || courtly(w));
  }
  // Whether a painting is of one of them, by what its sitter has on or by the station it shows.
  static shown(id: string, station: string | undefined): boolean { return station === 'high' || this.worn.has(id); }
}
