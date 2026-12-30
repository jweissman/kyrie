import type { FloorRow } from '../../src/presentation/floors';
import { Typography } from '../../src/presentation/typography';

// A floor of a dungeon as the engine says it (Floors, OR-13788): which it is and its name, and what the company knows
// of it, each by its label; drawn alike in the aside and among what the company has done. Words alone, in
// the page's own ink: no colour of the Atlas (DR-031), and no place-mark, which is a place's (DR-046).
export class FloorView {
  static View({ floor, words = Typography.curl.bind(Typography) }: { floor: FloorRow; words?: (s: string) => string }) {
    return <section className="floor-told" data-floor={floor.n} aria-label={floor.title}>
      <p className="floor-name">{words(floor.title)}</p>
      <FloorView.Facts floor={floor} words={words} />
    </section>;
  }
  static Facts({ floor, words = Typography.curl.bind(Typography) }: { floor: FloorRow; words?: (s: string) => string }) {
    return <dl className="floor-facts">{floor.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{words(v)}</dd></div>)}</dl>;
  }
}
