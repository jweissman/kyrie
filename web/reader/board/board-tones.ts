type Tones = Record<string, [string, string]>;
// The colours of the land by its cover, low and high, in each terrain a country may be: one table, read by the board's
// tiles (BoardTiles) and by the map handed over by a link (src/cli/service/country-land.ts).
export class BoardTones {
  private static readonly usual: Tones = { '.': ['#56613a', '#7b7f47'], h: ['#5f5236', '#80704a'],
    f: ['#5b4f4a', '#7a6f57'], p: ['#57544f', '#77736b'], w: ['#1c2c1d', '#4a6436'], ',': ['#323d31', '#56603f'] };
  // A frost country's land by the same covers: the open land tundra, grey-green and pale; the heath frosted; the fells
  // under snow; the peaks' feet rock and snow; the woods' floor snow between the firs; the fens frozen.
  // A desert's: the open land stony waste, the heath dunes of gold sand, the fells red rock, the peaks' mesas darker;
  // the palms' ground green under them; the fens salt pans, pale (OWN-44).
  // And terrains an authored region may say and no generator draws (a sea of islands, a burning isle): volcanic ash and
  // black basalt, red cone and sulphur; jungle's deep greens; a salt flat's white crust and brine;
  // a reef's pale shoals.
  private static readonly own: Record<string, Tones> = {
    frost: { '.': ['#5f6656', '#878d79'], h: ['#6f6c60', '#9d9a8c'], f: ['#a9b0b8', '#dde2e6'], p: ['#8a8d92', '#c6cad0'],
      w: ['#2a3630', '#7d8a86'], ',': ['#53606a', '#8592a0'] },
    desert: { '.': ['#86704e', '#ad9469'], h: ['#b48c55', '#ddb97f'], f: ['#8a5a3b', '#b07a50'], p: ['#744c33', '#a26c4a'],
      w: ['#47502a', '#7d8244'], ',': ['#9a9478', '#cfc8a8'] },
    volcanic: { '.': ['#3a3735', '#58534f'], h: ['#2f2c2b', '#4a4543'], f: ['#1f1d1d', '#3b3736'], p: ['#7a2e1c', '#c4501f'],
      w: ['#262a22', '#49523a'], ',': ['#6b6120', '#b3a336'] },
    jungle: { '.': ['#2f5a2c', '#4f7d3a'], h: ['#3b5230', '#5f7a3e'], f: ['#4a4b3a', '#6d6b4f'], p: ['#575a50', '#7f8272'],
      w: ['#10281a', '#2f5a2c'], ',': ['#25402f', '#46603f'] },
    saltflat: { '.': ['#cfc9b4', '#e9e4d3'], h: ['#c2b79a', '#ddd2b4'], f: ['#a8a291', '#c9c4b2'], p: ['#9a948a', '#c2bdb0'],
      w: ['#7d8a6a', '#a8b38e'], ',': ['#8aa0a8', '#b6c8cc'] },
    reef: { '.': ['#c8b98a', '#e4d9ae'], h: ['#b8a878', '#d6c896'], f: ['#8a9a8e', '#b3c2b6'], p: ['#6e8f8c', '#9ec2bd'],
      w: ['#3f6a52', '#6f9a72'], ',': ['#4f8f95', '#86c2c4'] },
  };
  static of(terrain: string | undefined, cover: string): [string, string] {
    const own = BoardTones.own[terrain ?? ''] ?? BoardTones.usual;
    return own[cover] ?? own['.']!;
  }
}
