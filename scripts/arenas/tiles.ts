import { ArenaTiles } from './arena-tiles';

// An arena's sheet and its painting in tiles (ArenaTiles):
//   bun scripts/arenas/tiles.ts <folder> <kind, or a record's file> [key] [how many at once]
// By one, where nothing is said; it is run through scripts/machine/heavy.sh as any heavy thing is.
const [folder = '.', what = 'great-hall', key = 'one', most = '1'] = process.argv.slice(2);
await ArenaTiles.write(folder, what, key, Number(most));
