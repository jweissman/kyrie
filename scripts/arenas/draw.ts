import { mkdirSync } from 'node:fs';
import { ArenaSheets } from '../../src/topology/arenas/arena-sheets';
import { GreatHall } from '../../src/topology/arenas/great-hall';
import { Pictures } from './pictures';

const [out = '.', unit = '12', key = 'one', part = ''] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const from = performance.now(), arena = GreatHall.of(key), sheet = ArenaSheets.of(arena), laid = performance.now() - from;
console.log(arena.kind, Math.round(laid), 'ms', ArenaSheets.wrong(arena), sheet.spawns.length, sheet.spawns.filter(s => s.wide).length, JSON.stringify(sheet).length);
await Pictures.write(ArenaSheets.picture(arena, Number(unit), ...part ? [part.split(',').map(Number) as unknown as [number, number, number, number]] : []),
  `${out}/${arena.kind}-${unit}${part ? '-part' : ''}.png`);
