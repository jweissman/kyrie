import type { Entry } from './model';

// An entry's figures as the old manuals set them (the owner, 18 November: "Ancestries need a more SRD-like stat box";
// 25 December: "no common structure to an entry"): one block for every kind of entry, between two rules; its qualities
// as a row of the six where it has them (Entry.abilities), then its facts as lines, each its term in bold capitals
// with its colon and its value run on after it, turned lines hung under the first ("HIT POINTS: 10 + Constitution
// modifier"). Never a second way of setting figures for one kind of entry.
export class StatBlock {
  static readonly six = [['strength', 'STR'], ['dexterity', 'DEX'], ['constitution', 'CON'], ['intelligence', 'INT'],
    ['wisdom', 'WIS'], ['charisma', 'CHA']] as const;
  static html(e: Entry, esc: (s: string) => string): string | undefined {
    if (!e.abilities && !e.facts?.length) { return undefined; }
    const row = e.abilities ? `<div class="six">${this.six.map(([k, short]) => `<div><b>${short}</b><span>${
      this.signed(e.abilities![k] ?? 0)}</span></div>`).join('')}</div>` : '';
    const lines = e.facts?.length ? `<dl class="lines">${e.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt> <dd>${
      esc(v)}</dd></div>`).join('')}</dl>` : '';
    return `<div class="statblock">${row}${lines}</div>`;
  }
  // The qualities as words, for the plain-text book.
  static line(e: Entry): string | undefined {
    return e.abilities ? this.six.map(([k, short]) => `${short} ${this.signed(e.abilities![k] ?? 0)}`).join(' · ') : undefined;
  }
  private static signed(n: number): string { return n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0'; }
  // Its rules in the book's own ruling ink, its terms in the book's ink.
  static css(rule: string): string {
    return `.statblock { margin: .55em 0 .7em; padding: .35em 0 .4em; border-top: 1px solid ${rule};
  border-bottom: 1px solid ${rule}; break-inside: avoid; }
.statblock:last-child { margin-bottom: 0; padding-bottom: 0; border-bottom: 0; }
.statblock .six { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); text-align: center;
  padding-bottom: .3em; margin-bottom: .3em; border-bottom: 1px solid ${rule}; }
.statblock .six b { display: block; font-size: .74em; letter-spacing: .08em; }
.statblock .lines { margin: 0; } .statblock .lines > div { padding-left: 1.3em; text-indent: -1.3em; }
.statblock dt, .statblock dd { display: inline; margin: 0; }
.statblock dt { font-weight: 700; font-size: .74em; letter-spacing: .07em; text-transform: uppercase; }
.statblock dt::after { content: ':'; }`;
  }
}
