import { AssetCatalog } from '../src/cli/asset-catalog';

await AssetCatalog.write(process.cwd());
const { LookbookTool } = await import('../src/cli/lookbook');
await LookbookTool.main(['--build-only']);