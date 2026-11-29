import { describe, expect, it } from 'bun:test';
import { PlayTool } from '../src/cli/play-tool';
import { Runner, type Offered, type Said } from '../src/cli/runner';
import { AsMeant } from './support/as-meant';
import { GoldenWalk } from './support/golden-walk';

// Action labels concise and literal over the warrior's walk (OR-301; the way in: test/small/label-length). Every label
// the engine offers (the four, the rest, every lens and what each row opens) over forty characters, counted by its
// distinct words (the chances said beside them apart), held at its honest baseline and lowered as each is mended.
// Out of test/small (the owner, 24 November: no file there over ten seconds): the golden walk whole is about 20 s.
const longest = 40;
const rows = (s: Said): Offered[] => {
  const all = [...s.offer.primary, ...s.offer.rest, ...Object.values(s.offer.lenses ?? {}).flat()];
  return [...all, ...all.flatMap(o => o.opens ?? [])];
};
describe('an action label on the warrior\'s walk', () => {
  it('is no longer than forty characters on the warrior\'s walk, but for those held at the baseline', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(GoldenWalk.args()));
    const r = new Runner(journey.session), long = new Set<string>();
    for (const line of GoldenWalk.lines()) {
      for (const o of rows(r.said())) {
        const words = LabelLength.words(o.label);
        if (words.length > longest) { long.add(words); }
      }
      await AsMeant.ask(r, line);
    }
    // The census, for whoever lowers it: bun test test/label-length-walk.test.ts prints the labels over the limit.
    if (long.size > LabelLength.held) { console.log([...long].sort().join('\n')); }
    expect(long.size).toBeLessThanOrEqual(LabelLength.held);
  }, 300000);
});
class LabelLength {
  static readonly held = 57;
  // A row's words, without what the runner says beside them of its chances (" · an even chance · one try").
  static words(label: string): string { return label.split(' · ')[0]!; }
}
