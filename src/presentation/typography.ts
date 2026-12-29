import { Wikilinks } from 'kyr-lang';

// The page is set as a book is: quotation marks and apostrophes curled the way a compositor would set them (‘ ’ “ ”),
// whatever the author typed. A mark that opens a quotation follows the start of a line, a space, an opening bracket
// or dash, or another opening mark; any other is a closing mark or an apostrophe. A word that has lost its head ('em,
// 'tis, rock 'n' roll, the winter of '86) keeps an apostrophe there: "'em" had become an opening quote (Hessel
// friction 11).
export class Typography {
  private static readonly heads = ['em', '[Tt](?:is|was|were|will|would)', 'til', 'till', 'neath', 'cause', 'cos',
    'gainst', 'bout', 'scuse', 'nuff', 'prentice', 'n', 'un', 'im', 'er', 'ad', 'ave', 'ow', 'ere', 'ead', 'alf', 'appen',
    'ome', 'ope', 'ouse', 'eard'];
  private static readonly elided = new RegExp(`(^|[\\s([{—–“‘])'(?=(?:${Typography.heads.join('|')})\\b)`, 'g');
  // A word set in italics as the author marked it, *so*: the runs of a text, each said plainly or stressed. The page
  // sets a stressed run in italics, and a plain client gives its words alone: "*habit*" had been shown as typed, its
  // stars and all (round 12, B: T24-19). A lone star is no mark, and is left as it is.
  // A wikilink (`[[label|id]]`, resolved as its script was lowered: Wikilinks) is a run of its own, its label and the
  // entry it opens; a plain client gives its label alone.
  static spans(text: string): { text: string; stressed?: true; link?: string }[] {
    if (!Wikilinks.has(text)) { return this.stressed(text); }
    return Wikilinks.spans(text).flatMap<{ text: string; stressed?: true; link?: string }>(s =>
      s.link ? [{ text: s.text, link: s.link }] : this.stressed(s.text));
  }
  private static stressed(text: string): { text: string; stressed?: true }[] {
    const out: { text: string; stressed?: true }[] = [];
    let at = 0;
    for (const m of text.matchAll(Typography.stress)) {
      if (m.index > at) { out.push({ text: text.slice(at, m.index) }); }
      out.push({ text: m[1]!, stressed: true });
      at = m.index + m[0].length;
    }
    if (at < text.length || !out.length) { out.push({ text: text.slice(at) }); }
    return out;
  }
  static plain(text: string): string { return Wikilinks.plain(text).replace(Typography.stress, '$1'); }
  private static readonly stress = /\*([^*\s](?:[^*]*[^*\s])?)\*/g;
  // Never a raw asterisk on a page: where a surface does not set stress apart (spans), the marks are dropped and the
  // word stays (CO-10: "*habit*" in the Story, "*written*" in a companion's talk).
  static curl(text: string): string {
    return Typography.dashed(Typography.plain(text)
      .replace(/(^|[\s([{—–‘])"/g, '$1“').replace(/"/g, '”')
      .replace(Typography.elided, '$1’')
      .replace(/(^|[\s([{—–“])'/g, '$1‘').replace(/'/g, '’'));
  }
  // The same with its links kept, their labels curled with the rest: a told line, which every client draws by its spans
  // or says plain. Curled alone, a line had lost its links before the page drew it (OR-11131).
  static linked(text: string): string {
    const at: string[] = [], held = text.replace(Wikilinks.pattern, (_m, label: string, id?: string) => {
      at.push(id ?? label);
      return `\uE000${label}\uE001`;
    });
    return at.length ? this.curl(held).replace(/\uE000([^\uE001]*)\uE001/g, (_m, label: string) => `[[${label}|${at.shift()!}]]`)
      : this.curl(text);
  }
  // A mark after a dash closes a speech broken off where one is open, and opens one only where none is (OR-7226:
  // "'Forty years she's—' She stops." had been set "‘Forty years she’s—‘ She stops.", and the rest paired wrong).
  // Read by its marks alone, which are few: every line a page or a census curls comes here, and each had been taken
  // apart letter by letter for it (OR-13306).
  private static dashed(text: string): string {
    const open = { '“': false, '‘': false };
    let out = '', from = 0;
    for (const { 0: c, index: i } of text.matchAll(/[“”‘’]/g)) {
      const kind = c === '“' || c === '”' ? '“' : '‘', shut = kind === '“' ? '”' : '’';
      // An unpaired '86 loses the century. A paired '12 coin,' opens speech (OR-10355).
      // Within speech a shortened year must leave the outer quotation open.
      if (c === '‘' && Typography.year(text.slice(i + 1), open[c])) {
        out += text.slice(from, i) + shut; from = i + 1;
        continue;
      }
      // An apostrophe within a word ("she’s") opens and closes nothing.
      if (c === '’' && /[\p{L}\p{N}]$/u.test(text.slice(Math.max(0, i - 2), i))
        && /^[\p{L}\p{N}]/u.test(text.slice(i + 1, i + 3))) { continue; }
      const breaks = c === kind && open[kind] && /[—–]/.test(text.charAt(i - 1));
      if (breaks) { out += text.slice(from, i) + shut; from = i + 1; }
      open[kind] = c === kind && !breaks;
    }
    return from ? out + text.slice(from) : text;
  }
  // Whether what follows a mark is a shortened year's two figures, not the first words of something said.
  private static year(rest: string, open: boolean): boolean {
    return /^[0-9]{2}\b/.test(rest) && (open || !/^[^‘]*’(?![\p{L}\p{N}])/u.test(rest));
  }
}
