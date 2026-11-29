// A name an entry says of another entry, as a link to it (the owner, 29 November: "related abilities are shown but not
// linked"): each title it names, where it is said in the entry's words, its facts, its rules or its levels, made a link
// to that entry the first time it is said there; an act's name (an ability: a spell, a technique) in italic, as the
// manual sets every act's name.
export interface Named { title: string; href: string; act: boolean }

export class EncyclopediaLinks {
  private readonly done = new Set<string>();
  private readonly by: Map<string, Named>;
  private readonly pattern?: RegExp;
  private constructor(names: Named[], private readonly esc: (s: string) => string) {
    this.by = new Map(names.map(n => [esc(n.title), n]));
    const titles = [...this.by.keys()].filter(t => t.length > 2).sort((a, b) => b.length - a.length)
      .map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    if (titles.length) { this.pattern = new RegExp(`(?<![\\w-])(${titles.join('|')})(?![\\w-])`, 'g'); }
  }
  // A writer of an entry's words: each piece of text escaped, and the first saying of each name in it (across all the
  // pieces the one writer writes) a link. Names are matched whole, the longest first, never inside another word.
  static writer(names: Named[], esc: (s: string) => string): (text: string) => string {
    const w = new EncyclopediaLinks(names, esc);
    return w.say.bind(w);
  }
  private say(text: string): string {
    const said = this.esc(text);
    return this.pattern ? said.replace(this.pattern, m => this.link(m)) : said;
  }
  private link(m: string): string {
    const n = this.by.get(m);
    if (!n || this.done.has(m)) { return m; }
    this.done.add(m);
    return `<a class="named${n.act ? ' act' : ''}" href="${n.href}">${n.act ? `<i>${m}</i>` : m}</a>`;
  }
}
