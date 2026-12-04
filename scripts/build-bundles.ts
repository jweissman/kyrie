import { AssetCatalog } from '../src/cli/asset-catalog';
import { GenerationStones } from './generation-stones';

GenerationStones.write(process.cwd());
await AssetCatalog.write(process.cwd());
const { LookbookTool } = await import('../src/cli/lookbook');
await LookbookTool.main(['--build-only']);