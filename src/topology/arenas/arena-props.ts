import { PropPatterns, type Prop } from 'kyr-cartographer';
import book from '../../../data/generation/prop-patterns.json';
import type { PropTable } from '../prop-book';

// The great statues, instruments and shrines that an arena is given by name. Whoever only plays in one that is laid
// already needs nothing of this.
export class ArenaProps {
  private static readonly patterns = new PropPatterns((book as unknown as PropTable).patterns);
  static of(name: string): Prop { return ArenaProps.patterns.of(name); }
}
