import type { ReaderApp } from '../reader-app';
import type { Choice } from '../../../src/presentation/choice-list';
import type { Screen } from '../../../src/presentation/screen-types';
import type { ZxLine, ZxParts } from './zx-screen';
import type { ZxRow } from './zx-rows';
import { ZxRows } from './zx-rows';
import { MenuModel } from '../../../src/frame/menu-model';
import { JourneyTold } from '../../../src/frame/journey-told';
import { Words } from '../../../src/presentation/words';
import { ZxPages } from './zx-pages';
import { ZxPlay } from './zx-play';
import { Stage } from '../stage/stage';
import { WorldStage } from '../stage/world-stage';
import { MapMenu } from '../map-menu';
import { MapView } from '../map-view';
import { RouteCard } from '../route-card';
import { PlanTold } from '../../../src/frame/plan-told';
import { Guidance } from '../guidance';

// The map in the Spectrum (OR-7813): the owner's report of 5 December, "Spectrum doesn't seem to have a map, since it
// bounced us out to mono's map view". Where the painted page raises the board of the land (the map opened once it is
// earned, the walk of a journey, the wild country itself), the Spectrum draws its own page of it: the places known and
// the way to each, the engine's journeys as rows, and the map put away. Never the other client's page.
// The rows are the painted map's own list of them, every one, a page at a time (MapMenu.all; OR-11912: the scene's
// three nearest had stood here, and under them "Other places you know, on the map", which opened the map it stood on);
// each says, lit, what the painted card says of the way: by where, when it comes there, what it eats and what would go
// wrong (JourneyTold).
export class ZxMap {
  // Whether the painted page would raise the map now, or the plan of the level the company is on.
  static raised(app: ReaderApp): boolean {
    const mode = Stage.mode(app);
    return (app.state.view === 'map' && mode === 'book') || (mode === 'explore' && Stage.overworld(app));
  }
  static parts(app: ReaderApp): ZxParts {
    const frame = app.state.frame!, screen = frame.screen, held = MapMenu.held(app, screen);
    const first = held ? undefined : ZxMap.first(app, screen);
    const all = held ? [] : MapMenu.all(app, screen, { taken: [first?.c.id, first?.c.command] });
    const page = MapMenu.paged(all, MapMenu.four - 1 - (first ? 1 : 0), app.state.mapPage ?? 0);
    const more: ZxRow[] = page.pages > 1 ? [{ id: 'zx-more-places', label: `More places… (${page.at + 1} of ${page.pages})`,
      go: ZxMap.turn.bind(ZxMap, app, page.at + 1) }] : [];
    const rows = [...first ? [ZxMap.row(app, screen, first.c, first)] : [],
      ...page.shown.map(r => ZxMap.row(app, screen, r.c, { minutes: r.minutes,
        tone: ZxRows.tone(MapMenu.marked(r.leaves, Guidance.shown(app)).indicator) })), ...more,
      { id: 'zx-map-away', label: held ? MapMenu.heldAway : 'Put away the map', go: ZxMap.away.bind(ZxMap, app) }];
    return { kind: 'scene', id: `map:${screen.elapsed}:${screen.place.id}:${page.at}`, title: 'The map',
      head: [ZxPages.plain(Words.upper(screen.place.name))], lines: ZxMap.lines(app, screen, all.length > 0 || !!first),
    rows, paged: true, lit: 0, back: ZxMap.away.bind(ZxMap, app),
    ...app.state.pending ? { busy: ZxPlay.busy(app.state.pending.said) } : {} };
  }
  // The place the map was opened at (a row led with across the country, a note's "on the map"), else the followed aim's
  // (ReaderApp.charted).
  private static charted(app: ReaderApp, screen: Screen): string | undefined {
    const c = app.state.charted;
    return screen.region?.land && c?.at === screen.place.id ? c.id : undefined;
  }
  // The row that leads: a journey held, its way on; else the way to the place the map was opened at, which may be no
  // journey of the list's (across the country, or toward it).
  private static first(app: ReaderApp, screen: Screen): { c: Choice; label?: string; minutes?: number } | undefined {
    const onward = WorldStage.onward(app)?.onward, at = ZxMap.charted(app, screen);
    if (onward) { return { c: onward.c, label: `Go on to ${onward.name}` }; }
    const way = at ? MapView.way(screen, at, app.state.frame!.leaf.glance) : undefined;
    const minutes = way?.d?.minutes ?? way?.minutes;
    return way?.go ? { c: way.go, ...minutes ? { minutes } : {} } : undefined;
  }
  // What the page says over them: the plan of a level under ground, a journey stopped here, the place it was opened at
  // where no way there is known, and where the aim followed might be learnt, as the painted map says each.
  private static lines(app: ReaderApp, screen: Screen, known: boolean): ZxLine[] {
    const stopped = JourneyTold.stopped(app.state.frame!.travel), at = ZxMap.charted(app, screen);
    const way = at ? MapView.way(screen, at, app.state.frame!.leaf.glance) : undefined;
    const aim = screen.region?.land ? MapView.unplaced(app, screen) : undefined, plan = PlanTold.lines(screen);
    return [...plan, ...known ? ['The places you know, and the way to each.']
      : plan.length ? [] : ['You know no place beyond here yet.'], ...stopped ? [stopped] : [],
    ...way && !way.go && !way.here ? [`${Words.upper(way.name)}: ${RouteCard.unplanned(screen, at!, way)}`] : [],
    ...aim ? [`Your aim: ${aim.aim.replace(/\.$/, '')}. ${aim.who}`] : []].map(text => ({ text: ZxPages.plain(text) }));
  }
  // A journey's row: its words and its colour, and what is said of the way.
  private static row(app: ReaderApp, screen: Screen, c: Choice, at: { label?: string; minutes?: number;
    tone?: string }): ZxRow {
    const row = ZxPlay.row(app, c, { depths: undefined }), minutes = at.minutes ?? c.minutes ?? 0;
    const d = [...screen.destinations ?? [], ...screen.roads ?? [], ...screen.mapped ?? []]
      .find(x => `travel:${x.id}` === c.command);
    const by = d ? `${Words.upper(MenuModel.by(d))}.` : minutes ? `${Words.upper(Words.span(minutes))}.` : '';
    const say = [row.say, by, minutes ? JourneyTold.line(screen, minutes) : ''].filter(Boolean).join(' ');
    return { ...row, ...at.label ? { label: ZxPages.plain(at.label) } : {}, ...at.tone ? { tone: at.tone } : {},
      ...say ? { say: ZxPages.plain(say) } : {} };
  }
  private static turn(app: ReaderApp, page: number) { app.setState({ mapPage: page }); }
  private static away(app: ReaderApp) {
    if (app.state.outdoors) { app.outdoor(false); } else { app.back(); }
  }
}
