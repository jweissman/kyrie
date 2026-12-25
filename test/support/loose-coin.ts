import hoards from '../../data/generation/deep/hoards.json';

// Coin lying loose in a deep, by any of the names it is told by (data/generation/deep/hoards.json): "coins in the
// floor", "a cracked pot of coins".
export class LooseCoin {
  static readonly names: string[] = [...hoards.hoards, ...hoards.carried].map(h => h[2]!);
  static readonly named = new RegExp(this.names.join('|'), 'i');
}
