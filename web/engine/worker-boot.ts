import { Kyrie } from '../../src/Kyrie';
import { Composition } from '../../src/world/compose/composition';
import { ScreenReadings } from '../../src/world/screen-readings';

// Kyrie booted in the engine's worker before anything is asked of it (engine-worker.ts imports this first): the
// setting and its paintings given; no installation carried (the worker plays one campaign), and no parse store on
// disk (ParseKeep keeps the browser's own).
Kyrie.boot({ realiser: Composition.realiser, readings: ScreenReadings.given, store: false });
