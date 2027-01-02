import type { BuildTold } from '../../../src/presentation/build-told';
import { BuildPage, type BuildSaid } from './build-page';

// The pack as it stands before anything is done, told by the engine as the site was built (SiteBuild.pack).
declare const KYRIE_PACK: BuildTold;

// The pack's own script (OR-14294): the page, and the engine in a worker beside it. The page is drawn at once from what
// the engine told as it was built, and what is asked before the worker is ready waits there for it.
class PackMain {
  private static readonly worker = new Worker('pack/pack-rules.js');
  static start(): void {
    const { worker } = this, page = new BuildPage(document.getElementById('pack')!, worker.postMessage.bind(worker));
    page.hears({ told: KYRIE_PACK });
    worker.addEventListener('message', ({ data }: MessageEvent<BuildSaid>) => { page.hears(data); });
    // For whoever measures the page or plays it by script, as the reader's own page has (kyrieMono).
    Object.assign(window, { kyriePack: page });
  }
}
PackMain.start();
