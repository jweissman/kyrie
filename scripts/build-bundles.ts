import { AssetCatalog } from '../src/cli/asset-catalog';
import { GenerationStones } from './generation-stones';
import { GenerationFormulas } from './generation-formulas';
import { PerkReading } from './perk-reading';
import { AtomicFile } from '../src/cli/atomic-file';
import { readFile } from 'node:fs/promises';
import type { Encounters } from '../src/cli/srd-encounters';
import { QualityBaseline } from './quality/baseline';
import { QuantityBaseline } from './quantity/baseline';

await GenerationFormulas.write(process.cwd());
GenerationStones.write(process.cwd());
await QualityBaseline.write();
await QuantityBaseline.write();
await PerkReading.write(process.cwd());
await AssetCatalog.write(process.cwd());
const { PerkMap } = await import('./perk-map');
await AtomicFile.write(PerkMap.out, `${PerkMap.markdown()}\n`);
const { LookbookTool } = await import('../src/cli/lookbook');
await LookbookTool.main(['--build-only']);
const { HandbookTool } = await import('../src/cli/handbook');
await HandbookTool.main([]);
await import('./encyclopedia-names');
const { SrdFidelityReport } = await import('../src/cli/srd-fidelity-report');
const encounters = JSON.parse(await readFile('data/sources/srd35/encounters.json', 'utf8')) as Encounters;
await AtomicFile.write('doc/architecture/mission-21/rules/srd-fidelity.md', SrdFidelityReport.markdown(encounters));
const { OrsinoRegistryTool } = await import('../src/cli/orsino-registry');
if (await OrsinoRegistryTool.main(['report'])) { throw new Error('Orsino report failed'); }
if (await OrsinoRegistryTool.main(['inventory'])) { throw new Error('Orsino inventory failed'); }
const { FeatureMap } = await import('./feature-map');
await FeatureMap.run(['--write']);
const { SrdManifest } = await import('./srd-manifest');
if (SrdManifest.main([])) { throw new Error('SRD manifest build failed'); }
const { SrdConditionManifest } = await import('./srd-condition-manifest');
if (SrdConditionManifest.main([])) { throw new Error('SRD condition manifest build failed'); }
const { SrdCreatureManifest } = await import('./srd-creature-manifest');
if (SrdCreatureManifest.main([])) { throw new Error('SRD creature manifest build failed'); }
const { SrdFeatManifest } = await import('./srd-feat-manifest');
if (SrdFeatManifest.main([])) { throw new Error('SRD feat manifest build failed'); }
const { SpecAudit } = await import('./spec-audit');
if (SpecAudit.main([])) { throw new Error('Spec audit build failed'); }
const { MissionExit } = await import('./health/exit');
if (MissionExit.run(true)) { throw new Error('Exit report build failed'); }
const { DocInventory } = await import('./doc-inventory');
const { PaintingReport } = await import('../src/cli/painting-report');
await PaintingReport.write(process.cwd());
await AtomicFile.write(DocInventory.out, DocInventory.render());
