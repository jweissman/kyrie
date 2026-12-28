import type { Successor } from '../../../src/presentation/glance-types';
import { Typography } from '../../../src/presentation/typography';
import { AimSaid } from '../../../src/presentation/aim-said';

// As an aim followed is seen through, the one thing that pulls next (see Succession, M21's PL-06): said once under
// what came of it, and offered, never followed for the player. The deed's consequence (the yoke, to be hung over the
// drover's hearth at Millholm); a lead not followed, an aim to follow or a way to go. The act that takes it up is one
// of the page's four, the engine's (Pulled), never a button of its own here.
export class NextPull {
  static View({ next }: { next: Successor }) {
    return <p className="next-pull" data-id="next">
      {Typography.curl(AimSaid.pulls(next))}{next.at ? <span className="at">{` · ${next.at}`}</span> : null}</p>;
  }
}
