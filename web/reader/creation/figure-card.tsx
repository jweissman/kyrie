import { Typography } from '../../../src/presentation/typography';
import { ComposedRow, type Option, type Told } from './composed-row';
import { Figures } from './figures';

// A choice drawn as its figure (CreationPresent 'figures': the callings, the owner, 28 November, evening: "the four
// characters in gray, selecting brings one forward … simple cards (no borders, just a subtitle with what they are)"):
// the figures stand in a row, each over its name, grey and a little back; the one the hand or the keys are on comes
// forward, white, a step nearer, at its own size (64 px, never drawn larger: the owner, 29 November, "the little class
// icons probably can't sustain more than icon-scale upsizing"; OR-2481). Each is the design system's figure (FigureMark,
// OR-2512): the others at its icon size, 32 px, half the cell; the one come forward whole. It is the engine's card, considered, read and
// taken as every choice of creation is (ComposedRow.useOwn): a press reads it and a hold takes it where the engine says
// so. What the one come forward is, in a short line, is said under the row (FigureCard.Said).
export class FigureCard {
  static View({ option, n, ...told }: Told & { option: Option; n?: number }) {
    const own = ComposedRow.useOwn(option, told);
    return <button type="button" className={`figure-card${told.chosen || told.taken ? ' chosen' : ''}`}
      data-control="figure" data-option={option.id} {...n !== undefined ? { 'data-n': n } : {}} {...own}>
      <span className="figure-stand">{option.figure ? <Figures.View figure={option.figure}
        size={told.lit || told.taken ? 'whole' : 'icon'} className="figure" />
        : <span className="figure figure-blank" aria-hidden="true" />}</span>
      <span className="figure-name">{Typography.curl(option.name)}</span>
    </button>;
  }
  // A choice with no figure among those with one (None of them, beside the black cards) stands in a blank card's frame
  // of the same size, not as bare words beside the faces (an external review of 29 November).
  // The short line of the one come forward (its aside: what the calling is in play), under the row.
  static Said({ option }: { option?: Option }) {
    return <p className="figure-said" data-figure-said={option?.id ?? ''} aria-live="polite">
      {Typography.curl(option?.aside ?? '')}</p>;
  }
}
