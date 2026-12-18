import { beforeAll, describe, expect, it } from 'bun:test';
import { PlayTool } from '../src/cli/play-tool';
import { Runner, type Offered, type Said } from '../src/cli/runner';
import { AsMeant } from './support/as-meant';
import { GoldenWalk } from './support/golden-walk';
import { RowLines, type RowLine } from './support/row-lines';

// Action labels concise and literal over the warrior's walk (OR-301; the way in: test/small/label-length). Every label
// the engine offers (the four, the rest, every lens and what each row opens) over forty characters, counted by its
// distinct words (the chances said beside them apart), held at its honest baseline and lowered as each is mended.
// And a row's title on one line, on every client (OR-8558; the cheap twin: test/small/row-line): every row each turn's
// question asks (the place's pages, a talk's, every page of every lens, the fight's hand), in the words each client
// draws of it, within the characters its line holds (RowLines.measures: the page at 390 and 1280, the terminal, the
// Spectrum at a desk and on a phone); the page's own proof is the contact sheets' geometry (its wrap breach).
// Out of test/small (the owner, 24 November: no file there over ten seconds): the golden walk whole is about 20 s,
// walked once for both.
const longest = 40;
const rows = (s: Said): Offered[] => {
  const all = [...s.offer.primary, ...s.offer.rest, ...Object.values(s.offer.lenses ?? {}).flat()];
  return [...all, ...all.flatMap(o => o.opens ?? [])];
};
const walked = { long: new Set<string>(), lines: [] as RowLine[] };
beforeAll(async () => {
  const { journey } = await PlayTool.start(PlayTool.parse(GoldenWalk.args()));
  const r = new Runner(journey.session);
  for (const line of GoldenWalk.lines()) {
    for (const o of rows(r.said())) {
      const words = LabelLength.words(o.label);
      if (words.length > longest) { walked.long.add(words); }
    }
    walked.lines.push(...RowLines.lines(journey.session.told?.question));
    await AsMeant.ask(r, line);
  }
  r.said();
  walked.lines.push(...RowLines.lines(journey.session.told?.question));
}, 300000);
describe('an action label on the warrior\'s walk', () => {
  it('is no longer than forty characters on the warrior\'s walk, but for those held at the baseline', () => {
    // The census, for whoever lowers it: bun test test/label-length-walk.test.ts prints the labels over the limit.
    if (walked.long.size > LabelLength.held) { console.log([...walked.long].sort().join('\n')); }
    expect(walked.long.size).toBeLessThanOrEqual(LabelLength.held);
  });
});
describe('a row\'s title on the warrior\'s walk', () => {
  it('holds one line on every client', () => {
    expect(walked.lines.length).toBeGreaterThan(1000);
    const over = RowLines.over(walked.lines);
    // The census, for whoever lowers it: each client's words over its line.
    for (const [client, words] of Object.entries(over)) {
      console.log(`${client}: ${words.length}\n  ${words.join('\n  ')}`);
    }
    const past = Object.entries(over).filter(([c, w]) => w.length > (LabelLength.over[c] ?? 0));
    expect(Object.fromEntries(past)).toEqual({});
  });
});
class LabelLength {
  static readonly held = 57;
  // Each client's words over its line, at their honest count, lowered as each is mended, never raised: the Spectrum on
  // a phone holds thirty characters a row, under the four's thirty-four, and 17 intents of 31 to 34 wrap there
  // (OR-10330); every other client none.
  static readonly over: Record<string, number> = { spectrum390: 17 };
  // A row's words, without what the runner says beside them of its chances (" · an even chance · one try").
  static words(label: string): string { return label.split(' · ')[0]!; }
}
