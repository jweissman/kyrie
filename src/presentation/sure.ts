import { Typography } from './typography';

// What the company is sure of (the owner's narratology, 1 December: "some things are 'deep blue', a sure thing";
// OR-4913): a line its watch beats by a wide margin (LocalObservations.noticing), named by the leaf as told
// (Leaf.sure). Every client marks it by this one reading, wherever it tells the line: a small still sign beside the
// words, in the neutral ink. Its "deep blue" waits on the owner: the Atlas's colour is held to its three marks
// (test/small/colour-grammar, the owner's 26 November), and a fourth is theirs to sanction (OR-4916).
export class Sure {
  static readonly sign = '▪';
  static of(leaf: { sure?: readonly string[] } | undefined, text: string): boolean {
    if (!leaf?.sure?.length) { return false; }
    // A line that holds a sure one (credited to whoever noticed it), or a sentence of one (a glance's budget).
    const line = Typography.plain(text).trim();
    return !!line && leaf.sure.some(s => line.includes(Typography.plain(s)) || Typography.plain(s).includes(line));
  }
}
