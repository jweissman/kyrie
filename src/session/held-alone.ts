import type { Expander } from './taking-up';

// A copied game's: what its world held back is taken up as the first game's is, and what happens brings in no story.
export class HeldAlone implements Expander {
  constructor(readonly takeUp: NonNullable<Expander['takeUp']>) {}
  expand(): Promise<void> { return Promise.resolve(); }
}
