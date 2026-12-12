// `kyrie stats`: the corpus's statistics, for an author (the owner, 29 November: "corpus size (and the size of their
// adventure in particular) would be useful enough to be worth living in a proper `bin/kyrie stats`"). In the
// repository's root, or with no adventure named, the whole corpus: its adventures as a table by size, their totals and
// medians, the derived figures, and the game's own first hour as last recorded. Named by its folder or id (or run
// from inside its folder), one adventure beside the corpus's median. Counted from the compiled modules (CorpusWorks),
// nothing played, nothing written but the cache; it never fails for a work that does not compile, which it says.
//   bin/kyrie stats [<adventure folder or id>]
import { existsSync, readdirSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { CorpusCounts, type Texts } from './corpus-counts';
import { CorpusWorks, type Work } from './corpus-works';
import { FirstHourPages } from './first-hour-pages';

type Print = (line: string) => void;
interface Figures { label: string; value: number | null; d: number }
export class StatsTool {
  static readonly usage = 'usage: kyrie stats [<adventure folder or id>]  (the whole corpus with none)';
  // Words a minute read aloud to oneself, for the reading time.
  static readonly pace = 230;
  static async main(args: string[], cwd = process.cwd(), print: Print = console.log): Promise<number> {
    const named = args.find(a => !a.startsWith('--'));
    if (args.includes('--help')) { print(this.usage); return 0; }
    const folder = this.folder(named, cwd);
    if (named && !folder) { print(`kyrie stats: no adventure ${named}`); print(this.usage); return 1; }
    const works = await CorpusWorks.all(line => console.error(line)), counted = works.filter(w => w.counts);
    const one = folder ? works.find(w => w.folder === folder) : undefined;
    if (folder && !one) { print(`kyrie stats: ${folder} is played by no campaign (data/campaigns)`); return 1; }
    (one ? this.adventure(one, counted) : this.corpus(counted, works.length - counted.length)).forEach(l => print(l));
    if (!one) { this.firstHour().forEach(l => print(l)); }
    return 0;
  }
  // The adventure named (a path, or an id: its folder's name or its campaign's), or the one whose folder cwd is in.
  static folder(named: string | undefined, cwd: string): string | undefined {
    const root = CorpusWorks.root, folders = [...CorpusWorks.folders()];
    if (!named) { return this.inside(relative(root, resolve(cwd)), folders); }
    const path = relative(root, resolve(cwd, named));
    if (existsSync(resolve(cwd, named)) && this.inside(path, folders)) { return this.inside(path, folders); }
    return folders.find(([f, w]) => f.split('/')[2] === named || w.campaign === named)?.[0];
  }
  static inside(path: string, folders: [string, unknown][]): string | undefined {
    return folders.find(([f]) => path === f || path.startsWith(`${f}/`))?.[0];
  }
  static corpus(works: Work[], uncompiled: number): string[] {
    const sorted = [...works].sort((a, b) => this.size(b) - this.size(a)), all = this.total(works);
    const situations = this.count('data/situations'), kits = this.count('data/kits');
    return [`The corpus: ${works.length} adventures, ${situations} situations, ${kits} kits`
      + `${uncompiled ? ` (${uncompiled} not compiled, not counted)` : ''}`, ...this.prose(all), '',
    this.cols(['adventure', 'words', 'prose', 'dialogue', 'places', 'people', 'acts', 'topics', 'endings', 'inert',
      'Kyr lines']), ...sorted.map(w => this.cols(this.cells(w))),
    this.cols(['total', ...this.cells({ ...all, id: 'total' }).slice(1)]),
    this.cols(['median', ...this.medians(works)]), '', 'Derived, over the corpus',
    ...this.figures(works).map(f => `  ${f.label.padEnd(56)} ${this.said(f).padStart(10)}`), '',
    'One adventure beside the corpus: bin/kyrie stats <folder or id>.'];
  }
  // The prose and the dialogue, their texts and their words, apart (the owner, 14 December: "make `kyrie stats`
  // display wc of prose including dialogue lines specifically"); the texts held by the world gate to fall toward
  // StatsTool.goal (scripts/quantity, `texts`).
  static readonly goal = 10000;
  // A million words: the corpus's upper limit, and Kyrie's once under it (OR-8602).
  static readonly ceiling = 1000000;
  static prose(all: Pick<Work, 'counts'>): string[] {
    const { prose, dialogue } = all.counts!, texts = prose.lines + dialogue.lines;
    return [`Prose and dialogue: ${this.n(texts)} texts, ${this.n(prose.words + dialogue.words)} words`
      + ` (toward ${this.n(StatsTool.goal)} texts and under ${this.n(StatsTool.ceiling)} words)`,
    `  prose     ${this.n(prose.lines).padStart(8)} texts ${this.n(prose.words).padStart(10)} words`,
    `  dialogue  ${this.n(dialogue.lines).padStart(8)} texts ${this.n(dialogue.words).padStart(10)} words`];
  }
  static adventure(w: Work, works: Work[]): string[] {
    const medians = this.medians(works), heads = ['words', 'prose lines', 'dialogue lines', 'places', 'people', 'acts',
      'topics', 'endings', 'inert', 'Kyr lines'], mine = this.cells(w).slice(1);
    const ours = this.figures([w]), theirs = this.medianFigures(works);
    return [`${w.title} (${w.folder}, played by data/campaigns/${w.campaign}.campaign.json)`, '',
      `  ${''.padEnd(56)}${'this'.padStart(14)}${'corpus median'.padStart(16)}`,
      ...heads.map((h, i) => `  ${h.padEnd(56)}${mine[i]!.padStart(14)}${medians[i]!.padStart(16)}`), '',
      `  ${'derived'.padEnd(56)}${'this'.padStart(14)}${'corpus median'.padStart(16)}`,
      ...ours.map((f, i) => `  ${f.label.padEnd(56)}${this.said(f).padStart(14)}${this.said(theirs[i]!).padStart(16)}`)];
  }
  // A work's row: its words, prose and dialogue lines, its counts, its inert acts and topics, its Kyr.
  static cells(w: Pick<Work, 'id' | 'counts' | 'inert' | 'kyr'>): string[] {
    const c = w.counts!;
    return [w.id, ...[c.prose.words + c.dialogue.words, c.prose.lines, c.dialogue.lines, c.places, c.people, c.acts,
      c.topics, c.endings].map(x => this.n(x)), w.inert ? this.n(w.inert.acts + w.inert.topics) : '—', this.n(w.kyr.lines)];
  }
  static n(x: number): string { return x.toLocaleString('en-GB'); }
  static r(x: number, d = 1): string { return (Number.isFinite(x) ? x : 0).toFixed(d); }
  static size(w: Work): number { return w.counts ? w.counts.prose.words + w.counts.dialogue.words : 0; }
  static total(works: Work[]): Pick<Work, 'counts' | 'inert' | 'kyr'> {
    const z: Texts = { lines: 0, words: 0, sentences: 0, worst: 0 };
    const counts = works.reduce((t, w) => { const c = w.counts!;
      return { places: t.places + c.places, people: t.people + c.people, acts: t.acts + c.acts,
        topics: t.topics + c.topics, endings: t.endings + c.endings, observations: t.observations + c.observations,
        prose: CorpusCounts.sum(t.prose, c.prose), dialogue: CorpusCounts.sum(t.dialogue, c.dialogue),
        repeated: t.repeated + c.repeated }; }, { places: 0, people: 0, acts: 0, topics: 0, endings: 0, observations: 0,
      prose: z, dialogue: z, repeated: 0 });
    return { counts, kyr: { files: works.reduce((n, w) => n + w.kyr.files, 0), lines: works.reduce((n, w) =>
      n + w.kyr.lines, 0) }, inert: { acts: works.reduce((n, w) => n + (w.inert?.acts ?? 0), 0),
      topics: works.reduce((n, w) => n + (w.inert?.topics ?? 0), 0) } };
  }
  static medians(works: Work[]): string[] {
    const rows = works.map(w => this.cells(w).slice(1).map(x => Number(x.replace(/,/g, ''))));
    return (rows[0] ?? []).map((_, i) => Math.round(this.middle(rows.map(r => r[i]!).filter(Number.isFinite)))
      .toLocaleString('en-GB'));
  }
  // The derived figures, over the works given (one, or the corpus whole), each with its decimals (null: no census).
  static figures(works: Work[]): Figures[] {
    const t = this.total(works), c = t.counts!, both = CorpusCounts.sum(c.prose, c.dialogue);
    const inert = t.inert!.acts + t.inert!.topics;
    return [
      { label: 'dialogue to prose, in words', value: c.dialogue.words / c.prose.words, d: 2 },
      { label: 'words of dialogue per person', value: c.dialogue.words / c.people, d: 0 },
      { label: 'acts per place', value: c.acts / c.places, d: 1 },
      { label: 'sentences a page (a text met at once), mean', value: both.sentences / both.lines, d: 1 },
      { label: 'sentences a page, the worst', value: both.worst, d: 0 },
      { label: 'words a sentence, mean', value: both.words / both.sentences, d: 1 },
      { label: `hours to read every text once, at ${this.pace} words a minute`, value: both.words / this.pace / 60,
        d: 1 },
      { label: 'endings per adventure', value: c.endings / works.length, d: 1 },
      { label: 'pointless acts and topics (inert: nothing reads them)', value: inert, d: 0 },
      { label: '  of all its acts and topics (%)', value: 100 * inert / (c.acts + c.topics), d: 1 },
      { label: 'texts said word for word again', value: c.repeated, d: 0 },
      { label: 'private flags standing in for world changes', value: null, d: 0 }];
  }
  // Each figure's median over the works, one adventure's figures standing beside them.
  static medianFigures(works: Work[]): Figures[] {
    const each = works.map(w => this.figures([w]));
    return this.figures(works).map((f, i) => ({ ...f, value: f.value === null ? null
      : this.middle(each.map(e => e[i]!.value).filter((x): x is number => x !== null && Number.isFinite(x))) }));
  }
  static middle(xs: number[]): number {
    const s = [...xs].sort((a, b) => a - b), m = s.length >> 1;
    return s.length ? s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2 : 0;
  }
  static said(f: Figures): string {
    return f.value === null ? 'no census yet' : Number.isFinite(f.value) ? f.value.toLocaleString('en-GB',
      { minimumFractionDigits: f.d, maximumFractionDigits: f.d }) : '—';
  }
  static cols(cells: string[]): string {
    return `${cells[0]!.slice(0, 22).padEnd(22)}${cells.slice(1).map(x => x.padStart(10)).join('')}`;
  }
  static count(dir: string): number {
    try {
      return readdirSync(join(CorpusWorks.root, dir), { withFileTypes: true }).filter(d => d.isDirectory()).length;
    } catch { return 0; }
  }
  // The game's own first hour, as last recorded (never walked here).
  static firstHour(): string[] { return ['', ...FirstHourPages.lines()]; }
}
