// The laboratory (M21's consolidated priority 3): the first town's undertown, rendered from its template
// (data/generation/town/undertown.kyrt) for Lowmouth on its host (test/fixtures/laboratory/host.kyr), written whole to
// test/fixtures/laboratory/lowmouth.kyr, which `bin/kyrie run` and `bin/kyrie play` play as a module alone. The same
// render every time; test/small/laboratory holds the file to it. Regenerate with
//   bun scripts/laboratory.ts [--company 1]
import '../src/boot/preload';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { KyrTemplates } from '../src/world/kyr-template';
import { RegionUndertown } from '../src/world/region-undertown';
import { TownMatters } from '../src/world/town-matters';
import { ModuleSource } from 'kyr-lang';
import type { Settlement } from '../src/world/region-writer';

export class Laboratory {
  static readonly dir = join(import.meta.dir, '../test/fixtures/laboratory');
  static readonly file = join(this.dir, 'lowmouth.kyr');
  static text(company = 1): string {
    // Its merchant keeps no ratsbane (host.kyr), so promises none (RegionUndertown.ratsbane).
    const values = { ...RegionUndertown.values('low', 'Lowmouth', company,
      { merchant: 'low_shop', priest: 'low_chapel', innkeeper: 'low_taproom' }), ratsbane: '',
    ...RegionUndertown.named('laboratory:low:hand') };
    // Its churchyard keeps the raised dead and its quarry the spiders, whose specs it holds (the yard's and the pit's
    // second causes are drawn elsewhere: test/features/world/the-town-frame.pin).
    const sections = KyrTemplates.choose(RegionUndertown.template, 'laboratory:low:undertown', {},
      { yard: 'dead', pit: 'spiders' });
    const host = readFileSync(join(this.dir, 'host.kyr'), 'utf8').split('\n').filter(l => !l.startsWith('//'));
    return ['// Written by scripts/laboratory.ts from test/fixtures/laboratory/host.kyr and',
      '// data/generation/town/undertown.kyrt: edit those, not this.',
      'Module lab "The undercroft at Lowmouth" {', ...host.filter(l => l.trim()),
      // What the matter is, asked of its keeper, merchant and priest, as the town's own are (see TownMatters).
      // (Its Topics values, written as their Kyr: ModuleSource.text.)
      ...ModuleSource.text(TownMatters.lines({ id: 'low', name: 'Lowmouth' } as Settlement)),
      ...sections.flatMap(x => KyrTemplates.fill(x.lines, values)), ...RegionUndertown.notice('low', sections, values),
      '}', ''].join('\n');
  }
  static main() {
    const i = process.argv.indexOf('--company'), company = i >= 0 ? Number(process.argv[i + 1]) : 1;
    writeFileSync(this.file, this.text(company));
    console.error(`wrote ${this.file}`);
  }
}
if (import.meta.main) { Laboratory.main(); }
