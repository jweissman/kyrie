import { News } from '../news';
import type { ReaderApp } from '../reader-app';
import { Explorer } from './explorer';
import { Glyphs } from '../creation/glyphs';
import { Wayfinder } from './wayfinder';
import { AtHand } from './at-hand';
import { Pastime } from './pastime';
import { GlanceStage } from './glance';
import { Guidance } from '../guidance';
import { Signs } from '../../../src/presentation/signs';
import { Pip } from './pip';
import type { Attested } from '../../../src/presentation/attest';
import { Fold, type Leaf } from '../../../src/presentation/fold';
import { LensRows } from './lens-rows';
import { Look } from '../look';
import { WorldStage } from './world-stage';
import { PageFrame } from '../page-frame';
import { Folded } from './folded-rail';
import { LensHeld } from './lens-held';
import { Surfaces } from '../../../src/presentation/surfaces';
import { Act, type Draw } from './act';
import { RailMarks, type RailMark } from '../../../src/frame/rail-marks';
import type { RailLens } from '../../../src/presentation/glance-types';

// How a touch on the rail stands now (amendment 6, the owner's notes of 11 November): lit, by the tone of what it has
// that is new or the aim's; ordinary, with something in it still useful; dim, with nothing new for now (it can still
// be opened, and is lit again when the world changes); or shut, with nothing in it to do, and says why.
// lit: an indicator, made only of the witnesses of the rows the control opens (Attest), never a colour of its own.
type Standing = { lit?: Attested } | { dim: true } | { shut: string } | Record<string, never>;

// The scene's few touches, apart from what is told and what is led with: a small rail of marks at the foot of the
// screen's right side, well inside its edges (the owner: "a tiny rail of icons at the hard bottom right", nothing of
// a web page's bar). Go, Look, Wait and Search open in the scene's own panel (see Explorer); the map and the book are
// their own. Each says in words what it is, to a pointer and to a reader of the page.
export class SceneRail {
  // The rail as the engine lists it (RailMarks, OR-8296; the owner, 12 December: "the Rail is a _mess_ now"): one list,
  // every mark drawn by one component (SceneRail.Drawn): the lenses, then the tools (no way back: OR-8724). Two or more lenses are
  // gathered behind the diamond (OR-1084), folded or unfolded at it; one lens stands alone. Folded, the strip cannot be
  // pressed: the diamond alone is.
  static View({ app, onMap, alone }: { app: ReaderApp; draw?: Draw; onMap?: boolean; alone?: boolean }) {
    const list = SceneRail.list(app, onMap), lenses = RailMarks.folded(list);
    const tools = list.marks.filter(m => m.kind === 'tool');
    const open = list.gathered && Folded.open(app);
    const drawn = (m: RailMark) => <SceneRail.Drawn key={m.part} app={app} mark={m} />;
    return (
      <nav {...PageFrame.slot('rail')} className={`scene-rail${open ? ' unfolded' : ''}${onMap ? ' on-map' : ''}`}
        {...list.gathered ? { 'data-fold': 'folded' } : {}} data-alone={alone || undefined}
        aria-label="The lenses, the compass and your book">
        {list.gathered ? <><div className="lenses-fold" id="lenses-fold" role="group" aria-label="The lenses">
          {lenses.map(drawn)}</div><Folded.Mark app={app} open={open} /></> : lenses.map(drawn)}
        {tools.length > 0 && lenses.length > 0 && <span className="rail-gap" aria-hidden="true" />}
        {tools.map(drawn)}
      </nav>
    );
  }
  // The rail as the engine lists it, the lens the scene holds open said (one lens on at a time: OR-9216).
  static list(app: ReaderApp, onMap?: boolean) {
    return RailMarks.of(app.state.frame, { ...onMap ? { onMap } : {}, open: SceneRail.open(app) });
  }
  // The lens held open over the scene: Go, Look or Wait, else Talk where it was touched on.
  static open(app: ReaderApp): RailLens | undefined {
    return app.state.exploring ?? (app.state.talking ? 'talk' : undefined);
  }
  // Every mark of the rail, by what the engine lists it as (RailMark): one ground, lit only while it is on.
  static Drawn({ app, mark }: { app: ReaderApp; mark: RailMark }) {
    const search = Pastime.search(app), wait = Pastime.wait(app);
    switch (mark.part) {
      case 'person': return <SceneRail.Person app={app} mark={mark} />;
      case 'talk': return <SceneRail.Talk app={app} mark={mark} />;
      case 'look': return <SceneRail.Mark app={app} part="look" mark={mark}
        standing={SceneRail.look(app)} />;
      // Each in its own place whether it can be done or not, shut and saying why when not: the rail's marks had moved
      // under the finger as the Search came and went, and a touch for the Eye opened Go (round 7, both players).
      case 'wait': return <SceneRail.Mark app={app} part="wait" mark={mark}
        standing={wait ? {} : { shut: 'nothing to wait for here' }} />;
      // An attention, never a second place to commit: the glass turns the scene to what can be searched and looked at
      // (the Look lens, where the search leads); "Search here" is done by the one foreground, never from the rail (the
      // owner, 15 November: every act through one of the four).
      case 'search': return <button type="button" className="rail-mark by-glyph"
        {...search ? { 'data-action': 'explore' } : {}}
        disabled={!search} data-names={RailMarks.hover(mark)} aria-label={search ? mark.label : 'Search: nothing here to search'}
        onClick={() => app.explore('look')}><Glyphs.View id={mark.glyph} className="rail-glyph" /></button>;
      case 'compass': return <SceneRail.Compass app={app} mark={mark} />;
      case 'map': return <SceneRail.MapMark app={app} mark={mark} />;
      case 'book': return <button type="button" className="rail-mark" data-action="book" aria-label={mark.label}
        data-names={RailMarks.hover(mark)} onClick={() => app.show(SceneRail.book(app))}>
        <Glyphs.View id={mark.glyph} className="rail-glyph" /><News.Pip app={app} /></button>;
      case 'keep': return <button type="button" className="rail-mark keep-mark" data-action="keep" data-view={mark.view}
        aria-label={mark.label} data-names={RailMarks.hover(mark)} onClick={() => app.show(mark.view ?? 'company')}>
        <Glyphs.View id={mark.glyph} className="rail-glyph" /></button>;
    }
  }
  // Whether who is here is shown: the talk lens on, or someone here who means the company harm (a foe is never put
  // away), and neither Go nor Look open over it.
  static talking(app: ReaderApp): boolean {
    return (!!app.state.talking || WorldStage.present(app).some(x => x.danger && !x.state)) && !app.state.exploring;
  }
  // The talk lens: who is here, the company with them, their likenesses shown or put away; its pip, the tone of the
  // first of those not of the company the place has something with (see WorldStage.seen).
  static Talk({ app, mark }: { app: ReaderApp; mark: RailMark }) {
    // Pressed while it is the one lens on: shown for a danger here only while no other lens is (OR-9216).
    const other = RailMarks.on(SceneRail.list(app));
    const on = SceneRail.talking(app) && (!other || other === 'talk'), people = WorldStage.present(app);
    if (!people.length) { return null; }
    const said = on ? 'Talk: put away who is here' : 'Talk: who is here';
    // No pip on the People mark (CN-07, the owner, 14 November: "Simply having a person nearby need not receive a
    // semantic opportunity color"): what someone here is to the company is the one pip by their own likeness, from
    // the glance's aspects; the mark that shows them is a neutral icon.
    return <button type="button" className={`rail-mark opens-talk${on ? ' pressed' : ''}`}
      data-action="lens" data-part="talk" aria-pressed={on} aria-label={said} data-names={RailMarks.hover(mark)}
      onClick={() => { LensHeld.hold(app, on ? undefined : 'people'); app.setState({ talking: !on, exploring: undefined }); }}>
      {/* Anyone here, a hooded head: not the companion's icon, which promises someone who would join (the owner,
          17 November, FM-05: a companion's icon on the mark whose lens then showed no one who would). */}
      <Glyphs.View id="someone" className="rail-glyph" />
    </button>;
  }
  // The rail where the scene's own panel is not drawn (the map open over it, a thing looked at): the same list, the map's
  // mark pressed on the map and touched back to where the company is (the owner, 11 November: the map had had its own
  // bar of Map and Book across its top).
  static Books({ app, onMap }: { app: ReaderApp; alone?: boolean; onMap?: boolean }) {
    return <SceneRail.View app={app} onMap={onMap} alone />;
  }
  // The person lens (OR-8198; the owner: "'Yourself' I think just becomes the person lens again"), given from the first
  // page of a life: the company's own acts on a page of their own (PlaceAsked.self), pressed while it is shown, and
  // touched again back to the four. Its mark one glyph of its own, always the same (OR-8724: never the calling's); one of
  // the lenses, gathered with them (OR-8296).
  static Person({ app, mark }: { app: ReaderApp; mark: RailMark }) {
    const lit = Fold.mark(mark.leaves ?? [], Guidance.shown(app));
    return <Act.View choice={mark.act!} draw={Act.draw(app)} variant="glyph"
      className={`rail-mark person-mark${mark.on ? ' pressed' : ''}${lit ? ' lit' : ''}`} said={mark.label}
      hover={RailMarks.hover(mark)}>
      <Glyphs.View id={Glyphs.has(mark.glyph) ? mark.glyph : 'someone'} className="rail-glyph" />
      <Pip.View mark={lit} /></Act.View>;
  }
  // The compass (CN-02, CN-03; OR-1880): the ways out of the structure the company is in and between the places within
  // its hex, which is the places lens (Go), never a way into another hex, which is the map's (OR-1242). Its pip the
  // places lens's own (SceneRail.go); shut where no way on from here is open (in the dark of the adit's fall, OR-211:
  // the places lens had come up with nothing in it to press).
  static Compass({ app, mark }: { app: ReaderApp; mark: RailMark }) {
    return <SceneRail.Mark app={app} part="go" mark={mark} also="opens-compass"
      standing={SceneRail.go(app)} />;
  }
  // The world map's one mark (the global crawl, a tool apart from the compass: OR-1880), only once earned (OR-1242):
  // on the map, pressed, back to where the company is; else the map, lit where a journey is the aim's next step.
  // Inside an enclosed place, none: the compass is the way out (RailMarks lists it only where it stands).
  static MapMark({ app, mark: listed }: { app: ReaderApp; mark: RailMark }) {
    const onMap = listed.on, local = onMap ? SceneRail.local(app) : undefined, lit = onMap ? undefined : SceneRail.map(app);
    const mark = onMap ? { className: 'rail-mark pressed', 'data-action': 'back-to-place', 'aria-pressed': true,
      'aria-label': listed.label, 'data-tone': local?.tone, go: () => app.outdoor(false) }
      : { className: `rail-mark${lit ? ' lit' : ''}`, 'data-action': 'mode', 'data-view': 'map',
        'aria-label': listed.label, go: () => app.show('map') };
    const { go, ...attrs } = mark;
    return <button type="button" data-control="map-mark" {...attrs} data-names={RailMarks.hover(listed)} onClick={go}>
      <Glyphs.View id={listed.glyph} className="rail-glyph" />
      {onMap ? <Pip.View mark={local} label={`Where you are: ${local?.words ?? ''}`} /> : <Pip.View mark={lit} />}</button>;
  }
  // Its pip (see Pip): lit, of the tone of what the rows it opens bear (see SceneRail.go), and a companion's icon
  // where one of them is someone who might join; none with nothing; and the whole mark lowered (dim) with nothing new.
  // Never what its rows are not (the owner, 17 November: a companion on Go… and on none of the rows under it).
  // also: a class of its own beside its lens's (the compass's, which is Go's).
  static Mark({ app, part, mark, standing, also }: { app: ReaderApp; part: 'go' | 'look' | 'wait';
    mark: RailMark; standing: Standing; also?: string }) {
    const words = mark.label;
    const shut = 'shut' in standing ? standing.shut : undefined, lit = 'lit' in standing ? standing.lit : undefined;
    const companion = !!lit?.companion;
    const said = shut ? `${words}: ${shut}` : 'dim' in standing ? `${words}: ${Signs.idle} for now`
      : companion ? `${words}: ${Signs.sensed('companionship')}` : words;
    return <button type="button" className={`rail-mark opens-${part}${also ? ` ${also}` : ''}${lit ? ' lit' : ''}`
      + `${'dim' in standing ? ' dim' : ''}`} data-action="explore" data-part={part} aria-haspopup="dialog"
        data-condition={Pip.condition({ idle: 'dim' in standing })} data-tone={lit?.tone} data-companion={companion || undefined}
      aria-expanded={app.state.exploring === part} aria-label={said} disabled={!!shut} data-names={RailMarks.hover(mark)}
      onClick={() => Explorer.open(app, app.state.exploring === part ? undefined : part)}>
      <Glyphs.View id={mark.glyph} className="rail-glyph" />
      {!shut && <Pip.View mark={lit} />}
    </button>;
  }
  // The book's page it opens at: the notes where the journal is earned, else the company, its one page (OR-1244).
  static book(app: ReaderApp): 'journal' | 'company' {
    return Surfaces.has(app.state.frame?.screen, 'the_journal') ? 'journal' : 'company';
  }
  // No way on from here that can be taken: none, or every one refused (the gallery from the adit's fall, unlit).
  static noWayOn(app: ReaderApp): boolean { return Wayfinder.ways(app).every(w => w.c.disabled); }
  // Go: shut with no way from here; lit for the aim's way (where the way is shown) or a way the place leads with; dim where
  // every way goes somewhere left with nothing done and nothing new since.
  static go(app: ReaderApp): Standing {
    const ways = Wayfinder.ways(app), idle = new Set(app.state.frame?.leaf.glance?.idle ?? []);
    if (!ways.length) { return { shut: 'no way on from here' }; }
    // Lit by what the rows it opens bear, as the places lens draws them (LensRows), the first of them by the one
    // precedence: never by a way the lens does not draw (the owner, 18 November: Go… gold, and neither of its two
    // rows, "to the fellside" and "Open the world map", gold; it had been lit from the page's own list of ways).
    const lit = Fold.mark(SceneRail.opened(app, 'places', ways.flatMap(w => Wayfinder.bears(app, w).leaves)),
      Guidance.shown(app));
    if (lit) { return { lit }; }
    return ways.every(w => idle.has(Wayfinder.to(w))) ? { dim: true } : {};
  }
  // Look: shut with nothing at hand to do anything with; lit by what the glance leads with that is at hand (its tone);
  // dim where the place itself has nothing new (left twice, nothing done, nothing since).
  static look(app: ReaderApp): Standing {
    const hand = AtHand.of(app), glance = app.state.frame?.leaf.glance;
    if (!hand.some(h => h.choices.some(c => !c.disabled))) { return { shut: 'nothing here to look at more closely' }; }
    const lit = Fold.mark(SceneRail.opened(app, 'things', hand.flatMap(h => AtHand.leaves(app, h))), Guidance.shown(app));
    if (lit) { return { lit }; }
    return glance?.idle?.includes(app.state.frame!.screen.place.id) ? { dim: true } : {};
  }
  // The leaves of the rows a touch opens, which its mark is the fold of (Fold): the lens's, where the scene draws it as
  // the engine's lens (LensRows); else, in the attend look, each way's or thing's row (without).
  // Look's are the engine's own of its mark (RailMarks.drawn), which the diamond folds too (OR-9215).
  private static opened(app: ReaderApp, lens: 'places' | 'things', without: Leaf[]): Leaf[] {
    if (!SceneRail.lensed(app, lens)) { return without; }
    const frame = app.state.frame, own = lens === 'things' && frame ? RailMarks.drawn(frame, lens) : undefined;
    return own ?? LensRows.marks(app, lens, GlanceStage.choice);
  }
  // Whether a touch opens the engine's lens (else the panel's own list): the strip's tiles over it are marked from it.
  static lensed(app: ReaderApp, lens: 'places' | 'things'): boolean {
    return !!app.state.frame?.leaf.glance?.lenses?.[lens] && !Look.is('attend');
  }
  // Whether one of the ways Go… opens bears someone who might join (see Wayfinder.bears).
  static joins(app: ReaderApp): boolean {
    const go = SceneRail.go(app);
    return 'lit' in go && !!go.lit?.companion;
  }
  // The map, where a journey there is the aim's next step, and the way is shown.
  // Back from the map, the scene it returns to: its pip the tone of what that scene leads with here (its four, less
  // the journeys the map itself is for), never inferred apart from it (the owner's trust contracts, 18 November, C:
  // "Put away the map" had been blank beside a place with something to do).
  static local(app: ReaderApp): Attested | undefined {
    return Fold.mark(app.state.frame?.question?.marks?.local ?? [], Guidance.shown(app));
  }
  // The map's mark: the aim's gold where a journey across the country is its next step (that journey its one leaf).
  static map(app: ReaderApp): Attested | undefined {
    const mark = Fold.mark(app.state.frame?.question?.marks?.map ?? [], Guidance.shown(app));
    return mark?.tone === 'gold' ? mark : undefined;
  }
  static mapLit(app: ReaderApp): boolean { return !!SceneRail.map(app); }
}
