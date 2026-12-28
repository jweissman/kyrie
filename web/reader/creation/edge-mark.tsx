import { Pressable } from '../pressable';

// A mark at the edge of creation's page (CreationPages.edges, and the sky's own way back out): its act, and its name
// for a reader. words: the mark is its words, not a glyph. open: what it folds, the rest of a step's page (StepFold,
// OR-13304), stands unfolded or not; drawn then as the one small arrow, which the arrow keys come to as to a row.
export class EdgeMark {
  static View({ id, action, label, words, open, go }: { id: string; action: string; label: string; words?: boolean;
    open?: boolean; go: () => void }) {
    const folds = open !== undefined;
    return <Pressable.View form="mark" className={folds ? 'fold-mark' : `edge-mark ${action}${words ? ' worded' : ''}`}
      data-control="creation-mark" data-action={action} aria-label={label}
      {...folds ? { 'aria-expanded': open, 'data-nav': true } : {}} onClick={go}
      glyph={words || folds ? undefined : id}>
      {folds ? <i aria-hidden="true" /> : words && <span className="edge-word">{label}</span>}</Pressable.View>;
  }
}
