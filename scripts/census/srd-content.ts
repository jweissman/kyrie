// A fast sample of the resident room groups in the same 160 plans as small/deep-variety.
// Include companion bands and preserve variations. No credit for reinforcements, a
// possible summon or a different breed. These are authored plans before a life begins.
//   bun scripts/census/srd-content.ts
import '../../src/boot/preload';
import { CreatureFidelity } from '../../src/cli/srd-creature-fidelity';
import { DeepBelow } from '../../src/world/deep/deep-below';
import { DeepLayouts } from '../../src/world/deep/deep-layout';
import { DeepPlans } from '../../src/world/deep/deep-plan';
import { DeepPurposes } from '../../src/world/deep/deep-purposes';
import { ItemPipeline } from './item-pipeline';
import { Canon } from '../../src/canon/canon';

export class SrdContent {
  static rooms() {
    const forms = new Map(CreatureFidelity.rows().map(row => [row.id, row]));
    const plans = DeepPurposes.order.flatMap(art => Array.from({ length: 40 }, (_, n) => {
      const key = `world${n}:s1_ud:deep`, purpose = DeepBelow.extend(DeepPurposes.of(art)!, key);
      return DeepPlans.of({ purpose, layout: DeepLayouts.make(purpose, 's1_ud', key), key }, { waves: 2, below: true });
    }));
    const groups = plans.flatMap(p => p.content.flatMap(c => c.dwellers ? [c.dwellers.group,
      ...c.dwellers.beside ? [c.dwellers.beside.group] : []] : []));
    const kinds = groups.flatMap(g => g.species ? [[g.species, ...g.variations ?? []].join('/')] : []);
    const mapped = kinds.flatMap(k => forms.has(k) ? [forms.get(k)!] : []);
    const passed = mapped.filter(row => row.grades.resolution === 'pass');
    const gaps = new Map<string, number>();
    for (const k of kinds) {
      if (forms.get(k)?.grades.resolution !== 'pass') { gaps.set(k, (gaps.get(k) ?? 0) + 1); }
    }
    return { plans: plans.length, groups: groups.length, species: kinds.length, mapped: mapped.length,
      passed: passed.length, proved: passed.filter(row => row.grades.identity === 'proved').length,
      gaps: [...gaps].sort((a, b) => b[1] - a[1]).map(([id, count]) => ({ id, count, mapped: forms.has(id) })) };
  }

  static items() {
    const rows = ItemPipeline.read().filter(r => Canon.items[r.id]?.source?.srd35);
    return { ...ItemPipeline.counts(rows), unnamed: rows.filter(r => !r.named.length).length,
      unused: rows.filter(r => !r.stages.includes('useful')).map(r => r.id) };
  }
}
if (import.meta.main) {
  console.log(JSON.stringify({ items: SrdContent.items(), rooms: SrdContent.rooms() }, null, 2));
}
