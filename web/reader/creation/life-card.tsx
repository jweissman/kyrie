import type { Portrait } from '../../../src/creation/creation-portrait';
import { Typography } from '../../../src/presentation/typography';
import { Figures } from './figures';

// The life made, as an instrument beside the making (the engine's portrait, OR-2256: the owner's play, 28 November,
// evening, "displaying the information as an instrument on the left"): each fact under its head, the calling with its
// small figure; its name is the page's heading. Read, never pressed: what changes it is the menu's Change something.
export class LifeCard {
  static View({ portrait }: { portrait: Portrait }) {
    return <aside className="creation-entry creation-life" data-region="life" aria-label="Your character">
      <dl>{portrait.facts.map(f => <div key={f.head}><dt>{f.head}</dt>
        <dd>{f.figure && <Figures.View figure={f.figure} size="icon" className="life-figure" />}
          {Typography.curl(f.value)}</dd></div>)}</dl>
    </aside>;
  }
}
