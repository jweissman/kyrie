import '../src/boot/preload';
import { courts, TownCourts } from '../src/topology/city/town-courts';
import type { Quarter } from 'kyr-cartographer';
import { Inventory } from './props/inventory';
import { Plates } from './props/plates';
import { Studies } from './props/studies';
import { Places } from './props/places';

const items = Inventory.all();
const [command, ...terms] = process.argv.slice(2);
if (command === 'html') {
  const page = await Bun.file(new URL('./props/catalog.html', import.meta.url)).text();
  const studies = Studies.arrangements().map(record => ({ record, picture: Plates.room(record) }));
  const data = JSON.stringify({ items, studies, samples: Places.of(items), pictures: Plates.of(items) });
  await Bun.write(Bun.stdout, page.replace('INVENTORY_DATA', () => data.replaceAll('<', '\\u003c')));
} else if (command === 'courts') {
  const keys = Object.keys(courts) as Quarter[];
  console.log(JSON.stringify(keys.map(id => TownCourts.record(id)), null, 2));
} else if (command === 'report') {
  console.log(Places.report(items));
} else if (command === 'json') {
  console.log(JSON.stringify({ items, samples: Places.of(items), studies: Studies.arrangements() }));
} else {
  for (const item of items) {
    const words = [item.id, item.label, item.kind, item.group, item.use, item.subject, item.cycle,
      item.role, item.material, ...item.rooms, ...item.tags, ...item.contexts];
    if ([command, ...terms].every(t => !t || words.join(' ').toLowerCase().includes(t.toLowerCase()))) {
      console.log([item.id, item.use, item.subject, item.source, JSON.stringify(item.value)].join('\t'));
    }
  }
}
