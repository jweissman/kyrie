import type { ReaderApp } from '../reader-app';
import type { ZxParts } from './zx-screen';
import { MenuModel } from '../../../src/frame/menu-model';
import { Words } from '../../../src/presentation/words';
import { ZxPages } from './zx-pages';
import { ZxPlay } from './zx-play';
import { Stage } from '../stage/stage';

// The map in the Spectrum (OR-7813): the owner's report of 5 December, "Spectrum doesn't seem to have a map, since it
// bounced us out to mono's map view". Where the painted page raises the board of the land (the map opened once it is
// earned, the walk of a journey, the wild country itself), the Spectrum draws its own page of it: the places known and
// the way to each, the engine's journeys (MenuModel.destinations) as rows, and the map put away. Never the other
// client's page.
export class ZxMap {
  // Whether the painted page would raise the map now.
  static raised(app: ReaderApp): boolean {
    return Stage.mapped(app) || (Stage.mode(app) === 'explore' && Stage.overworld(app));
  }
  static parts(app: ReaderApp): ZxParts {
    const frame = app.state.frame!, screen = frame.screen, ways = MenuModel.destinations(screen);
    const rows = ways.map(c => ZxPlay.row(app, c, { depths: undefined }));
    return { kind: 'scene', id: `map:${screen.elapsed}:${screen.place.id}`, head: ['THE MAP',
      ZxPages.plain(Words.upper(screen.place.name))], lines: [{ text: ways.length
      ? 'The places you know, and the way to each.' : 'You know no place beyond here yet.' }],
    rows: [...rows, { id: 'zx-map-away', label: 'Put away the map', go: ZxMap.away.bind(ZxMap, app) }],
    lit: 0, ...app.state.pending ? { busy: ZxPlay.busy(app.state.pending.said) } : {} };
  }
  private static away(app: ReaderApp) {
    if (app.state.outdoors) { app.outdoor(false); } else { app.back(); }
  }
}
