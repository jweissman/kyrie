import { Pressable } from '../pressable';
import type { CSSProperties } from 'react';
import type { Choice } from '../../../src/presentation/choice-list';
import type { Screen } from '../../../src/presentation/screen-types';
import type { ReaderApp } from '../reader-app';
import { Typography } from '../../../src/presentation/typography';
import { Words } from '../../../src/presentation/words';
import { Act, type Draw } from './act';
import { GlanceStage } from './glance';
import { Pip } from './pip';
import { Guidance } from '../guidance';
import type { Attested } from '../../../src/presentation/attest';
import { Fold, type Leaf } from '../../../src/presentation/fold';
import { PlaceWays, type WayNode } from '../../../src/frame/place-ways';
import { Signs } from '../../../src/presentation/signs';

// A way as the frame holds it (PlaceWays): what goes by it, where, and its marks, worked out by the engine.
export type Way = WayNode;

// Go…: where you are, where you can go from here, how those places lie, and what choosing one would mean, and nothing
// else (the owner, 5 November, late: the explorer had become a catalogue of everything the place at rest left out;
// the people, things and acts of a place are the scene's and its own focused pages). The ways by how they lie (the
// doors and lanes off this place, the town's other places further off, the ways out), and the one under the pointer
// or the keys said in a few lines beside the list. Nothing done at a way is here: a padlock on a door is looked at
// where it hangs (see AtHand).
// One click goes (the owner's play of 7 November: choosing a destination selected it, and then wanted "Go there" as
// well): a touch or a click on a way goes by it, as Enter does on the one the keys are on; the pointer over it or the
// keys on it say it beside the list first. A way that cannot be gone by says why, and one that asks first (who goes
// first through the black water, what cannot be undone) asks it there. Nothing is chosen for the player: the page had
// led with a way of its own choosing, deeper in, not yet been, and so pointed from the taproom to the bridge-foot and
// back again, and off from the aim the company was following (the evidence sessions of 7 November); only the aim
// followed's way is said unasked, and only it is marked.
export class Wayfinder {
  static View({ app, draw }: { app: ReaderApp; draw: Draw }) {
    const screen = app.state.frame!.screen, ways = Wayfinder.ways(app), town = Wayfinder.town(screen);
    const chosen = Wayfinder.chosen(app, ways);
    const groups = [...new Set(ways.map(w => w.group))];
    return (
      <div className="wayfinder" data-region="wayfinder">
        <header className="wf-where">
          <p className="kicker">You are at</p>
          <h2>{Typography.curl(Words.upper(screen.place.name))}</h2>
          {town && town !== screen.place.name && <p className="in">{Typography.curl(`in ${town}`)}</p>}
          <GlanceStage.Aim app={app} />
        </header>
        <nav className="wf-list" aria-label="Where you can go">
          {groups.map(g => <section key={g} className="wf-group">
            <h3>{Typography.curl(g)}</h3>
            <ul>{ways.filter(w => w.group === g).map(w => <li key={w.c.id}>
              <Wayfinder.Row app={app} draw={draw} way={w} chosen={w.c.id === chosen?.c.id} /></li>)}</ul>
          </section>)}
        </nav>
        {chosen && <Wayfinder.Preview app={app} draw={draw} way={chosen} />}
      </div>
    );
  }
  static readonly idle = 'Nothing new there for now';
  // A way in the list: its glyph, its name, how long; marked only where the aim followed goes by it.
  static Row({ app, draw, way: w, chosen }: { app: ReaderApp; draw: Draw; way: Way; chosen: boolean }) {
    // Dim where it goes somewhere with nothing new to give for now (see Glance's idle), not shut: it can still be taken.
    const dim = w.idle;
    // What the place leads with that goes by this way, in its tone at the row's edge, as the mark on Go… is lit by it
    // (the owner, 12 November: a mark lit, and nothing inside it said which).
    // The aim's gold on the way that is its next step, or, where none is known, on the way it goes by: never on a way
    // on while the step is here (see SceneRail.goes).
    const borne = Wayfinder.bears(app, w), aimed = borne.aimed;
    const tone = aimed ? undefined : Fold.mark(borne.leaves, false)?.tone;
    return <Pressable.Own data-action="way-row" className={`wf-row${chosen ? ' chosen' : ''}${w.c.disabled ? ' shut' : ''}`
      + `${aimed ? ' aimed' : ''}${dim ? ' dim' : ''}${tone ? ` toned tone-${tone}` : ''}`} data-pick={w.c.id} data-act={w.c.id}
      style={tone ? { '--wf-tone': `var(--tone-${tone})` } as CSSProperties : undefined}
      // Dim says what it means, once, where it is: never shut, nor far, but nothing new there for now. data-condition={Pip.condition({ idle: dim })}
      data-pick-index={draw.index.get(w.way.id) ?? draw.index.get(w.c.id) ?? -1} data-holds={w.holds?.join(' ')}
      onMouseEnter={() => Wayfinder.linger(app, w)} onMouseLeave={() => Wayfinder.passed()}
      onFocus={() => Wayfinder.pick(app, w)}
      onClick={() => Wayfinder.go(app, w)}>
      <span className={`glyph whither-${w.whither.toLowerCase()}`} aria-hidden="true">
        {Signs.way(w.whither, !!w.c.disabled)}</span>
      <span className="n">{GlanceStage.short(w.name)}</span>
      <Wayfinder.Marks app={app} way={w} />
      {(w.c.minutes ?? 0) > 5 && <span className="t">{Words.span(w.c.minutes!)}</span>}
    </Pressable.Own>;
  }
  // What a way's own marks say apart from its colour (the owner, 11 November: a grammar of icons and intensity): faint,
  // what the company perceives along it (see Perception), never a thing to be done from here. Going over into the next
  // stretch of country is no glyph (OR-500: the owner read it as an anchor and would have it gone); the way's words
  // say where it goes. Faint is not dim: dim is a way with
  // nothing new for now, faint something sensed off along it.
  static Marks({ way: w }: { app: ReaderApp; way: Way }) {
    const sensed = w.sensed;
    const said = sensed && (sensed.far === 1 ? 'someone who might join you' : 'perhaps someone, farther on');
    // Someone who would join, by the act the place leads with by this way (not perceived: offered).
    const borne = Fold.mark(w.marks.bears, false), joins = !sensed && !!borne?.companion;
    const perceived = Fold.mark(w.marks.perceived, false);
    if (!sensed && !joins) { return <span className="wf-marks" />; }
    return <span className="wf-marks">
      {sensed && <span className="wf-mark sensed">
        <Pip.View mark={perceived} /><span className="said sr-only">{said}</span></span>}
      {joins && <span className="wf-mark joins"><Pip.View mark={borne} /><span className="said sr-only">
        someone who might join you</span></span>}
    </span>;
  }
  // A way touched: gone by, unless it is shut (its reason is said) or asks first who goes (each is a button beside it).
  static go(app: ReaderApp, w: Way) {
    Wayfinder.pick(app, w);
    if (!w.c.disabled && w.goes.length === 1) { app.choose(w.c); }
  }
  // The way chosen, said: where it goes and how, how long, whether you have been, who keeps shop there, whether it is
  // shut and why, what it risks, your aim's if it is; and going.
  static Preview({ app, draw, way: w }: { app: ReaderApp; draw: Draw; way: Way }) {
    const screen = app.state.frame!.screen, c = w.c, to = w.to;
    const how = [Wayfinder.how[w.whither] ?? '', w.exit?.way ? `by ${w.exit.way}` : '',
      (c.minutes ?? 0) > 5 ? Words.span(c.minutes!) : ''].filter(Boolean).join(' · ');
    const keep = Wayfinder.keepers(screen, to), goings = w.goes;
    return (
      <aside className="wf-preview" aria-live="polite" data-way={c.id}>
        {w.aim && <p className={`wf-aim ${w.aim}`}>{w.aim === 'followed' ? 'Your aim' : 'Another aim'}</p>}
        <h3>{Typography.curl(Words.upper(w.name))}</h3>
        {how && <p className="wf-how">{Typography.curl(Words.upper(how))}</p>}
        {w.quarter && <p className="wf-holds">{Typography.curl(Words.upper(Words.listed(w.quarter)))}</p>}
        {Wayfinder.been(screen, w) !== undefined && <p className="wf-been">
          {Wayfinder.been(screen, w) ? 'You have been there.' : 'You have not been there.'}</p>}
        {keep.map(k => <p key={k} className="wf-keeps">{Typography.curl(k)}</p>)}
        {c.disabled && <p className="wf-shut">{Typography.curl(Words.upper(c.disabled))}</p>}
        {(c.marks ?? []).map(m => <p key={m.kind} className={`wf-risk${m.danger ? ` danger-${m.danger}` : ''}`}>
          {Typography.curl(Words.upper(m.said))}</p>)}
        {[...goings, ...w.opens].map(g => <Act.View key={g.id} choice={g} draw={draw} quiet
          className="wf-go">{g === c && goings.length === 1 ? Wayfinder.going(w) : Typography.curl(Words.upper(g.label))}
        </Act.View>)}
      </aside>
    );
  }
  // How a way is gone by, and what opens it where it is shut: the engine's rows for it (PlaceWays).
  static goings(w: Pick<Way, 'goes'>): Choice[] { return w.goes; }
  static opens(_app: ReaderApp, w: Pick<Way, 'opens'>): Choice[] { return w.opens; }
  static readonly how: Record<string, string> = { Up: 'up', Down: 'down', Into: 'in', Out: 'out', Away: 'away from here',
    On: 'on', To: '' };
  // What going is called, by which way it goes.
  private static going(w: Way): string {
    if (!w.exit) { return 'Walk there'; }
    return { Up: 'Go up', Down: 'Go down', Into: 'Go in', Out: 'Go out', Away: 'Set out', On: 'Go on' }[w.whither]
      ?? 'Go there';
  }
  // Who keeps shop at a place, and for what (the town's services, as the engine finds them: see Services).
  private static keepers(screen: Screen, place?: string): string[] {
    const at = (screen.services ?? []).filter(s => s.place.id === place), who = [...new Set(at.map(s => s.who))];
    return who.map(name => `${name}: ${Words.listed(at.filter(s => s.who === name).map(s => s.need.toLowerCase()))}`);
  }
  static town(screen: Screen): string | undefined { return PlaceWays.town(screen); }
  // Every way from here, as the question holds them (PlaceWays: the engine's, joined by no client).
  static ways(app: ReaderApp): Way[] { return app.state.frame?.question?.ways ?? []; }
  // Where a way goes: its exit's place, or the place a walk about the town goes to.
  static to(w: Pick<Way, 'to'>): string { return w.to; }
  // Whether the company has been where a way goes, as the map of what it knows has it; unknown, not said.
  static been(screen: Screen, w: Way): boolean | undefined {
    return w.exit?.visited ?? screen.map.find(p => p.id === w.to)?.visited;
  }
  // Ways of one name told apart by which way each goes (PlaceWays.distinct).
  static distinct(ways: Way[]): Way[] { return PlaceWays.distinct(ways); }
  // The way said beside the list: the one the keys or the pointer last came to, else the aim followed's, else none.
  static chosen(app: ReaderApp, ways: Way[]): Way | undefined {
    const keyed = app.state.keyed ? app.menu.choices[app.state.cursor]?.id : undefined;
    return ways.find(w => w.c.id === keyed) ?? ways.find(w => w.c.id === app.state.hovered) ?? Wayfinder.aimed(ways);
  }
  // The way the aim followed goes by first, where one does (see Glance.aimed); another aim's is not offered unasked.
  // The tone of what the place leads with that goes by a way (its chief aspect, never the aim's: that is Wayfinder.aimed).
  static tone(_app: ReaderApp, w: Way): string | undefined { return Fold.mark(w.marks.led, false)?.tone; }
  // The leaves of what the place leads with that goes by a way (a door's words), its gold the next step's alone.
  static ledLeaves(_app: ReaderApp, w: Way): Leaf[] { return w.marks.led; }
  // What a way's row bears, and all Go… is lit by (the owner, 18 November: Go… gold and with a companion, and no row
  // under it either): the frame's marks of the way (PlaceWays), the aim's gold, what it is led with and whoever is
  // perceived along it.
  static bears(_app: ReaderApp, w: Way): { aimed: boolean; leaves: Leaf[] } {
    return { aimed: w.marks.aimed, leaves: w.marks.bears };
  }
  static mark(app: ReaderApp, w: Way): Attested | undefined {
    return Fold.mark(w.marks.bears, Guidance.shown(app));
  }
  static aimed(ways: Way[]): Way | undefined {
    return ways.filter(w => w.aim === 'followed').sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0))[0];
  }
  // The pointer resting on a way shows it; only passing over one, on the way to the shown way's Go, does not (round 5:
  // the pointer crossed the next column to reach Go there, and the preview had turned to another place).
  private static lingering?: ReturnType<typeof setTimeout>;
  static linger(app: ReaderApp, w: Way) {
    Wayfinder.passed();
    Wayfinder.lingering = setTimeout(() => Wayfinder.pick(app, w), 160);
  }
  static passed() { clearTimeout(Wayfinder.lingering); Wayfinder.lingering = undefined; }
  static pick(app: ReaderApp, w: Way) {
    Wayfinder.passed();
    const i = app.menu.choices.findIndex(c => c.id === w.c.id);
    app.setState({ hovered: w.c.id, keyed: false, cursor: i >= 0 ? i : app.state.cursor });
  }
}
