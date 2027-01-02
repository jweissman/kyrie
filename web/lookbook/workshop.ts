import { WalkedWays } from '../reader/walked-ways';

// Every page that is not the game's one page, and every way straight into a part of the game: each is told here and
// reached from the lookbook, and none is given an address of its own besides (the owner, 2 January; DR-784).
// page: the page of its own in the repository that it is, where it is one. at: from the site's root.
export interface Bench { name: string; says: string; at: string; page?: string }
export class Workshop {
  static readonly all: readonly Bench[] = [
    { name: 'The village and the road', at: WalkedWays.village,
      says: 'A commoner’s life, walked: the village, the forest road, the city’s gate and the castle beyond it.' },
    { name: 'The city', at: WalkedWays.city, says: 'The same world, begun by the highborn, within the walls.' },
    { name: 'The castle and the harbour', at: 'arenas/index.html', page: 'web/arenas/index.html',
      says: 'Every floor that can be walked, with nobody’s life about it. The title’s sword comes here.' },
    { name: 'The hall’s fight', at: 'arenas/hall/index.html', page: 'web/arenas/hall/index.html',
      says: 'The gauntlet in the hall of the tree, level after level.' },
    { name: 'What you have', at: 'arenas/pack/index.html', page: 'web/arenas/pack/index.html',
      says: 'A mage’s gear, spells and charms, and the place of each.' },
    { name: 'Beasts and peoples', at: 'arenas/beasts/index.html', page: 'web/arenas/beasts/index.html',
      says: 'Every creature in the round, one at a time.' },
  ];
  // Pages that are not on the site yet, and why (OR-14463).
  static readonly apart: Readonly<Record<string, string>> = {
    'web/arenas/figure/index.html': 'One figure by itself, which nothing builds since the beasts had their page.',
    'web/compositions/index.html': 'Trials of the page from a record of play, by bun scripts/compositions.ts.',
  };
}
