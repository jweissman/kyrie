import { Kyrie } from '../src/Kyrie';
import { FantasyLives } from '../src/campaign/fantasy-lives';
import { Composition } from '../src/world/compose/composition';
import { ScreenReadings } from '../src/world/screen-readings';
import { BuiltAtlas } from './built-atlas';

// Kyrie booted in a page before anything is asked of it (each page's entry imports this first: the reader, the
// compositions, the lookbook's specimens): the setting and its paintings given, nothing carried, no store on disk.
Kyrie.boot({ realiser: Composition.realiser, readings: ScreenReadings.given, lives: FantasyLives.domain,
  store: false });
BuiltAtlas.given();
