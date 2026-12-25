import { join } from 'node:path';
import table from '../data/catalog/implements.json';
import { AtomicFile } from '../src/cli/atomic-file';
import type { ItemKind } from '../src/rules/catalog-schema';

// One table of worked bands and cut wands. Emit ordinary item records so the shops, books, loot and combat
// all read the same effects. The wand casts the spell itself, including its own choice of targets and saves.
export class GenerationImplements {
  static items(): Record<string, ItemKind> {
    const out: Record<string, ItemKind> = {};
    for (const [energy, metal] of Object.entries(table.metals)) {
      for (const [grade, g] of Object.entries(table.grades)) {
        const prefix = grade === 'minor' ? '' : `${grade}_`;
        const title = grade === 'minor' ? '' : `${grade[0]!.toUpperCase()}${grade.slice(1)} `;
        out[`ring_of_${prefix}${energy}_resistance`] = {
          name: `Ring of ${title}${metal.name} Resistance`, category: 'equipment', slot: 'ring',
          description: `A band of ${metal.band}, with ${g.mark} inside.`,
          modifiers: { resist: { [energy]: g.amount } }, value: g.value,
          source: { kyr: true, srd35: `magic-item:ring-of-energy-resistance-${grade}`,
            conversion: 'srd35-westernesse-v1', fidelity: 'adapted',
            notes: `The SRD 3.5 ring turns ${g.amount} points of ${energy} per attack. One ring on each hand. The stronger resistance to a given energy applies.` }
        };
      }
    }
    for (const [spell, wand] of Object.entries(table.wands)) {
      out[`wand_of_${spell}`] = { name: `Wand of ${wand.name}`, category: 'consumable',
        description: wand.wood, use: `Cast ${spell} on ${wand.target}.`, charges: wand.charges, value: wand.value,
        source: { kyr: true, notes: `Westernesse's charged wand of ${wand.name} (data/catalog/implements.json).` } };
    }
    return out;
  }
  static async write(root: string) {
    await AtomicFile.write(join(root, 'data/catalog/items/implements.generated.json'),
      `${JSON.stringify({ items: this.items() }, null, 2)}\n`);
  }
}
