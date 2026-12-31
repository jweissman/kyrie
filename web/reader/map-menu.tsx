import type { Screen } from '../../src/presentation/screen-types';
import type { ReaderApp } from './reader-app';
import type { Choice } from '../../src/presentation/choice-list';
import { MapRows, type MapRow } from '../../src/presentation/map-rows';
import { MapView } from './map-view';
import { RouteCard } from './route-card';
import { ChoiceRow, type RowParts } from './stage/choice-row';
import { Words } from '../../src/presentation/words';
import { Typography } from '../../src/presentation/typography';
import { PageFrame } from './page-frame';
import { PlaceFacets } from '../../src/presentation/place-facets';
import { Guidance } from './guidance';
import { Fold, type Leaf } from '../../src/presentation/fold';
import { Doable } from '../../src/presentation/doable';
import { Engaged } from '../../src/presentation/engaged';
import { SceneRail } from './stage/scene-rail';
import { Glyphs } from './creation/glyphs';

// The map's menu (the owner, 15 November: crossing roads belong to the map, not to the scene's four; the map is a focus
// whose menu is drawn as the scene's is): at most four rows, in the one grammar. The chosen place's travel, answering where
// it goes, why (the aim's road, or only what it is) and how long; the nearest roads from here, as many as make four with
// it; and Put away the map, the last row always. Choosing a cell on the map is a presentation gesture; each row commits.
export class MapMenu {
  static readonly four = 4;
  // A journey's mark: the aim's gold where it goes to a place of the followed aim (its leaf: the journey itself, as the
  // glance's following has it, or a step toward that place that the followed aim's route goes by first), else the
  // neutral line.
  static gold(app: ReaderApp, act: string): Pick<RowParts, 'indicator' | 'plain'> {
    // The journey's own, and the place's aim's step beside it, as the frame holds them (MenuMarks.journeys): since a
    // row past the four has its witness, a journey's own (what it is for) had hidden the aim's gold its place carries
    // (follow-offered, 19 November).
    const indicator = Fold.mark(app.state.frame?.question?.marks?.journeys?.[act] ?? [], Guidance.shown(app));
    return indicator?.tone === 'gold' ? { indicator } : { plain: 'neutral' };
  }
  // Put away the map: the tone of what the place it returns to leads with (SceneRail.local), never its own colour.
  static away(app: ReaderApp): Pick<RowParts, 'indicator' | 'plain'> {
    const indicator = SceneRail.local(app);
    return indicator ? { indicator } : { plain: 'neutral' };
  }
  // A road's row as the engine's one row for it makes it (Doable.choice: a journey it offers), or none where refused.
  static made<T extends { c: Choice }>(app: ReaderApp, screen: Screen, r: T): T[] {
    const g = app.state.frame?.leaf?.glance;
    const c = g ? Doable.choice(g, screen, r.c.id, { label: r.c.label, command: r.c.command }) : r.c;
    return c ? [{ ...r, c: { ...r.c, ...c, tone: r.c.tone } }] : [];
  }
  // Put away the map: its one row, held where something on the way stops the company (the map put away first).
  // One gold on the menu (the owner's playtest, 20 November, OR-161: gold on a journey and on Put away the map at once):
  // where a row of the map's is the aim's, putting the map away does not take the scene's gold beside it.
  static readonly heldAway = 'Something is here: put away the map';
  static putAway(app: ReaderApp, put: () => void, held: boolean, gilt = false) {
    const tone = gilt ? { plain: 'neutral' as const } : MapMenu.away(app);
    return <li><ChoiceRow.Button className={`led-act put-away${held ? ' held' : ''}`} data={{ action: 'put-away-map' }}
      onClick={put} {...tone} label={held ? MapMenu.heldAway : 'Put away the map'} /></li>;
  }
  // A place named within a sentence: its own name as it is, an article leading it lowered ("Travel to the way into
  // Tolleth", not "Travel to The way into Tolleth"; the card's title begins with a capital as a heading does).
  static within(name: string): string {
    return Words.upper(name).replace(/^(The|A|An) /, m => m.toLowerCase());
  }
  // What a place viewed from the map's rows is chosen as: the place itself, so that the card plays the engine's row for
  // it (MapView.way); the board rings where it stands (MapView.shown). Chosen as the hex it stands in, the card had
  // set out for that hex (OR-840).
  static viewed(r: MapRow): string { return r.place; }
  // A row's mark: the one colour of what the place is, the fold of its leaves (see PlaceFacets), the aim's gold only
  // where the way is shown.
  static marked(leaves: readonly Leaf[] | undefined, gilded: boolean): Pick<RowParts, 'indicator' | 'plain'> {
    const indicator = Fold.mark(leaves ?? [], gilded);
    return indicator?.tone ? { indicator } : { plain: 'neutral' };
  }
  // The places to set out for from the map: the engine's journeys of the map, ranked by it (MapRows, OR-152), less
  // what the menu draws already (the chosen place's travel, the way on). Every one is reached by a row, a page at a
  // time (see View): the page's own list of three had left a place the engine set out for with no row a key reached.
  static rows(app: ReaderApp, screen: Screen, at: { taken: (string | undefined)[]; chosen?: string }): MapRow[] {
    const g = app.state.frame?.leaf?.glance;
    return g ? MapRows.of(g, screen).filter(r => !at.taken.includes(r.row.does) && !at.taken.includes(r.row.id)
      && r.place !== at.chosen) : [];
  }
  // Of rows in a room of so many, the page shown and how many pages: a room left for the row that turns the page where
  // they do not all fit (as a talk's Something else…).
  static paged<T>(all: T[], room: number, page: number): { shown: T[]; at: number; pages: number } {
    if (all.length <= room) { return { shown: all, at: 0, pages: 1 }; }
    const per = Math.max(1, room - 1), pages = Math.ceil(all.length / per), at = page % pages;
    return { shown: all.slice(at * per, at * per + per), at, pages };
  }
  // Whether something met on the way holds the company, the map put away before anything else (see View).
  static held(app: ReaderApp, screen: Screen, chosen?: string): boolean {
    const travel = app.state.frame?.travel, danger = (app.menu?.scene?.subjects ?? []).some(x => x.danger);
    return (!!travel && !travel.arrived && !chosen && danger) || !!Engaged.threat(screen);
  }
  // The engine's journeys of the map as rows, for a dress that draws them its own way.
  static all(app: ReaderApp, screen: Screen, at: { taken: (string | undefined)[]; chosen?: string }) {
    return MapMenu.rows(app, screen, at).flatMap(r => MapMenu.made(app, screen, { ...r,
      c: { id: r.row.id, label: r.row.label, tone: 'way' as const, command: r.row.does!, minutes: r.minutes } }));
  }
  // onward: a journey stopped here, its way on, first (the hex card had drawn it as a menu of its own, beside this one's
  // road to the same place: the act twice).
  // view: a place chosen on the map (a presentation gesture), where the map can: then each other place is a row that
  // views it, and only the place viewed is travelled to (the owner, 17 November: "View [city]" for a place not focused,
  // "Travel to" the one that is).
  static View({ app, screen, chosen, put, enter, onward, view }: { app: ReaderApp; screen: Screen; chosen?: string;
    put: () => void; enter?: { c: Choice; name: string }; onward?: { c: Choice; name: string };
    view?: (id: string) => void }) {
    // Stopped on the way by something here (a band on the road, a toll, someone met), the map is put away first: its
    // one row says so, red where it means harm (the owner, 17 November: you must put away the map to deal with what
    // has stopped you; red if a violent encounter waits).
    // The page of the map's places shown, kept by the page (the menu holds no state of its own: MapCard draws it).
    const page = app.state.mapPage ?? 0;
    // Only what means harm holds the map: a beast that might join, met on the way, is gone on from as before. Engaged
    // (the engine's: Engaged, OR-163), the map is put away and nothing else, wherever the company is.
    if (MapMenu.held(app, screen, chosen)) {
      return <ol {...PageFrame.slot('menu')} className="led map-menu" aria-label="On the map">
        {MapMenu.putAway(app, put, true)}</ol>;
    }
    const g = app.state.frame?.leaf?.glance;
    const land = screen.region?.land, way = chosen && land ? MapView.way(screen, chosen, g) : undefined, go = way?.go;
    const aimed = !!go && MapMenu.gold(app, go.id).indicator?.tone === 'gold';
    const named = chosen && screen.region ? RouteCard.named(screen.region, chosen, way!).title : undefined;
    const taken = [go?.id, onward?.c.id];
    const gilded = Guidance.shown(app), room = MapMenu.four - 1 - (go ? 1 : 0) - (onward ? 1 : 0) - (enter ? 1 : 0);
    const paged = MapMenu.paged(MapMenu.all(app, screen, { taken, chosen }), room, page);
    const gold = (x: Pick<RowParts, 'indicator' | 'plain'>) => x.indicator?.tone === 'gold';
    const gilt = aimed || (!!onward && gold(MapMenu.gold(app, onward.c.id)))
      || paged.shown.some(r => gold(MapMenu.marked(r.leaves, gilded)));
    return (
      <ol {...PageFrame.slot('menu')} className="led map-menu" aria-label="On the map">
        {/* The way on in the aim's gold where the journey is the followed aim's (PB-14: it had stayed grey). */}
        {onward && <li><ChoiceRow.Button className="led-act go-on" data={{ action: 'go-on' }} act={onward.c.id}
          onClick={() => app.choose(onward.c)} {...MapMenu.gold(app, onward.c.id)}
          label={Typography.curl(`Go on to ${onward.name}`)} /></li>}
        {enter && <li><ChoiceRow.Button className="led-act rc-enter" data={{ action: 'enter', choice: enter.c.id }} act={enter.c.id}
          onClick={() => app.choose(enter.c)} plain="neutral"
          label={Typography.curl(`Enter ${enter.name}`)} /></li>}
        {/* Why it cannot be set out for now, whole, under its words, and nothing for a press to do (OR-13928). */}
        {go && <li><ChoiceRow.Button className={`led-act rc-go${aimed ? ' aimed' : ''}`} shut={!!go.disabled}
          data={{ action: 'set-out', choice: go.id }} act={go.id} onClick={() => app.choose(go)}
          {...go ? MapMenu.gold(app, go.id) : { plain: 'neutral' as const }}
          label={Typography.curl(`Travel to ${MapMenu.within(named ?? go.label)}`)}
          {...go.disabled ? { extra: <span className="why">{Typography.curl(go.disabled)}</span> } : { aside: way?.d || way?.minutes
            ? `${aimed ? 'your aim · ' : ''}${Words.span(way.d?.minutes ?? way.minutes!)}` : 'across the country' }} /></li>}
        {/* Each in the engine's words (MapRows), or, a place chosen on the map, viewing another (a gesture). */}
        {paged.shown.map(r => <li key={r.place}><ChoiceRow.Button className="led-act"
          data={{ action: view && !r.close ? 'map-view' : 'map-road', choice: r.c.id }}
          {...view && !r.close ? {} : { act: r.c.command }}
          onClick={() => (view && !r.close ? view(MapMenu.viewed(r)) : app.choose(r.c))}
          {...MapMenu.marked(r.leaves, gilded)}
          label={<>{Typography.curl(view && !r.close ? `View ${MapMenu.within(r.name)}` : r.c.label)}{PlaceFacets.aspects(r.leaves)
            .includes('companionship') && <Glyphs.View id="companion" className="led-icon" label="someone who might join you" />}</>}
          {...r.minutes ? { aside: Words.span(r.minutes) } : {}} /></li>)}
        {/* The rest a page at a time, every place reached by keys (OR-152). */}
        {paged.pages > 1 && <li><ChoiceRow.Button className="led-act more-places" data={{ action: 'more-places' }}
          onClick={() => app.setState({ mapPage: paged.at + 1 })} plain="neutral" label="More places…"
          aside={`${paged.at + 1} of ${paged.pages}`} /></li>}
        {MapMenu.putAway(app, put, false, gilt)}
      </ol>
    );
  }
}
