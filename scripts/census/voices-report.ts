// The voice census as a page to read (scripts/census/voices.ts).
import { VoiceFeatures } from './voice-features';
import type { Attribution } from './voice-stats';
import type { Standing, Told, VoicesRead } from './voices';

export class VoicesReport {
  private static pct(share: number): string { return `${(100 * share).toFixed(1)} %`; }
  private static hit(a: Attribution): string {
    return `${this.pct(a.accuracy)} of ${a.trials} (chance ${this.pct(a.chance)})`;
  }

  private static told(title: string, rows: Record<string, Told>): string[] {
    return [title, ...Object.entries(rows).map(([set, t]) =>
      `  ${set.padEnd(26)} among their own module ${this.hit(t.within)}; among strangers ${this.hit(t.strangers)}`), ''];
  }

  private static spreadRow(name: string, cells: number[]): string {
    const [mean, none, ratio, halves, within, halvesWithin] = cells.map(c => c.toFixed(2).padStart(6));
    return `  ${name.padEnd(30)} ${mean} ${none}   ${ratio} ${halves}   ${within} ${halvesWithin}`;
  }

  private static cells(s: VoicesRead['spread'][number]): number[] {
    return [s.mean, s.none, s.ratio, s.halves, s.ratioWithin, s.halvesWithin];
  }

  private static spread(r: VoicesRead): string[] {
    const style = r.spread.slice(0, VoiceFeatures.style.length), words = r.spread.slice(VoiceFeatures.style.length);
    const head = ['mean', 'none', 'ratio', 'halves', 'within', 'halves'].map(h => h.padStart(6));
    return ['(b) Each measure: its mean over the speakers and the share of speakers with none of it; its spread across '
      + 'speakers against its spread within one speaker (ratio; 1.00: none of it is the speaker’s) and the correlation '
      + 'of a speaker’s two halves, over all speakers; then both again within a module',
    `  ${'measure'.padEnd(30)} ${head[0]} ${head[1]}   ${head[2]} ${head[3]}   ${head[4]} ${head[5]}`,
    ...[...style].sort((a, b) => b.ratioWithin - a.ratioWithin).map(s => this.spreadRow(s.feature, this.cells(s))),
    this.spreadRow(`function words, mean of ${words.length}`, [0, 1, 2, 3, 4, 5].map(k =>
      words.reduce((n, s) => n + this.cells(s)[k]!, 0) / Math.max(1, words.length))),
    '  the function words that most tell speakers of one module apart: ' + [...words]
      .sort((a, b) => b.ratioWithin - a.ratioWithin).slice(0, 8).map(s => `${s.feature} ${s.ratioWithin.toFixed(2)}`)
      .join(', '),
    ''];
  }

  private static standing(title: string, rows: Standing[]): string[] {
    return [title, ...rows.flatMap(s => [`  ${s.key} (${s.sentences} sentences${s.manner ? `, ${s.manner}` : ''}; margin `
      + `${s.margin.toFixed(2)})`, ...s.lines.map(l => `      ${l}`)]), ''];
  }

  private static manners(r: VoicesRead): string[] {
    const m = r.manners, names = Object.keys(m.by).sort();
    return [`(d) By Manner, in answers alone: ${m.speakers} speakers with a manner and enough answers (`
      + `${names.map(n => `${n} ${m.by[n]}`).join(', ')})`,
    `  the manner guessed from the others’ style: ${this.hit(m.guess)}, chance being the largest manner’s share`,
    `  measures that differ by manner at p < 0.05: ${m.tests.filter(t => t.p < 0.05).length} of ${m.tests.length} with `
    + `the manners shuffled freely, ${m.tests.filter(t => t.pModule < 0.05).length} shuffled only within a module `
    + `(${(m.tests.length * 0.05).toFixed(1)} expected of no difference at all)`,
    `  ${'measure'.padEnd(30)} ${'F'.padStart(5)} ${'eta²'.padStart(6)} ${'p'.padStart(6)} ${'p(mod)'.padStart(6)}  `
    + names.map(n => n.slice(0, 7).padStart(7)).join(' '),
    ...m.tests.map(t => `  ${t.feature.padEnd(30)} ${t.f.toFixed(2).padStart(5)} ${t.eta.toFixed(3).padStart(6)} `
      + `${t.p.toFixed(3).padStart(6)} ${t.pModule.toFixed(3).padStart(6)}  `
      + names.map(n => (t.means[n] ?? 0).toFixed(2).padStart(7)).join(' ')), ''];
  }

  private static tables(r: VoicesRead): string[] {
    const t = r.tables, sizes = new Map<number, number>();
    for (const l of t.lists) { sizes.set(l.lines, (sizes.get(l.lines) ?? 0) + 1); }
    const byFile = new Map<string, number[]>();
    for (const l of t.lists) { byFile.set(l.file, [...byFile.get(l.file) ?? [], l.lines]); }
    return ['(e) The tables of things said',
      `  ${'voice table'.padEnd(16)} ${'kind'.padEnd(16)} lines spoken cells of-one largest by-manner  told by`,
      ...t.kinds.map(k => `  ${k.table.padEnd(16)} ${k.kind.padEnd(16)} ${String(k.lines).padStart(5)} `
        + `${String(k.spoken).padStart(6)} ${String(k.cells).padStart(5)} ${String(k.single).padStart(6)} `
        + `${String(k.largest).padStart(7)} ${String(k.manner).padStart(9)}  ${k.keys.join(' ')}`),
      `  cells of exactly one line: ${t.kinds.reduce((n, k) => n + k.single, 0)} of `
      + `${t.kinds.reduce((n, k) => n + k.cells, 0)}; kinds no manner varies: ${t.unvoiced.length} of ${t.kinds.length} `
      + `(${t.unvoiced.join(', ')})`,
      `  lists of spoken lines in the tables that feed townsfolk: ${t.lists.length}; by length `
      + [...sizes].sort((a, b) => a[0] - b[0]).map(([n, c]) => `${c} of ${n}`).join(', '),
      ...[...byFile].map(([f, n]) => `      ${f}: ${n.length} lists, of ${n.sort((a, b) => a - b).join(' ')}`),
      `  occupations: ${t.occupations.count}, each with ${[...new Set(Object.values(t.occupations.talk))].sort().join(' or ')}`
      + ` lines of talk; with one: ${t.occupations.oneLine.join(', ') || 'none'}`,
      `  answers worded once for everybody (data/rules): ${t.generic.said.length} with words said, `
      + `${t.generic.told.length} told with none`,
      ...[...t.generic.said, ...t.generic.told].map(g => `      ${g.file}:${g.line} ${g.keyword}: ${g.text.slice(0, 150)}`),
      ''];
  }

  static text(r: VoicesRead): string {
    const s = r.speakers;
    return [`Voice census: ${s.said} speakers say something; ${s.kept} say eight sentences or more (${s.sentences} `
      + `sentences), in ${s.modules} modules; ${s.pooled} stand beside another kept speaker; ${s.firstHour} in the first `
      + `hour; ${s.withManner} with a Manner declared.`, '',
    ...this.told('(a) Blind attribution, every speaker: a half of their lines given to the nearest speaker', r.attribution),
    ...this.told('    the first hour’s speakers (origins, generation)', r.firstHour),
    '    by the amount a speaker says (style and function words)',
    ...r.bands.map(b => `  ${b.band.padEnd(26)} ${String(b.speakers).padStart(4)} speakers; among their own module `
      + `${this.hit(b.within)}; among strangers ${this.hit(b.strangers)}`), '',
    ...this.spread(r),
    ...this.standing('(c) The ten who stand furthest from the others of their module (twenty sentences or more)', r.distinct),
    ...this.standing('    The ten nearest the others of their module', r.alike),
    ...this.manners(r), ...this.tables(r)].join('\n');
  }
}
