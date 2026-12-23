import type { HeadsBuilt } from '../../src/campaign/head-drafts';
import heads from '../heads.generated.json';

// The adventures' heads the engine was built with (AssetCatalog.heads, SiteBuild.heads), read by the page's worker: a
// page lowers no adventure and makes no head (OR-9541).
export class WorkerHeads implements HeadsBuilt {
  read(): string { return heads; }
}
