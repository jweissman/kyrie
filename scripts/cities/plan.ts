import { CityPlanner, type CityBook } from '../../packages/kyr-cartographer/src/index';
import { Castle } from './castle';

// A city's plan, written from its key: bun scripts/cities/plan.ts <key> <file>.
const [key = 'the first', to = 'city.json'] = process.argv.slice(2);
const book = await Bun.file(new URL('../../data/generation/cities.json', import.meta.url)).json() as CityBook;
const began = performance.now(), city = new CityPlanner(book).plan(key, Castle.given());
await Bun.write(to, JSON.stringify(city));
const counted = Object.entries(city).flatMap(([what, all]) => Array.isArray(all) && what !== 'size' ? [`${what} ${all.length}`] : []);
console.log(`${Math.round(performance.now() - began)} ms, ${counted.join(', ')}`);
const by = new Map<string, number>();
for (const { quarter } of city.buildings) { by.set(quarter, (by.get(quarter) ?? 0) + 1); }
console.log([...by].map(([name, n]) => `${name} ${n}`).join(', '));
