import '../page-boot';
import { BookBattle } from '../../src/handbook/book-battle';

// Only the encyclopedia loads this entry. No connection to the session in the enclosing page.
interface BoutButton extends HTMLButtonElement { tally?: { trials: number; victories: number; down: number } }
class BookBouts {
  private static line(out: HTMLElement, text: string) {
    const p = document.createElement('p');
    p.textContent = text;
    out.append(p);
  }
  private static compare(out: HTMLElement, fields: ReturnType<typeof BookBattle.run>['comparison']) {
    if (!fields.length) { return; }
    const detail = document.createElement('details'), title = document.createElement('summary');
    const different = fields.filter(f => !['exact', 'n/a'].includes(f.verdict));
    title.textContent = 'Compare with the SRD · ' + different.length
      + (different.length === 1 ? ' field differs' : ' fields differ');
    detail.append(title);
    BookBouts.line(detail, 'This opponent first, then the SRD in game units. Hit chances use a common target.');
    for (const f of fields) {
      BookBouts.line(detail, f.name + ' · ' + (f.ours || 'none') + ' / ' + (f.theirs || 'none'));
    }
    out.append(detail);
  }
  static run(button: BoutButton, out: HTMLElement) {
    const prior = button.tally ?? { trials: 0, victories: 0, down: 0 };
    const b = BookBattle.run(button.dataset.bout!, prior.trials + 1);
    const victories = prior.victories + Number(b.outcome === 'fighters'), down = prior.down + b.down;
    button.tally = { trials: b.trial, victories, down };
    button.textContent = 'Fight again with new rolls';
    out.replaceChildren();
    BookBouts.line(out, 'Trial ' + b.trial + ' · ' + b.result + ' · ' + b.down + ' heroes down.');
    BookBouts.line(out, 'Level ' + b.level + ' company. ' + b.reference);
    for (const team of ['fighters', 'goblins']) {
      const roster = b.roster.filter(f => f.team === team).map(f => f.name + ' ' + f.hp + '/' + f.max);
      BookBouts.line(out, (team === 'fighters' ? 'Heroes' : 'Opposition') + ' · ' + roster.join(' · ') + ' HP');
    }
    if (b.trial > 1) {
      BookBouts.line(out, 'Hero victories ' + victories + '/' + b.trial + ' · Heroes down across all fights ' + down);
    }
    BookBouts.compare(out, b.comparison);
    const log = document.createElement('details'), heading = document.createElement('summary');
    heading.textContent = 'Read the fight';
    const exchanges = document.createElement('ol');
    for (const text of b.lines) {
      const item = document.createElement('li');
      item.textContent = text;
      exchanges.append(item);
    }
    log.append(heading, exchanges);
    out.append(log);
  }
}
Object.assign(window, { bookBout: BookBouts.run });
