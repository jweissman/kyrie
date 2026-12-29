// Run with bun scripts/srd-adoption.ts. Each record counts once per row, even with several listed forms.
// The intersections are candidates for a shared rule. A mention alone says nothing about fidelity.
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
