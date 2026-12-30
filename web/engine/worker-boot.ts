import { Kyrie } from '../../src/Kyrie';
import { FantasyLives } from '../../src/campaign/fantasy-lives';
import { HeadDrafts } from '../../src/campaign/head-drafts';
import { Composition } from '../../src/world/compose/composition';
import { ScreenReadings } from '../../src/world/screen-readings';
import { BuiltAtlas } from '../built-atlas';
import { WorkerAbilities } from './worker-abilities';
import { WorkerHeads } from './worker-heads';

// Kyrie booted in the engine's worker before anything is asked of it (engine-worker.ts imports this first): the
// setting and its paintings given; no installation carried (the worker plays one campaign), and no parse store on
// disk (ParseKeep keeps the browser's own). The adventures' heads are those the engine was built with (WorkerHeads),
// and the catalog's abilities as its build lowered them (WorkerAbilities).
HeadDrafts.built = new WorkerHeads();
WorkerAbilities.given();
Kyrie.boot({ realiser: Composition.realiser, readings: ScreenReadings.given, lives: FantasyLives.domain,
  store: false });
BuiltAtlas.given();
