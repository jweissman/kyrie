import { ArenaTiles } from './arena-tiles';

// An arena's sheet and its painting in tiles (ArenaTiles):
//   bun scripts/arenas/tiles.ts <folder> <kind, or a record's file> [key]
const [folder = '.', what = 'great-hall', key = 'one'] = process.argv.slice(2);
await ArenaTiles.write(folder, what, key);
