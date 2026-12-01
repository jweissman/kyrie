import { Typography } from './typography';

// What the company is sure of (the owner's narratology, 1 December: "some things are 'deep blue', a sure thing";
// OR-4913): a line its watch beats by a wide margin (LocalObservations.noticing), named by the leaf as told
// (Leaf.sure). Every client marks it by this one reading, wherever it tells the line: a small still sign beside the
// words, never on them, in the Atlas's deep blue (its Shade that marks 'sure': the owner, 1 December, "some things
// will be 'deep' blue — a sure thing", the Atlas's fourth mark; OR-4916). The words stay the ink of every line.
export class Sure {
  static readonly sign = '▪';
  // What the Atlas's shade marks (data/rules/atlas.mercy: Shade … marks "sure").
  static readonly marks = 'sure';
  static of(leaf: { sure?: readonly string[] } | undefined, text: string): boolean {
    if (!leaf?.sure?.length) { return false; }
    // A line that holds a sure one (credited to whoever noticed it), or a sentence of one (a glance's budget).
    const line = Typography.plain(text).trim();
    return !!line && leaf.sure.some(s => line.includes(Typography.plain(s)) || Typography.plain(s).includes(line));
  }
}
