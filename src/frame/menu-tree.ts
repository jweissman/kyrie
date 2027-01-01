import type { Choice, Section } from '../presentation/choice-list';
import { SceneModel, type Scene } from '../presentation/scene';
import { Attending } from '../presentation/attending';
import type { Frame } from '../creation/protocol';
import type { Lens, Promoted } from '../presentation/glance-types';
import { Fold, type Leaf } from '../presentation/fold';
import { Attest, type Projected } from '../presentation/attest';
import { MenuModel, type Menu, type Sheets } from './menu-model';
import { TalkQuestion, type Question } from './talk-question';
import { PlaceQuestion } from './place-question';
import { OpeningQuestion } from './opening-question';
import { SceneTold } from './scene-told';
import { RowDepth } from './row-depth';
import { RowDepths } from './row-depths';
import { SheetTree, type Books } from './sheet-tree';
import { ArmedRow } from './armed-row';
import { PlaceWays, type WayNode } from './place-ways';
import { RowFold } from './row-fold';
import { PlaceFacets } from '../presentation/place-facets';
import { PlayerRevision } from '../presentation/player-revision';
import { Costs } from '../costs';
import type { Focus, Conversation } from '../session/focus';
import type { CampaignView } from '../campaign-view';
import { ScreenViews } from '../presentation/screen-views';
import { LensQuestion, type LensAsked } from './lens-question';
import { FightHand } from './fight-hand';
import { type Onward, TalkOnward } from './talk-onward';

// The resting scene's menu, as the frame holds it (OR-1071; the owner, 26 November: "we definitely need to move
// everything to scanning one tree"): the engine works it out once a frame, and every client reads it, never building
// its own from the screen and the glance. Its rows are every row the scene draws, each opener's rows beneath it as
// though every one were open, in the order they are drawn; under says, of a row inside an opener, which opener it is
// inside, so that a fold the player opens shows it and nothing is worked out again (MenuTree.opened). Its marks are the
// leaves each container's mark is the fold of (Fold): the place's own, the way back from the map, the map's, and each
// act the glance leads with, so that the page folds the frame's leaves and composes none (scripts/frame-marks.ts).
export interface MenuNode {
  choices: Choice[]; sections: Section[]; scene: Scene; destinations: Choice[]; around: Choice[];
  overland?: string[]; leads?: Promoted[]; leading?: string[]; said?: [string, string][]; sheets?: Sheets;
  under: Record<string, string>;
  // Every way from here, with what goes by it and its marks (PlaceWays): the page's Go…, its ways lens and its rail
  // read them as they are.
  ways: WayNode[];
  marks: MenuMarks;
  // The pack and each of the company's own page (SheetTree.books, OR-2062), kept with the screen they are of.
  books?: Books;
  // Each lens over the place as the engine asks it (LensQuestion, OR-8098 rule 6), the question's (Question.lenses).
  lenses?: Partial<Record<Lens, LensAsked>>;
}
// What a question is asked of: the frame's screen and its leaf, the journey held and the fight, if any.
export type Told = Pick<Frame, 'screen' | 'leaf'> & Partial<Pick<Frame, 'bound' | 'combat' | 'travel'>>;
// The resting scene's menu as the question holds it (Question.resting), less its marks, its ways and its books, which
// the question holds apart.
export type Resting = Omit<MenuNode, 'marks' | 'ways' | 'books' | 'lenses'>;
// place: what the place leads with, each act by its leaves (PlaceMark, the rail's mark over the scene); local: the
// same, less the journeys across the country (the map's way back to the scene); map: the aim's next step where it is a
// journey across the country, the map's gold; led: each act led with (the glance's, a lens's, the offer's), by id;
// rows: each row of the scene as its own drawer marks it (Look… and a thing's pane: the aim's gold only on the act that
// carries it on); within: each as a row inside an opener marks it (by its own witnesses, an opener by its rows);
// lensed: each lens's rows, by id (the lens, the rail's mark over it, a tile, a row gathered by focus); replies: each
// thing to say to someone here, as the talk drawer marks it (itself, or what it opens), a reply asked again bearing
// nothing (the page lets go of those the player has asked: TalkStage).
export interface MenuMarks {
  place: Leaf[]; local: Leaf[]; map: Leaf[]; led: Record<string, Leaf[]>; rows: Record<string, Leaf[]>;
  within: Record<string, Leaf[]>; lensed: Partial<Record<Lens, Record<string, Leaf[]>>>;
  replies: Record<string, Leaf[]>;
  // places: each place named beside a way from here, by its id, as what is perceived of its area along the way there
  // (its place-mark, OR-1248); the place the company stands in is place's own.
  places?: Record<string, Leaf[]>;
  // journeys: each journey the map can set out on that bears the followed aim, by its id (its own witness, and the
  // aim's steps toward its place: PlaceFacets), the map's gold on its row (MapMenu.gold); one without it is plain.
  journeys?: Record<string, Leaf[]>;
}

export class MenuTree {
  // A frame with its question asked from a focus (the place, unless another is said), as a spec, a census or a client
  // with no session reads it (OR-2803: the frame carries the question alone, no menu of its own).
  static framed<F extends Told>(frame: F, focus: Focus = { kind: 'place' }): F & { question: Question } {
    return { ...frame, question: this.question(frame, focus) };
  }
  // The menu of what it is worked out from (the screen, the glance and the journey held), worked out once for each and
  // read by every client through the question (OR-2060, OR-2803): the screen a reading of the player's revision
  // (ScreenModel.build), it is the revision's, kept with its screen across a question changed alone (a page turned,
  // someone turned to), since none of it turns on the question. Never changed by a reader.
  private static readonly trees = new WeakMap<object, Map<unknown, Map<string, MenuNode>>>();
  static kept(frame: Told): MenuNode {
    if (!PlayerRevision.keeping) { return this.of(frame); }
    const by = this.trees.get(frame.screen) ?? new Map<unknown, Map<string, MenuNode>>();
    this.trees.set(frame.screen, by);
    const of = by.get(frame.leaf.glance) ?? new Map<string, MenuNode>(), bound = JSON.stringify(frame.bound ?? null);
    by.set(frame.leaf.glance, of);
    if (!of.has(bound)) { of.set(bound, Costs.time('menu', () => this.of(frame))); }
    return of.get(bound)!;
  }
  // The question asked from the session's focus (OR-1451): while it is a talk, the talk's menu, built once here over
  // the frame for every client (TalkQuestion). Its rows come from the player's immutable kept rows, never a fresh
  // PlayerFrame rebuild for this question.
  // At the place, its own question, the four and the rest a page at a time (PlaceQuestion, OR-1490).
  // In a fight, its hand (SheetTree.fight, OR-2062), whatever the focus, and nothing of the focus's own pages over it
  // (OR-6400: a fight begun by an answer on the opening's road had still asked the opening, every client drew its page
  // and never the fight, and the act hung on the fight's controller, every press after it refused). The focus is kept,
  // and asked again once the fight is over (its last frame, the outcome told, asks it: the page goes on from there).
  // rest: false, the question asked without the resting scene's menu (the runner's talk: Runner.asking).
  static question(frame: Told & { rest?: false }, focus: Focus, conversation?: Conversation, campaign?: CampaignView):
    Question {
    const menu = frame.rest === false ? undefined : this.kept(frame);
    const fighting = frame.combat && !frame.combat.outcome;
    const focused = fighting ? { focus } : this.ofFocus(frame, menu, { focus, conversation, campaign });
    // The resting scene's menu, its marks, its ways and its books, whatever the focus (OR-2803): read from the
    // question by every client.
    const views = ScreenViews.drawing(focus);
    const question = { ...menu ? { ...focused, ...this.rested(menu) } : focused, ...views.length ? { views } : {} };
    const fight = frame.combat && SheetTree.fight(frame.combat);
    const asked = !fight ? question
      : { ...question, fight, hand: FightHand.of(fight.sections, !!frame.combat?.threshold, !!frame.combat?.time) };
    // The grave act chosen once, where it is still offered (OR-2802).
    const armed = ArmedRow.of(focus.armed, asked);
    return armed ? { ...asked, armed, ...asked.told ? { told: SceneTold.asking(asked.told, armed) } : {} } : asked;
  }
  // The way on from a talk, in the words its row has at the place, on one line.
  private static onward(frame: Told, { kept, campaign }: { kept?: MenuNode | undefined;
    campaign?: CampaignView | undefined }, who: string): Onward | undefined {
    const menu = kept ?? this.kept(frame), on = TalkOnward.of(frame, menu, who, campaign);
    if (!on) { return undefined; }
    const { rows, depths } = RowDepths.placed(frame, on.place, this.opened(menu, []));
    const row = rows.find(r => r.id === on.row)!, depth = depths?.[row.id];
    const label = depth ? RowDepth.line(depth, false) : row.label;
    return { row: { ...row, label }, leaves: on.place.marks[row.id] ?? [] };
  }
  private static rested(menu: MenuNode): Pick<Question, 'marks' | 'ways' | 'resting' | 'books'> {
    const { marks, ways, books, ...kept } = menu, resting: Resting = { ...kept };
    delete (resting as MenuNode).lenses;
    return { marks, ways, resting, ...books ? { books } : {} };
  }
  private static ofFocus(frame: Told, menu: MenuNode | undefined,
    { focus, conversation, campaign }: { focus: Focus; conversation?: Conversation; campaign?: CampaignView }):
    Question {
    if (focus.kind === 'opening') { return { focus, opening: OpeningQuestion.of(focus) }; }
    const asked = TalkQuestion.of(frame, focus, { conversation, campaign,
      onward: this.onward.bind(this, frame, { kept: menu, campaign }) });
    // Each row with its three depths (OR-2223: RowDepths), for every client alike; at the place, what a speaker still
    // owes (OR-2103) asked after the four.
    if (asked.focus.kind !== 'place') { return asked.talk ? { ...asked, talk: RowDepths.talked(asked.talk, frame) } : asked; }
    const on = asked.focus.page ?? 0;
    // What the scene tells, in order (OR-2413: SceneTold), for every client alike; asked of a fight's last frame too,
    // which the page goes on from (OR-9892, OR-9932: the toll-silver's coin, Morrow's yield, his riders' going and Aled
    // staying by his mill had been told nowhere after Go on), never of a fight still under way.
    const told = menu && !(frame.combat && !frame.combat.outcome)
      ? { told: SceneTold.of({ ...frame, subjects: menu.scene.subjects }, asked.focus) } : {};
    // Only a settled fight reaches ofFocus. Go on keeps this very frame, so ask the resting rows and
    // their depths now, even while the outcome is still on screen (OR-10331). Whom the scene tells of leads the pages
    // past the four (DR-500: JustTold).
    const rest = { screen: frame.screen, leaf: frame.leaf, menu, ...told };
    const place = menu && (asked.focus.asking && PlaceQuestion.asking(rest, asked.focus.asking, on)
      || PlaceQuestion.of(rest, on, asked.focus.owed));
    // The lenses are the resting menu's (worked out with it), asked wherever the place is, whether or not its four are:
    // the page draws a lens from the question alone, and at the corn-store, its four not asked, had drawn none.
    const lenses = menu ? menu.lenses ?? {} : {}, lensed = Object.keys(lenses).length ? { lenses } : {};
    return place && menu
      ? { ...asked, place: RowDepths.placed(frame, place, this.opened(menu, [])), ...told, ...lensed }
      : { ...asked, ...told, ...lensed };
  }
  static of(frame: Told): MenuNode {
    const raw = SceneModel.build(frame.screen), found = Attending.place(raw);
    const tops = [...found.subjects.flatMap(s => s.choices), ...found.near, ...found.far, ...found.you];
    const openers = new Set(Attending.all(tops).filter(c => c.children?.length).map(c => c.id));
    const full = MenuModel.resting(found, openers, frame);
    const node: Omit<MenuNode, 'marks'> = { choices: this.flattened(full.choices, tops), sections: full.sections,
      scene: full.scene!, destinations: full.destinations ?? [], around: full.around ?? [], under: {}, ways: [],
      ...full.overland ? { overland: [...full.overland] } : {}, ...full.leads ? { leads: full.leads } : {},
      ...full.leading ? { leading: [...full.leading] } : {}, ...full.said ? { said: [...full.said] } : {},
      ...full.sheets ? { sheets: full.sheets } : {}, books: SheetTree.books(frame.screen) };
    // Its ways over the menu as every client draws it (MenuTree.opened: nothing under anything at rest).
    node.ways = PlaceWays.of(frame, this.opened(node, []));
    // Each lens over the place as its question (LensQuestion), worked out once with the menu it is of.
    node.lenses = LensQuestion.all({ ...frame.leaf.glance ? { glance: frame.leaf.glance } : {}, screen: frame.screen,
      menu: this.opened(node, []) });
    // Its marks from the rows as the scene holds them, an opener's the fold of its own rows (MenuTree.marks).
    return { ...node, marks: this.marks(frame, this.opened({ ...node, choices: full.choices, under: this.under(tops) },
      []), raw) };
  }
  // One row, "Talk to …" (the owner's ruling, OR-1451): turned to and greeted in one act where the world has a greeting
  // (its row does talk_to), else turned to by the session's own command, which takes no time (focus:talk): every client
  // does the row by its command. (The glance reads the talk as it was, with no command of its own.)
  static turning(this: void, c: Choice): Choice {
    const who = !c.command && /^(.+)#talk$/.exec(c.id)?.[1];
    return who ? { ...c, command: `focus:talk:${who}` } : c;
  }
  // One flat level outside a fight (AGENTS.md: "Unfolding menus only in a fight"; the owner's playtest, 26 November,
  // OR-1295: "Look at the bronze ring" had opened its acts beneath it): no row of the resting scene unfolds rows of its
  // own. A thing looked at is asked in place of the four (ThingAsked) and someone talked to in the conversation
  // (Attending), so its rows are that question's, never under its row here; any other row's rows (a way's obstacle, a
  // fold of the company's acts) stand flat beside it, the fold itself gone; and no row carries rows.
  static readonly paged = /#(look|talk)$/;
  // A riddle's focus (the speaking door's words under the question it reads out whole) is asked in place of the four
  // (OR-1301): its row asks it (focus:ask:<id>, the session's own, no time), and its words are the rows of that
  // question (PlaceQuestion.asking), never unfolded under it here.
  static flattened(choices: Choice[], tops: Choice[]): Choice[] {
    const under = this.under(tops), focused = new Set(Attending.all(tops).filter(c => c.focus).map(c => c.id));
    return choices.filter(c => focused.has(c.id) || (!MenuTree.within(c.id, under, focused)
      && !MenuTree.inPage(c.id, under) && !(c.children?.length && !c.command && !MenuTree.paged.test(c.id))))
      .map(c => (focused.has(c.id) ? MenuTree.asking(c) : MenuTree.leaf(c)));
  }
  // The row that asks an opener's focus in place of the four.
  static asking(c: Choice): Choice { return { ...MenuTree.leaf(c), command: `focus:ask:${c.id}` }; }
  private static within(id: string, under: Record<string, string>, focused: Set<string>): boolean {
    for (let u = under[id]; u; u = under[u]) { if (focused.has(u)) { return true; } }
    return false;
  }
  // Whether a row is inside a thing's or a person's page, under its opener.
  private static inPage(id: string, under: Record<string, string>): boolean {
    for (let u = under[id]; u; u = under[u]) { if (MenuTree.paged.test(u)) { return true; } }
    return false;
  }
  private static leaf(c: Choice): Choice {
    if (!c.children) { return c; }
    const row = { ...c };
    delete row.children;
    return row;
  }
  // The menu as drawn with the folds the player has open: every row whose openers are all open.
  static opened(node: Omit<MenuNode, 'marks' | 'ways'>, open: Iterable<string>): Menu {
    const shown = MenuTree.shown.bind(MenuTree, node.under, new Set(open));
    const sheets = node.sheets && { look: node.sheets.look.filter(shown), ways: node.sheets.ways.filter(shown),
      more: node.sheets.more.filter(shown) };
    return { sections: node.sections, choices: node.choices.filter(c => shown(c.id)), scene: node.scene,
      destinations: node.destinations, around: node.around,
      ...node.overland ? { overland: new Set(node.overland) } : {}, ...node.leads ? { leads: node.leads } : {},
      ...node.leading ? { leading: new Set(node.leading) } : {}, ...node.said ? { said: new Map(node.said) } : {},
      ...sheets ? { sheets } : {} };
  }
  private static shown(under: Record<string, string>, open: Set<string>, id: string): boolean {
    for (let u = under[id]; u; u = under[u]) {
      if (!open.has(u)) { return false; }
    }
    return true;
  }
  // Of each row inside an opener, the opener: but a way's own rows, which are always drawn open under it (a portcullis
  // on a way: see MenuModel.inWay), and a row that is also drawn standing alone.
  private static under(tops: Choice[]): Record<string, string> {
    const top = new Set(tops.map(c => c.id)), out: Record<string, string> = {};
    for (const c of tops) { this.walk(c, MenuModel.inWay(c), top, out); }
    return out;
  }
  private static walk(c: Choice, forced: boolean, top: Set<string>, out: Record<string, string>) {
    for (const k of c.children ?? []) {
      if (!forced && !top.has(k.id)) { out[k.id] = c.id; }
      this.walk(k, false, top, out);
    }
  }
  // The marks of a menu drawn over the frame's glance (a spec's hand-made frame and menu read them too).
  static marks(frame: Pick<Frame, 'leaf' | 'screen'>, menu: Menu, raw?: Scene): MenuMarks {
    const g = frame.leaf.glance, chosen = MenuModel.lead.bind(MenuModel, menu), paying = frame.screen.paying ?? [];
    const around = frame.screen.around ?? [];
    const next = g?.acts.find(a => a.continues && a.choice.startsWith('travel:')
      && !around.some(d => `travel:${d.id}` === a.choice));
    const ids = new Set([...g?.acts ?? [], ...Object.values(g?.lenses ?? {}).flatMap(l => l.promoted),
      ...g?.offer?.primary ?? [], ...g?.offer?.rest ?? []].map(a => a.choice));
    const scene = raw ?? SceneModel.build(frame.screen), fold = new RowFold(g, paying, { menu, scene, chosen });
    return { place: Fold.led(g, chosen, false, paying), local: Fold.led(g, chosen, true, paying),
      map: next ? [Fold.step(next.choice, [Attest.witness(g, next.choice)])] : [],
      // By its row, which the scene holds where the menu leads with none such (what is led out of a talk with someone
      // here): read of the glance alone, it had lost what it teaches (OR-13491).
      led: Object.fromEntries([...ids].map(id => [id, fold.of(fold.drawn(id), id)])),
      ...this.rows(menu, fold), lensed: this.lensed(g, fold), replies: this.replies(scene, fold),
      places: Object.fromEntries([...frame.screen.exits.map(e => e.destination.id), ...around.map(d => d.id)]
        .map(id => [id, [Fold.step(`sensed:${id}`, [Attest.sensed(g, id)])]])), journeys: this.journeys(frame) };
  }
  private static aimed(this: void, l: Leaf): boolean {
    return l.witnesses.some(w => w.aspects.includes('undertaking'));
  }
  // The journeys whose rows on the map bear the followed aim: of every id the glance attests and every place the map
  // marks (as travel:<place>, and by itself), the journey's own witness and the aim's steps toward where it goes.
  static journeys(frame: Pick<Frame, 'leaf' | 'screen'>): Record<string, Leaf[]> {
    const g = frame.leaf.glance, out: Record<string, Leaf[]> = {};
    // Of the places marked, those the aim marks: the map marks some hundreds, and the aim one or two (OR-13587).
    const facets = new Map([...PlaceFacets.of(frame.screen, g)].filter(([, leaves]) => leaves.some(MenuTree.aimed)));
    const ids = new Set([...g ? Attest.index(g).keys() : [], ...[...facets.keys()].flatMap(p => [`travel:${p}`, p])]);
    for (const id of ids) {
      const own = Attest.witness(g, id);
      const leaves = [...own ? [Fold.step(id, [own])] : [],
        ...(facets.get(id.replace(/^travel:/, '')) ?? []).filter(MenuTree.aimed)];
      if (leaves.some(MenuTree.aimed)) { out[id] = leaves; }
    }
    return out;
  }
  private static replies(scene: Scene, fold: RowFold): Record<string, Leaf[]> {
    const out: Record<string, Leaf[]> = {};
    for (const c of Attending.all(scene.subjects.flatMap(s => s.choices))) { out[c.id] ??= fold.of(c, c.id); }
    return out;
  }
  private static rows(menu: Menu, fold: RowFold): Pick<MenuMarks, 'rows' | 'within'> {
    const scene = menu.scene, rows: Record<string, Leaf[]> = {};
    if (!scene) { return { rows, within: rows }; }
    const all = Attending.all([...[...scene.subjects, ...scene.still ?? []].flatMap(s => s.choices), ...scene.near,
      ...scene.far, ...scene.you, ...menu.around ?? []]);
    for (const c of all) { rows[c.id] ??= fold.of(c, c.id); }
    return { rows, within: rows };
  }
  private static lensed(g: Projected | undefined, fold: RowFold): MenuMarks['lensed'] {
    return Object.fromEntries(Object.entries(g?.lenses ?? {}).map(([lens, l]) => {
      const inside = Object.values(l.leaves ?? {}).flat();
      const ids = new Set([...l.promoted, ...l.rest, ...inside].map(a => a.choice));
      return [lens, Object.fromEntries([...ids].map(id => {
        const command = inside.find(a => a.choice === id)?.command;
        return [id, fold.of(fold.drawn(id) ?? (command ? { id, label: '', tone: 'way', command } : undefined), id)];
      }))];
    }));
  }
}
