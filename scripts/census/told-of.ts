import '../../src/boot/preload';
import { readdirSync, readFileSync } from 'node:fs';
import { Traces } from '../../src/cli/traces';
import { KeptRecord } from '../../src/session/kept-record';
import type { Transcript } from '../../src/session/play-session';
import { EngineHost } from '../../web/engine/engine-host';
import { ToldOfPage, type ToldOf } from './told-of-page';

// Whom a page says is here (its people: a beast in a danger's band is the danger's), and where the row that reaches
// them is (DR-500; doc/design/2026-12-27-why-clarity-stays-at-six.md: in thirteen blind plays two in three of them had
// no row among the four, and one in four none on any page). Kept games are played again on the code as it stands, and
// the first page of each place they stood at is read as it is drawn:
// (By ToldOfPage, a page at a time.)
//   bun scripts/census/told-of.ts [--show] [--json] [--steps=<n>] [<a kept game's name, or some of it> …]
export interface Walked extends ToldOf { game: string; pages: number; naming: number; refused: number; turns: string[];
  shown: string[] }
export class ToldOfCensus {
  static readonly kept = 'doc/architecture/mission-22/beta/cold/results';
  static games(like: readonly string[] = []): string[] {
    return readdirSync(this.kept).filter(x => /-v3-\d+$/.test(x) && (!like.length || like.some(l => x.includes(l))))
      .sort();
  }
  // A kept game's first pages, for so many of its steps; a step the code as it stands refuses is passed over.
  static async walk(game: string, most = Infinity): Promise<Walked> {
    const kept = KeptRecord.read(readFileSync(`${this.kept}/${game}/transcript.json`, 'utf8'));
    const s = await Traces.begun(kept), host = new EngineHost(() => undefined);
    const sum: Walked = { game, pages: 0, naming: 0, refused: 0, four: [], named: [], behind: [], none: [], presses: [],
      turns: [], shown: [] };
    for (const [i, step] of kept.steps.slice(0, most).entries()) {
      if (!await this.played(s, step)) { sum.refused++; }
      // A page after the first is not read, and so not drawn.
      if (/^focus:page:[1-9]/.test(step.command)) { continue; }
      const frame = host.adopt(s), page = ToldOfPage.read(frame);
      if (!page) { continue; }
      sum.pages++;
      const all = [...page.four, ...page.named, ...page.behind, ...page.none];
      const turn = frame.question!.place!.lens?.label;
      if (all.length) { sum.naming++; }
      if (turn) { sum.turns.push(turn); }
      for (const k of ['four', 'named', 'behind', 'none'] as const) { sum[k].push(...page[k]); }
      sum.presses.push(...page.presses);
      if (page.behind.length || page.none.length) {
        sum.shown.push(`${i + 1} ${frame.screen.place.id}: ${turn ?? ''} | behind ${page.behind.join(', ') || '-'}`
          + ` | none ${page.none.join(', ') || '-'}`);
      }
    }
    return sum;
  }
  private static async played(s: Awaited<ReturnType<typeof Traces.begun>>, step: Transcript['steps'][number]):
    Promise<boolean> {
    const moves = [...step.combat ?? []];
    try {
      await KeptRecord.play(s, step, () => moves.length ? Promise.resolve(moves.shift()!)
        : Promise.reject(new Error('the kept fight is over')));
      return true;
    } catch { return false; }
  }
  static said(w: Walked): string {
    const n = w.four.length + w.named.length + w.behind.length + w.none.length;
    const mean = w.presses.length ? (w.presses.reduce((a, b) => a + b, 0) / w.presses.length).toFixed(1) : '-';
    return `${w.game}: ${w.pages} pages (${w.naming} say somebody is here, ${w.refused} steps refused); ${n} told of: `
      + `${w.four.length} among the four, ${w.named.length} named on the turn, ${w.behind.length} behind it unnamed, `
      + `${w.none.length} with no row; presses to a row behind the turn ${mean}`;
  }
}
if (import.meta.main) {
  const args = process.argv.slice(2), steps = Number(args.find(a => a.startsWith('--steps='))?.split('=')[1] ?? Infinity);
  const all: Walked[] = [];
  for (const game of ToldOfCensus.games(args.filter(a => !a.startsWith('--')))) {
    const w = await ToldOfCensus.walk(game, steps);
    all.push(w);
    console.log(ToldOfCensus.said(w));
    if (args.includes('--show')) { console.log(w.shown.map(x => `  ${x}`).join('\n')); }
    if (args.includes('--json')) { console.log(JSON.stringify(w)); }
  }
  const sum = all.reduce((a, b) => ({ ...a, pages: a.pages + b.pages, naming: a.naming + b.naming,
    refused: a.refused + b.refused, four: [...a.four, ...b.four], named: [...a.named, ...b.named],
    behind: [...a.behind, ...b.behind], none: [...a.none, ...b.none], presses: [...a.presses, ...b.presses] }));
  console.log(ToldOfCensus.said({ ...sum, game: 'all' }));
  process.exit(0);
}
