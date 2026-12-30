import { BookOpposition } from '../canon/book-opposition';
import { Counted } from '../counted';
import { Words } from '../presentation/words';
import { TrialBook } from '../ui/trial-book';
import { BookBattle } from './book-battle';
import { HandbookHtml } from './render-html';

// The line an entry ends with where what it is of can be fought (DR-507, OR-12920): four heroes of a level to meet it,
// and the two ways into the fight, each a link to the game's own page at that fight (TrialReader). A creature's forms
// follow it, each by the level its heroes are, its link the same fight watched.
export class EncyclopediaTrials {
  // One tried alone is fought and never watched (TrialBook.onward).
  static href(entry: string, own = BookOpposition.single(entry)): string {
    return TrialBook.address(entry, BookBattle.match(entry).level, own);
  }
  static html(entry: string): string {
    const { level } = BookBattle.match(entry);
    const foe = BookOpposition.foe(entry, (n, noun) => Counted.many(n, noun), level), { said } = foe;
    if (foe.alone) {
      return `<p class="trial"><b>A trial.</b> ${HandbookHtml.esc(TrialBook.opening(foe).replace(/\.$/, ''))}: ${
        this.link(entry, 'fight it yourself', true)}.</p>`;
    }
    const forms = BookBattle.variants(entry).map(v => `${this.link(v.id, `the ${v.title.toLowerCase()}`)} at level ${
      BookBattle.match(v.id).level}`);
    return `<p class="trial"><b>A trial.</b> Four heroes of level ${level} face ${HandbookHtml.esc(said)}: ${
      this.link(entry, 'watch it fought')} or ${this.link(entry, 'fight it yourself', true)}.${
      forms.length ? ` Or watch four meet ${Words.listed(forms)}.` : ''}</p>`;
  }
  private static link(entry: string, words: string, own = false): string {
    return `<a href="../${HandbookHtml.esc(this.href(entry, own))}">${HandbookHtml.esc(words)}</a>`;
  }
  static readonly css = `.trial { clear: both; margin: .7em 0 0; text-indent: 0; }
.trial a { color: var(--ink); text-decoration: underline 1px var(--sepia); text-underline-offset: 3px; }
@media print { .trial { display: none; } }`;
}
