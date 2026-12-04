import { AssetCatalog } from '../src/cli/asset-catalog';
import { GenerationStones } from './generation-stones';
import { PerkReading } from './perk-reading';
import { AtomicFile } from '../src/cli/atomic-file';

GenerationStones.write(process.cwd());
await PerkReading.write(process.cwd());
await AssetCatalog.write(process.cwd());
const { PerkMap } = await import('./perk-map');
await AtomicFile.write(PerkMap.out, `${PerkMap.markdown()}\n`);
const { LookbookTool } = await import('../src/cli/lookbook');
await LookbookTool.main(['--build-only']);
const { HandbookTool } = await import('../src/cli/handbook');
await HandbookTool.main([]);