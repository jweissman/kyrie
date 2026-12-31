// Run with bun scripts/srd-adoption.ts. Each record counts once per row, even with several listed forms.
// The intersections are candidates for a shared rule. A mention alone says nothing about fidelity.
import '../src/boot/preload';
import { DeepBelow } from '../src/world/deep/deep-below';
import { DeepLayouts } from '../src/world/deep/deep-layout';
import { DeepPlans } from '../src/world/deep/deep-plan';
import { DeepPurposes } from '../src/world/deep/deep-purposes';
import { BookOpposition } from '../src/canon/book-opposition';
import { Content } from '../src/content';
import { Effects } from '../src/effects';
import { CreatureFidelity } from '../src/handbook/srd-creature-fidelity';

class Adoption {
  static readonly forms = Object.entries(CreatureFidelity.map).filter(([id]) => BookOpposition.listed(id));
  static readonly paired = new Set(this.forms.map(([, entry]) => entry.srd));
  static readonly records = Object.entries(CreatureFidelity.monsters);
  static readonly night = /^darkvision 60 ft\.$/i;

  private static count(rows: typeof Adoption.records, name: string) {
    return rows.filter(([, m]) => m.specialAttacks.some(a => a.toLowerCase() === name)).length;
  }
  static report() {
    const missing = this.records.filter(([id]) => !this.paired.has(id));
    console.log(`${this.records.length} source monsters, ${this.paired.size} paired, ${missing.length} unpaired`);
    const rows = [this.night, /^low-light vision$/i, /^scent$/i, /^tremorsense/i, /^blindsight/i,
      /^alternate form$/i].map(pattern => {
      const matches = this.records.filter(([, m]) => m.specialQualities.some(q => pattern.test(q)));
      const gap = matches.filter(([id]) => !this.paired.has(id));
      return { quality: pattern.source.replace(/[\\^$]/g, ''), paired: matches.length - gap.length, unpaired: gap.length,
        'no special attacks': gap.filter(([, m]) => !m.specialAttacks.length).length,
        'improved grab': this.count(gap, 'improved grab'), 'spell-like abilities': this.count(gap, 'spell-like abilities'),
        poison: this.count(gap, 'poison') };
    });
    console.log('Attack columns count overlapping subsets of the unpaired records.');
    console.table(rows);
  }
  // Planned rooms only. Reinforcements and the historical opening and den sample have separate denominators.
  static rooms() {
    const rows = new Map(CreatureFidelity.rows().map(row => [row.id, row]));
    const met = new Set<string>(), passing = new Set<string>(), visits = new Map<string, number>();
    const samples = 24;
    let total = 0, mapped = 0, faithful = 0;
    for (const art of DeepPurposes.order) {
      for (let i = 0; i < samples; i++) {
        const key = `adoption${i}:s1_ud:deep`, purpose = DeepBelow.extend(DeepPurposes.of(art)!, key);
        const layout = DeepLayouts.make(purpose, 's1_ud', key);
        const plan = DeepPlans.of({ purpose, layout, key }, { waves: 1, below: true });
        for (const band of plan.bands) {
          if (band.beyond) { continue; }
          total++;
          const match = band.species && rows.get(band.species);
          if (!match) { continue; }
          mapped++;
          met.add(match.srd);
          visits.set(match.id, (visits.get(match.id) ?? 0) + 1);
          if (CreatureFidelity.faithful(match)) { faithful++; passing.add(match.srd); }
        }
      }
    }
    console.log(`${samples} plans per purpose, ${total} starting bands, ${mapped} mapped, ${faithful} passing both grades`);
    console.log(`${met.size} distinct source monsters in those bands, ${passing.size} with a passing form`);
    console.log('Bands by mapped form', Object.fromEntries([...visits].sort()));
  }
  static check(pattern: RegExp, sense: 'darkvision' | 'blindsight') {
    const content = new Content('srd:night');
    const expected = this.forms.filter(([, entry]) => CreatureFidelity.monsters[entry.srd]!.specialQualities
      .some(q => pattern.test(q)));
    const missing = expected.filter(([id]) => !Effects.modifiers(content.creature(id, 'observer', 'goblins', 1))[sense]);
    console.log(`${sense} at rank one, ${expected.length - missing.length}/${expected.length} listed forms`);
    if (missing.length) {
      console.error(`Missing ${sense}`, missing.map(([id]) => id));
      process.exitCode = 1;
    }
  }
}

Adoption.report();
Adoption.check(Adoption.night, 'darkvision');
Adoption.check(/^blindsight/i, 'blindsight');
Adoption.rooms();
