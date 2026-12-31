// The window table's odds by play (OR-2533; the procgen lineage study's lesson from Verdigris: a card set balanced by
// simulated play): many hands of Fog dealt headlessly on the arcana's horizon (test/support/window-table.ts), played
// honestly, carrying each card of the arcana in turn and none; the share won by each, and its shift over none.
//   bun scripts/table-odds.ts [tables] [hands a table]
import '../src/boot/preload';
import { WindowTable } from '../test/support/window-table';

const tables = Number(process.argv[2] ?? 20), each = Number(process.argv[3] ?? 8);
const base = await WindowTable.odds([], tables, each);
console.log(`none           ${(base.share * 100).toFixed(1)}% of ${base.played}`);
for (const card of WindowTable.cards) {
  const o = await WindowTable.odds([card], tables, each);
  const shift = ((o.share - base.share) * 100).toFixed(1);
  console.log(`${card.padEnd(14)} ${(o.share * 100).toFixed(1)}% of ${o.played} (${shift} points; taken ${o.taken})`);
}
