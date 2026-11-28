import { Typography } from '../../../src/presentation/typography';
import { ComposedRow, type Option, type Told } from './composed-row';
import { Figures } from './figures';

// A choice drawn as its figure (CreationPresent 'figures': the callings, the owner, 28 November, evening: "the four
// characters in gray, selecting brings one forward … simple cards (no borders, just a subtitle with what they are)"):
// no border and no mark, its small figure beside its name, both grey until the hand or the keys are on it, and then
// white. It is the engine's card, considered, read and taken as every choice of creation is (ComposedRow.useOwn): a
// press reads it and a hold takes it where the engine says so.
export class FigureCard {
  static View({ option, n, ...told }: Told & { option: Option; n?: number }) {
    const own = ComposedRow.useOwn(option, told);
    return <button type="button" className={`figure-card${told.chosen || told.taken ? ' chosen' : ''}`}
      data-control="figure" data-option={option.id} {...n !== undefined ? { 'data-n': n } : {}} {...own}>
      {option.figure && <Figures.View figure={option.figure} />}
      <span className="figure-name">{Typography.curl(option.name)}</span>
    </button>;
  }
}
