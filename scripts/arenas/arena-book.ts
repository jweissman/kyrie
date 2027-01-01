import { PropPatterns, type Recipes } from 'kyr-cartographer';
import book from '../../data/generation/prop-patterns.json';
import { Arenas } from '../../src/topology/arenas/arenas';

// Every arena, with the patterns of the great things that stand in them read from where they are kept.
export class ArenaBook {
  static readonly props = new PropPatterns(book.patterns as unknown as Recipes);
  static readonly all = new Arenas(this.props);
}
