import { mkdirSync } from 'node:fs';
import type { Picture } from 'kyr-cartographer';
import { ArenaSheets } from '../../src/topology/arenas/arena-sheets';
import { Arenas } from '../../src/topology/arenas/arenas';
import { Pictures } from './pictures';

// One arena, or a part of it, painted to be looked at, with what is wrong with it said:
//   bun scripts/arenas/draw.ts <folder> <kind> [points to a square] [key] [left,top,across,down, or -] [cold]
const [out = '.', kind = 'great-hall', unit = '12', key = 'one', part = '-', cold = ''] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const from = performance.now(), arena = Arenas.of(kind, key), sheet = ArenaSheets.of(arena);
console.log(kind, `${Math.round(performance.now() - from)} ms`, ArenaSheets.wrong(arena),
  `${sheet.spawns.length} ways in`,
  `${sheet.spawns.filter(s => s.wide).length} of them wide`);
const box = part !== '-' ? part.split(',').map(Number) as unknown as Picture['box'] : undefined;
await Pictures.write(ArenaSheets.relief(ArenaSheets.plan(arena), Number(unit),
  { ...box && { part: box }, cold: !!cold }).picture(),
  `${out}/${kind}-${key}-${unit}${box ? '-part' : ''}${cold && '-cold'}.png`);
