import { ChoiceList, type Choice, type Section } from '../presentation/choice-list';
import { ChoiceTree } from '../ui/choice-tree';
import { ChoiceIds } from '../presentation/choice-ids';
import { SceneModel, type Scene } from '../presentation/scene';
import type { Talk } from '../presentation/attending';
import type { Frame, Request } from '../creation/protocol';
import type { Glance, Promoted } from '../presentation/glance-types';
import { Words } from '../presentation/words';
import { Doable } from '../presentation/doable';
import { Floors } from '../presentation/floors';
import { Hours } from './hours';
import { Leaving } from '../presentation/leaving';
import { SheetApart } from './sheet-apart';
import { MenuTree, type Told } from './menu-tree';
import { Surfaces } from '../presentation/surfaces';
import { MapWays } from '../presentation/map-ways';
import { WalkRows } from '../presentation/walk-rows';
import { RowPerson } from '../presentation/row-person';
import { RehearsalRows } from '../presentation/rehearsal-view';
import { Services } from '../record';
import type { SheetPage } from './sheet-menu';

// A journey under way: from where, to where, by what way and how long. Said while the engine works it out, never
// held on the screen for its own sake.
export interface Travel { from: string; to: string; way: string; minutes: number }
export type View = 'here' | 'hero' | 'company' | 'pack' | 'journal' | 'map' | 'story';
// What can be chosen now: the scene (who and what is here, the ways, yourself), or a conversation with one of them, or
// one thing looked at; in a fight, the acting companion's options; or the company's or the pack's. Every choice in
// the order it is drawn, with what is open after its opener.
export interface Menu {
  sections: Section[]; choices: Choice[]; scene?: Scene; talk?: Talk; destinations?: Choice[];
  // The other places of the town, further than a step, walked to directly.
  around?: Choice[];
  // In a town or a site, the ways out into the country the page does not draw (they are the map's): what the glance
  // leads with among them is drawn as going out to the country.
  overland?: Set<string>;
  // What the glance leads with, less talk with anyone here, who is talked to by their own plate (the owner, 4
  // November); and the talk it would have led with, so that plate is edged. The keys 1 to 3 are these, as numbered.
  leads?: Glance['acts']; leading?: Set<string>;
  // The words of everything the glance offers, by its choice: a way into the country drawn as the map opened at where
  // it goes is said in them, never as the world map's own row (OR-470).
  said?: Map<string, string>;
  // Where each choice at a place is drawn besides the glance (see Glance): who and what is here and the place's own
  // acts under Look about, the ways under Every way, the company's own under More. It places them; it ranks nothing.
  sheets?: Sheets;
  // Over the scene, the page of the open sheet's own menu (SheetMenu, OR-8545): the character's, the notes', the log's.
  page?: SheetPage;
}
export interface Sheets { look: string[]; ways: string[]; more: string[] }

export class MenuModel {
  // The place, and after its ways out, the places the company knows the way to and could set out for. A level's
  // development is spent in the character, where what each way of spending it changes is said: here it is only said
  // that there is one (the free play of M16 found seven "take up" acts crowding the place).
  // Nothing is folded: the ways about the place and the roads out are each a choice, and of the places further off the
  // nearest few are journeys to set out on, the rest on the map (the owner's interim report: folded trees of roads and
  // destinations were the graph laid bare, a town square's thirty peers the reason they had been folded: PT-09).
  // Worked out for the frame alone (MenuTree.of), every opener open; and, with the folds a player opened, the oracle
  // the question's resting menu is held equal to (test/census-walks).
  static resting(found: Scene, opened: Set<string>, frame: Told): Menu {
    const screen = frame.screen, inside = MenuModel.inside(screen);
    // Each talk's row done by its command (MenuTree.turning: the owner's one "Talk to" row, OR-1451).
    const glance = frame.leaf.glance, kept = { ...found, near: this.taking(found.near, glance),
      far: this.taking(found.far, glance),
      // Nor what one of the company is told to do (Services.orders): their own page has it, one press from here
      // (HeroPage.faced), and two rows to each who joined had been two verbs more of every place.
      subjects: found.subjects.map(x => ({ ...x, choices: x.choices.filter(c => !Services.orders.has(c.does ?? ''))
        .map(MenuTree.turning) })),
      // The spells to prepare are the caster's own page's, first of what waits there to be decided (SheetMenu): the
      // row here opened that page and did nothing, and stood on 62 pages of the 164 of four first hours (OR-12934).
      you: found.you.filter(c => !/^prepare:/.test(c.id))
        .map(c => /^advance:/.test(c.id) ? this.developing(c, screen) : c) };
    // On a road the page draws what the glance leads with, as a place does (the fresh ruts the father's cart went off
    // by had been one of four things under "By the road": Mission 19).
    const aimed = glance?.aimed;
    const journeys = [...this.onward(frame.bound), ...this.destinations(screen, frame.bound?.id, aimed)];
    // In a town or a site of a drawn country the page keeps to its own ways and those a step away; the journeys
    // across the country are the map's, gone out to by one way (the owner, 31 October: "move all cross-hex travel
    // out of the play environment").
    const overland = inside ? [...kept.near, ...kept.far].filter(c => !MenuModel.stays(c, screen)) : [];
    const scene = inside ? { ...kept, near: kept.near.filter(c => MenuModel.stays(c, screen)),
      far: kept.far.filter(c => MenuModel.stays(c, screen)) } : kept;
    // Whoever there is to talk to for something is led with among the rest, as well as being on the picture (the owner,
    // 12 November: a taproom had led with two things, and the several with something for the company were only their
    // likenesses). Where the aim's next step stands among them is settled here, once, so that the page and the keys
    // agree (see MenuModel.placed): the keys had followed the glance's order while the page drew another.
    // No lead across the hex while the map is hidden (Surfaces, OR-1242): it would be a row with nothing to draw. Once
    // it is carried, only the aim's, in gold to the map (OR-9840: the owner, 25 November).
    const mapped = Surfaces.has(screen, 'the_map'), far = new Set([...overland, ...journeys].map(c => c.id));
    const across = new Set([...overland.map(c => c.id), ...[...screen.destinations ?? [], ...screen.roads ?? []]
      .filter(d => d.crosses).map(d => `travel:${d.id}`)]);
    const shown = (glance?.acts ?? []).filter(a => mapped ? a.continues || !across.has(a.choice) : !far.has(a.choice));
    const leads = MenuModel.placed(shown);
    const talked = new Set(scene.subjects.filter(x => x.kind === 'person' && !x.danger)
      .flatMap(x => x.choices.filter(c => c.opens === 'talk').map(c => c.id)));
    const leading = new Set(shown.filter(a => talked.has(a.choice)).map(a => a.choice));
    // Underground, the world map is not a way out (a cellar under a corn-store had offered it beside the rat-runs).
    // The map's own row where the engine offers one (Doable: DoableJourneys.mapped, MT-18), the page's own rule only
    // where no glance is drawn (a road).
    const going = inside ? [] : journeys, country = (glance ? Doable.of(glance, screen).some(r => r.id === 'view:map')
      : !Floors.planned(screen) && mapped && (overland.length || (inside && journeys.length))) ? MenuModel.country
      : undefined;
    const about = [...this.around(screen), ...country ? [country] : []];
    const subjects = scene.subjects.flatMap(s => s.choices);
    const ways = this.leaving([...scene.near, ...about, ...scene.far, ...going], screen, glance);
    const own = scene.you.filter(SceneModel.own), yours = scene.you.filter(c => !SceneModel.own(c));
    const sheets = { look: this.ids([...subjects, ...own], opened), ways: this.ids(ways, opened),
      more: this.ids(yours, opened) };
    return { scene, sections: [...this.sections(scene), ...going.length
      ? [{ id: 'destinations', title: 'Set out for', tone: 'way' as const, glyph: '⇢', choices: going }] : []],
    choices: this.leaving(this.led(this.unfolded([...subjects, ...ways, ...scene.you, ...this.following(frame)],
      opened), glance && { ...glance, acts: leads },
    { aimed, overland: mapped ? far : new Set() }), screen, glance), destinations: going,
    around: about, ...glance ? { sheets, leads, leading, said: new Map([...glance.acts,
      ...glance.offer?.primary ?? [], ...glance.offer?.rest ?? []].map(a => [a.choice, a.label])) } : {},
    // Every way and journey across the hex, laid or only known to be had: each is the map's row (see found).
    ...country ? { overland: new Set([...far, ...across]) } : {} };
  }
  // A way that takes an aim up as it is gone by (HeldWay) says so wherever it is drawn, where it goes beside it.
  private static taking(ways: Choice[], glance?: Glance): Choice[] {
    const act = glance?.acts.find(a => a.takes);
    return !act ? ways : ways.map(c => c.id !== act.choice ? c
      : { ...c, label: act.label, note: [act.note, c.note].filter(Boolean).join(' · ') });
  }
  // The continuation first, ahead of what will not wait (the owner, 18 November: "If a golden option exists, it should
  // be first"; it had been set among the rest by a hash of the place, so that the first button was not always the right
  // one). The engine orders it so (Promotion.continued); kept here for the page's order and the keys' to agree.
  static placed(acts: Promoted[]): Promoted[] {
    const next = acts.find(a => a.continues);
    return next ? [next, ...acts.filter(a => a !== next)] : acts;
  }
  // What leaves last, by the engine's one rule (Leaving).
  private static leaving(choices: Choice[], screen: Frame['screen'], glance?: Glance): Choice[] {
    const ways = Leaving.ways(screen), keptLead = Leaving.keptLead(glance);
    return Leaving.last(choices, c => Leaving.is(c, ways, keptLead));
  }
  // The choice a lead of the glance is drawn as and done by: its own, or, for a way out into the country, going out
  // to it (the keys had counted a lead on the road as none, and every digit at Millholm's camp did nothing).
  static lead(menu: Menu, id: string): Choice | undefined {
    return this.found(menu.choices, id, menu.overland ?? new Set(), { leads: menu.leads, said: menu.said });
  }
  // A choice by its id; a way out into the country, in a town or a site, as the map opened at where it goes, in the
  // lead's own words: never the world map's row again beside the world map's own (the owner's playtest, 20 November,
  // P0: three "Open the world map" offered at once).
  private static found(choices: Choice[], id: string, overland: Set<string>,
    { leads, said, does }: { leads?: { choice: string; label: string }[]; said?: Map<string, string>; does?: string }
      = {}): Choice | undefined {
    const own = choices.find(c => c.id === id);
    if (own || !overland.has(id)) { return own; }
    const journey = [id, does].find(x => x?.startsWith('travel:'));
    const to = journey?.slice('travel:'.length);
    const words = leads?.find(a => a.choice === id)?.label ?? said?.get(id);
    return { ...MenuModel.country, id, ...words ? { label: words } : {}, command: to ? `view:map:${to}` : 'view:map' };
  }
  // A way that stays on the page: one within the hex the company is in (a room, a lane, a landmark, a site, the town
  // on this stretch of country, the parts of an authored province on the one hex of its way in). A way into another
  // hex, the next stretch of the wild, the road's next hex, a town further off, is the map's and only the map's, by
  // what the world says of where it goes (Passages.crosses), not by its kind of going (the owner, 3 and 4 November;
  // 9 November: "enforce this as a structural invariant at the action/navigation level"). The engine holds it of every
  // act it offers (Crossing, TR-20): here it only says which of its rows are the map's.
  private static stays(c: Choice, screen: Frame['screen']): boolean {
    // A journey set out on (travel:) stays only where it is a walk about the town the company is in.
    // Not one whose way leaves the hex (Destination.crosses, the engine's: the owner, 25 November).
    const to = ChoiceIds.journey(c.id);
    if (to) { return (screen.around ?? []).some(d => d.id === to && !d.crosses); }
    const exit = screen.exits.find(e => ChoiceIds.under(c.id, e.id));
    return !exit || !exit.crosses;
  }
  // Going out of a town or a site into the country: the map, where the country is crossed.
  static readonly country: Choice = { id: 'view:map', label: 'Open the world map', tone: 'way', command: 'view:map' };
  // Whether the company is anywhere in a generated country, whose land is in hexes (a town, a site, the open country,
  // a road): there, crossing from hex to hex is the map's, as the campaign holds it (see HexBoundary). An authored
  // country's walks between its own places (the Strand at Skeel, Sarn's fern plains) stay its pages', its author's.
  static inside(screen: Frame['screen']): boolean {
    return !!screen.region?.land?.tracts;
  }
  // Every choice as drawn, what is open under its opener (and what is in a way, always: see inWay).
  private static unfolded(choices: Choice[], opened: Set<string>): Choice[] {
    return choices.flatMap(c => this.unfold(c, this.inWay(c) ? new Set([...opened, c.id]) : opened));
  }
  private static ids(choices: Choice[], opened: Set<string>): string[] {
    return this.unfolded(choices, opened).map(c => c.id);
  }
  // What the glance leads with comes first, in its order (the keys' 1, 2 and 3), then everything else as it was: the
  // same choices, none twice, none lost.
  // What the glance leads with first; on a road, where no glance is drawn, the way toward the aim (the first key had
  // been a word with whoever was by the road, and a player following the page went back and forth to them).
  private static led(choices: Choice[], glance?: Glance,
    { aimed = [], overland = new Set() }: { aimed?: string[]; overland?: Set<string> } = {}): Choice[] {
    // A lead out into the country is the map opened at where it goes, by what the lead does (a way out, exit:<place>,
    // goes travel:<place>): the world map's own row had stood for a way out west led in gold (OR-961).
    const acts = glance?.acts ?? [];
    const first = [...new Set((glance ? acts.map(a => a.choice) : aimed)
      .flatMap(id => MenuModel.found(choices, id, overland, { leads: acts,
        does: acts.find(a => a.choice === id)?.command }) ?? []))];
    return [...first, ...choices.filter(c => !first.includes(c))];
  }
  // Something in a way and what can be done about it are drawn under the way, open, and are among the choices (they
  // had been a fold: play 7): a choice of a way's own that holds choices of its own, the first of them too (a way
  // barred by a portcullis drew "Push and pull at it" under it, and a touch on it found nothing: play 9).
  static inWay(c: Choice): boolean { return /^exit:[^/]+\/\d+:/.test(c.id) && !!c.children; }
  // The other places of the town further than a step, each walked to directly by the known way: "To the taproom of
  // the Fierce Goblet, by the landing". Its time first, as every row's of over ten minutes is said, and of the places
  // it goes by the last two (as a journey's: by): the walk of an hour and forty minutes to the fallen stones had named
  // four of them, joined by "and", and no time (OR-11653).
  static around(screen: Frame['screen']): Choice[] {
    return (screen.around ?? []).map(d => ({ id: `travel:${d.id}`,
      label: `${WalkRows.towards(d)} ${d.name.replace(/^The /, 'the ')}`,
      tone: 'way' as const, command: `travel:${d.id}`, minutes: d.minutes,
      // A way down the company made sure, by that way ("by the rope in the dead-shaft"), not every room above it.
      note: [d.minutes > 10 ? ChoiceList.minutes(d.minutes) : '', d.descent ? `by ${d.legs.at(-1)?.way ?? ''}`
        : `by ${d.legs.slice(0, -1).slice(-2).map(l => l.to.replace(/^The /, 'the ')).join(' and ')}`]
        .filter(Boolean).join(' · ') }));
  }
  // How many of the places further off are offered where the company stands; the map has them all.
  static readonly near = 3;
  private static developing(c: Choice, screen: Frame['screen']): Choice {
    const id = /^advance:([^/]+)/.exec(c.id)![1]!, m = screen.party.find(x => x.id === id);
    const left = m?.development?.left ?? 1;
    return { id: c.id, label: this.does(screen, m, c, `take up ${left === 1 ? 'a development' : `${left} developments`}`),
      tone: c.tone, command: `view:company:${id}#${SheetApart.page('spend')}` };
  }
  // By who does it, the player's own said as it is ("Take up a development": OR-10997).
  private static does(screen: Frame['screen'], m: Frame['screen']['party'][number] | undefined, c: Choice, what: string): string {
    return m ? RowPerson.does(screen, m, what) : `${c.label}: ${what}`;
  }
  // The nearest places known and the way to them, each a journey to set out on at once: where it goes, how long, and
  // by where (the first legs' places). A place whose way is not known is set out toward, as far as the known ways go
  // (the edge of the wood it is said to be in). Past the nearest few, the map, which has them all.
  static destinations(screen: Frame['screen'], bound?: string, aimed: string[] = []): Choice[] {
    // While the map is hidden, none across the hex (Surfaces, OR-1242): a climb's far sights had each been a journey.
    // With it, these are the map's own journeys too (the Spectrum's map draws them); in a country drawn in hexes the
    // scene draws none of them (MenuModel.resting: inside), only the aim's, led in gold to the map (OR-9840).
    const mapped = Surfaces.has(screen, 'the_map');
    const all = (screen.destinations ?? []).filter(d => d.id !== bound && (mapped || !d.crosses));
    // The nearest, and the place your aims name, near or far: the engine says which (see Glance.aimed).
    const named = all.slice(this.near).find(d => aimed.includes(`travel:${d.id}`));
    const shown = [...all.slice(0, this.near), ...named ? [named] : []], rest = all.length - shown.length;
    return [...shown.map(d => ({ ...this.journey(d), note: [d.scale, this.by(d), Hours.dark(screen.elapsed, d.minutes)]
      .filter(Boolean).join(' · ') })), ...mapped ? this.roads(screen, bound, this.near - shown.length) : [],
      // The map's row says no number of places (the owner, 25 November: "Why is the map sending you a notification?").
      // None while the map is hidden (Surfaces, OR-1242).
      ...rest > 0 && mapped ? [{ id: 'view:map', label: rest === 1 ? 'Another place you know, on the map'
        : 'Other places you know, on the map', tone: 'way' as const, command: 'view:map' }] : []];
  }
  // Where nothing much has been told of yet (a first town), the nearest of the towns the roads go to and the
  // march-stones at their ends, as many as make up the few: the first town had offered nowhere to set out for, though
  // four towns were a day or less by the roads (the navigation review). Not one a single way off: that way is on the
  // page already.
  private static roads(screen: Frame['screen'], bound: string | undefined, few: number): Choice[] {
    if (few <= 0) { return []; }
    return (screen.roads ?? []).filter(d => d.id !== bound && d.legs.length > 1).slice(0, few)
      .map(d => ({ ...this.journey(d), note: [`${Words.span(d.minutes)} by the roads`, Hours.dark(screen.elapsed, d.minutes)]
        .filter(Boolean).join(' · ') }));
  }
  // A journey held (set out on, and not yet come to the end of): going on with it, by the way known from here, and
  // giving it up.
  static readonly unbind = 'unbind';
  // A pointer to one of the books (view:<book>[:<at>][#<page>]): which, where in it, and which page of its menu; none
  // for any other command.
  static book(command?: string): { view: string; at?: string; page?: string } | undefined {
    const m = /^view:(\w+)(?::([^#]+))?(?:#(.+))?$/.exec(command ?? '');
    return m ? { view: m[1]!, ...m[2] ? { at: m[2] } : {}, ...m[3] ? { page: m[3] } : {} } : undefined;
  }
  // What a row's command asks of the engine, for every client that plays the rows (the page, the health walk: OR-7100):
  // a journey (travel:place) set out on leg by leg, a journey given up, a fight rehearsed, else the act performed.
  // hand: see Request.
  // at: the revision of the frame the row was chosen in (Frame.revision), where the client has it.
  static request(command: string, hand?: { again: boolean }, at?: number): Request {
    const move = RehearsalRows.move(command);
    if (move) { return { kind: 'rehearsal', move }; }
    const journey = ChoiceIds.journey(command), of = at === undefined ? {} : { at };
    return journey ? { kind: 'travel', destination: journey, ...of } : command === this.unbind ? { kind: 'unbind' }
      : { kind: 'perform', command, ...of, ...hand ? { hand: true, ...hand.again ? { again: true } : {} } : {} };
  }
  // An aim held and none followed, offered to be followed as any act is (the glance leads with it: Glance.held).
  static following(frame: Told): Choice[] {
    const pull = frame.leaf.glance?.acts.find(a => a.choice.startsWith('follow:'));
    return pull ? [{ id: pull.choice, label: pull.label, tone: 'company', command: pull.choice,
      ...pull.off && pull.note ? { note: pull.note } : {} }] : [];
  }
  static onward(bound: Frame['bound']): Choice[] {
    if (!bound) { return []; }
    return [{ id: `travel:${bound.id}`, label: `Go on to ${bound.name}`, tone: 'way', command: `travel:${bound.id}`,
      minutes: bound.minutes, note: this.by(bound) },
    { id: this.unbind, label: 'Give up going there', tone: 'way', command: this.unbind }];
  }
  // "about 2 hours, by the holly hollow": how long, and the places a journey goes by on its way.
  static by(d: NonNullable<Frame['screen']['destinations']>[number]): string {
    const via = d.legs.slice(0, -1).map(l => l.to).slice(-2);
    return [d.toward ? `${Words.span(d.minutes)}, as far as ${d.toward}` : Words.span(d.minutes),
      via.length ? `by ${via.join(' and ')}` : ''].filter(Boolean).join(', ');
  }
  // Setting out for a place known the way to, chosen on the map or in the notes: as the place offers it, for a lead.
  static journey(d: NonNullable<Frame['screen']['destinations']>[number]): Choice {
    return MapWays.journey(d);
  }
  // Something looked at: what can be done with it, by kind, and turning away (the page's own until OR-1452). The scene
  // is kept whole, so what is said is said to them by name.
  private static unfold(c: Choice, open: Set<string>): Choice[] {
    return [c, ...open.has(c.id) && c.children ? c.children.flatMap(k => this.unfold(k, open)) : []];
  }
  // The scene as sections, for automation: each subject, the ways about the place and out, and yourself.
  private static way(id: string, title: string, choices: Choice[]): Section[] {
    return choices.length ? [{ id, title, tone: 'way', glyph: '→', choices }] : [];
  }
  private static sections(scene: Scene): Section[] {
    return [...scene.subjects.map(s => ({ id: s.id, title: s.name, tone: s.kind === 'companion' ? 'person' as const
      : s.kind === 'animal' ? 'creature' as const : s.kind, glyph: '·', choices: s.choices })),
    ...this.way('ways', 'Go', scene.near), ...this.way('ways-out', 'Set out', scene.far),
    ...scene.you.length ? [{ id: 'company', title: 'Yourself', tone: 'company' as const, glyph: '○', choices: scene.you }] : []];
  }
  // The choices beside one: those it would close by opening (see ChoiceTree).
  static siblings(menu: Menu, id: string): string[] {
    return ChoiceTree.siblings(menu.scene?.subjects ?? [], menu.sections, id);
  }
  // What the player chose, as they would say it: said beside Wat, "Ask about Father" is "Ask Wat about Father";
  // beside the dog, "Make much of" is "Make much of Fly".
  static said(menu: Menu, choice: Choice): string {
    const subject = menu.scene?.subjects.find(s => this.holds(s.choices, choice.id));
    const label = Words.shown(choice.label);
    if (!subject || label.includes(subject.name)) { return label; }
    const ask = /^(Ask|Tell|Show|Offer|Give|Pay) (about|what|why|how|if|for|whether|that|where|who)\b/.exec(label);
    if (ask) { return label.replace(/^(\w+) /, `$1 ${subject.name} `); }
    if (label === 'Look closely') { return `Look closely at ${this.inline(subject.name)}`; }
    return /^\w+( \w+)?( of| at| to| with)?$/.test(label) ? `${label} ${this.inline(subject.name)}` : label;
  }
  private static holds(choices: Choice[], id: string): boolean {
    return choices.some(c => c.id === id || (c.children ? this.holds(c.children, id) : false));
  }
  private static inline(name: string): string { return name.replace(/^(The|A|An|Some) /, m => m.toLowerCase()); }
  // A way that takes a while across the country is a journey: said while it is worked out.
  static travel(choice: Choice, frame: Frame): Travel | undefined {
    const known = ChoiceIds.journey(choice.command);
    const to = known && [...frame.screen.destinations ?? [], ...frame.screen.roads ?? []].find(d => d.id === known);
    // One known only to be had (Itineraries.framed), its legs the map's to lay, has no way to say yet.
    if (to && to.legs.length) {
      return { from: frame.screen.place.id, to: to.id, way: to.legs.map(l => l.way).join(', then '), minutes: to.minutes };
    }
    const exit = frame.screen.exits.find(e => ChoiceIds.under(choice.id, e.id));
    if (choice.tone !== 'way' || !exit || (choice.minutes ?? 0) < 20) { return undefined; }
    return { from: frame.screen.place.id, to: exit.destination.id, way: exit.way ?? exit.name,
      minutes: choice.minutes ?? 0 };
  }
  static shape(c: Choice) {
    return { id: c.id, label: c.label, ...c.drawnAs ? { drawnAs: c.drawnAs } : {},
      ...(c.command ? { command: c.command } : {}),
      ...(c.children ? { children: c.children.length } : {}), ...(c.disabled ? { disabled: c.disabled } : {}) };
  }
}
