import type { Point } from 'kyr-cartographer';
import { ArenaHands } from './arena-hands';
import type { ArenaPainter } from './arena-painter';
import { ArenaPicked } from './arena-picked';
import { OwnEyes } from './own-eyes';
import { ArenaPlain } from './arena-plain';
import { ArenaPerson, type Rules } from './arena-person';
import { ArenaPlay } from './arena-play';
import { ArenaRoute, type Bound } from './arena-route';
import { ArenaTiles } from './arena-tiles';
import type { Run, Runs } from './arena-run';
import type { Arena, Errand, Held, Standing, WayTo } from './arena-types';
import { ArenaUses, type Act } from './arena-uses';
import { ArenaView } from './arena-view';
import { ArenaWords } from './arena-words';

// What the page is given: the way back; whoever does what its acts name (DR-693); the rules' figures; what is laid
// over its picture; whoever would draw it before the plain painter does; the arena that is shown first, by its kind;
// what else may be gone to from here, a page of its own each, told which arena it was left from; and whoever begins the
// run that is played in one of them (first 'run': it is begun at once). ahead: nobody sees it yet, and all is made
// ready and nothing drawn until they do (begins).
export interface Given { leave(): void; ahead?: boolean; runs?: Runs; acted(act: Act): void; rules?: Rules;
  first?: string;
  places?: readonly { name: string; goes(from?: string): void }[];
  painters?: readonly (() => ArenaPainter)[] }

// The page behind the title's sword (DR-686, OR-14119): the arenas there are, one of them drawn large, somebody who
// walks about in it, and a card for whatever of it is pointed at. It knows of no life and touches none.
export class ArenaPage {
  private readonly view: ArenaView;
  private readonly hands: ArenaHands;
  private readonly route: ArenaRoute;
  private readonly card = document.createElement('section');
  private readonly choice = document.createElement('nav');
  private readonly frame = document.createElement('div');
  private shown?: Arena | undefined;
  private play?: ArenaPlay | undefined;
  readonly person: ArenaPerson;
  // Each arena that has been come into, as it was left, or is near to being; and those that have been.
  private readonly plays: Record<string, ArenaPlay> = {};
  private readonly seen = new Set<string>();
  private playOf(arena: Arena): ArenaPlay { return this.plays[arena.kind] ??= new ArenaPlay(arena, this.person); }
  // Whether they are on their way from one arena to another.
  private passing = false;
  // Whether what is looked at is what whoever walks there stands by, the keys having walked them last.
  private byKeys = false;
  constructor(private readonly page: HTMLElement, readonly arenas: readonly Arena[], private readonly given: Given) {
    this.person = new ArenaPerson(given.rules);
    const { frame } = this, away = this.button('Back', this.away.bind(this));
    Object.assign(frame, { className: 'arena-frame', tabIndex: -1 });
    this.card.className = 'arena-card';
    this.card.setAttribute('aria-live', 'polite');
    this.choice.className = 'arena-choice';
    this.choice.setAttribute('aria-label', 'The arenas');
    away.classList.add('arena-away');
    this.choice.append(...arenas.map(a => this.button(a.name, () => { this.named(a); frame.focus(); })),
      ...(given.places ?? []).map(p => this.button(p.name, () => { p.goes(this.shown?.kind); })));
    page.append(frame, this.choice, this.card, away);
    const find = this.find.bind(this);
    this.route = new ArenaRoute(find, this.person.had.bind(this.person));
    this.view = new ArenaView(frame, this.moved.bind(this), [...given.painters ?? [], ArenaPage.plain], find);
    this.hands = new ArenaHands(this.view, { look: this.look.bind(this), press: this.press.bind(this),
      walk: this.walked.bind(this), moved: this.fold.bind(this), strike: this.strike.bind(this),
      solid: this.solid.bind(this), faces: this.faces.bind(this),
      turned: this.beside.bind(this), takes: this.meant.bind(this),
      use: this.use.bind(this), frames: this.view.measured.bind(this.view),
      effects: this.view.turned.bind(this.view) });
    window.addEventListener('keydown', this.keyed.bind(this));
    this.view.waits = !!given.ahead;
    // A site built without its pictures has none to show, and says so.
    const first = arenas.find(a => a.kind === given.first) ?? arenas[0];
    if (given.first === 'run' && this.find(given.runs?.within ?? '')) { void this.runs(); }
    else if (first) { void this.show(first); } else { this.say('No arena has been drawn here.', []); }
  }
  // Seen from now on, and not before: it is come into as if it had only now been opened.
  begins(): void { this.view.begins(); this.words(); }
  private find(kind: string): Arena | undefined { return this.arenas.find(a => a.kind === kind); }
  private static plain(this: void): ArenaPainter { return new ArenaPlain(); }
  private button(label: string, press: () => void): HTMLButtonElement {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.addEventListener('click', press);
    return b;
  }
  // L has the list of places seen, which is for whoever builds them and not for whoever plays (OR-14349).
  // What Escape is to a run is its own, where it has a use for it.
  private keyed(e: KeyboardEvent): void {
    // A life is left by Back alone, and its talk has Escape (ArenaLife).
    if (this.page.matches('[data-held], [data-life]')) { return; }
    if (e.key === 'Escape' && !e.repeat) {
      e.preventDefault();
      if (!this.below?.escapes()) { this.away(); }
    } else if (e.code === 'KeyL' && !e.repeat) { this.choice.toggleAttribute('data-listed');
    } else if (this.person.tried && !this.below && !e.repeat) {
      if (e.code === 'Digit1') { this.keeps(); } else if (e.code === 'Digit2') { this.gives(); }
    }
  }
  // Out of a run, up to the hall; and out of that, to the title.
  private away(): void { if (this.below) { this.up(); } else { this.given.leave(); } }
  // way: the one they came in by, where they came by one.
  async show(arena: Arena, way?: string): Promise<void> {
    const play = this.playOf(arena);
    // It has its name from the first, before there is anything of it to see.
    if (way === undefined) { this.turns(play); this.words(); }
    await this.view.show(play, way === undefined ? undefined : this.passes.bind(this, play, way));
    for (const { to } of arena.spawns ?? []) {
      const next = this.arenas.find(a => a.kind === to?.arena);
      if (next) { ArenaTiles.warm(next); }
    }
    this.words();
    // The run's rules have a thread of their own, and the page stands while it is begun: so that is done under the
    // first picture, and not as somebody walks to the stair.
    const { runs } = this.given, under = way === undefined && this.find(runs?.within ?? '');
    if (under) { runs!.warms(under, this.person.of); }
  }
  // It is this one that is walked in from now on.
  private turns(play: ArenaPlay, way?: string): void {
    if (way !== undefined || play !== this.play) { play.enters(way); }
    this.takes(play);
    this.marked();
  }
  private takes(play: ArenaPlay): void {
    // Whoever is left there stands, though a key that walked them was still down.
    if (play !== this.play) { this.play?.head([0, 0]); }
    [this.shown, this.play] = [play.arena, play];
  }
  // The names there are, and which of them it is that is shown.
  private at?: Arena;
  private marked(): void {
    const play = this.play!;
    this.at = play.arena;
    this.seen.add(play.arena.kind);
    for (const [i, a] of this.arenas.entries()) {
      const named = this.choice.children[i] as HTMLElement;
      named.hidden = !!a.later && !this.seen.has(a.kind);
      named.setAttribute('aria-pressed', String(a === play.arena));
    }
  }
  // Where a way leads that they come near to is made ready while they come, so that it is there as soon as they go.
  private nears(): void {
    const { play, view, given: { runs } } = this, to = this.passing ? undefined : play?.near;
    const arena = to && this.find(to.arena);
    if (!arena) { return; }
    if (arena.kind !== runs?.within) { view.readies(this.playOf(arena)); } else {
      runs.warms(arena, this.person.of, view.lending);
    }
  }
  // On a stair of a town they are on the one storey and then on the other, and nothing on the page is changed by that
  // (OR-14325): it is said where they are once they have come off it. What the other will want is made ready on the
  // way, and until it is they are where they were.
  private climbs(): void {
    const { play, view } = this, stair = play?.stairs.on(play.walk.at);
    if (!play || this.passing) { return; }
    if (!stair) {
      if (this.at !== this.shown) { this.marked(); this.words(); }
      return;
    }
    const up = play.stairs.other(stair), kind = play.arena.storeyed!.all.find(s => s.up === up)?.arena;
    const arena = kind === undefined ? undefined : this.find(kind);
    if (!arena) { return; }
    const next = this.playOf(arena);
    if (!view.nears(next) || !play.past) { return; }
    next.steps(play);
    this.takes(next);
    view.onto();
    this.onward();
  }
  private async passes(play: ArenaPlay, way: string): Promise<void> {
    await this.dims();
    this.turns(play, way);
  }
  // What a thing holds, told whole for as long as it is stood by or pointed at.
  private reading?: { thing: string; held: Held };
  reads(thing: string, held: Held): void { this.reading = { thing, held }; this.beside(); }
  // Something taken or given: what is said of it then is read as a thing's words are.
  errand(errand: Errand): void {
    this.person.does(errand);
    this.reads(errand.thing, { title: errand.title, says: errand.after });
    this.view.wake();
  }
  // Made somebody of a class, to try it; and that kept, or given back.
  becomes(of: string): void {
    this.person.becomes(of);
    const under = this.find(this.given.runs?.within ?? '');
    if (under && this.person.tried) { this.given.runs!.warms(under, of); }
    this.changed();
  }
  keeps(): void { this.person.keeps(); this.changed(); }
  gives(): void { this.person.gives(); this.changed(); }
  // Held still where they stand while something lies over the floor, and then given back (ArenaLife).
  holds(on: boolean): void {
    this.page.toggleAttribute('data-held', on);
    this.play?.head([0, 0]);
    this.hands.lets();
    if (on) { this.view.point(); } else { this.hands.takes(); this.changed(); }
  }
  pictured(asked: (picture: Blob) => void): void { this.view.pictured(asked); }
  private changed(): void {
    this.said = '';
    this.beside();
    this.view.wake();
  }
  // The run that is played here now. Whoever comes there by any way is in it, and nobody in particular is a mage
  // from then on.
  private below?: Run | undefined;
  private async runs(): Promise<void> {
    if (this.passing || this.below) { return; }
    const { within: arena, by: way } = this.given.runs!;
    await this.comes({ arena, way });
  }
  private async down(arena: Arena, way: string): Promise<void> {
    const { person, page, view, hands, given: { runs } } = this, near = view.lens.scale;
    this.passing = true;
    // Gone down with a calling, it is taken.
    if (person.of === 'commoner') { person.becomes('mage'); }
    person.keeps();
    await this.dims();
    hands.lets();
    this.play?.head([0, 0]);
    [this.shown, this.play] = [undefined, undefined];
    page.toggleAttribute('data-below', true);
    this.below = await runs!.begins(await view.lends(), { arena, way, near, of: person.of,
      leaves: this.up.bind(this) });
    this.lights();
    this.passing = false;
  }
  // Up the stair, which ends the run: what it came to is said there. Its hurts are left below.
  private news = '';
  private up(): void { void this.rises(); }
  private async rises(): Promise<void> {
    const { given: { runs }, view, hands, page } = this, { within, by } = runs!;
    if (!this.below || this.passing) { return; }
    this.passing = true;
    await this.dims();
    this.news = this.below.ends();
    this.below = undefined;
    view.takes();
    hands.takes();
    page.toggleAttribute('data-below', false);
    this.passing = false;
    await this.comes(this.find(within)!.spawns!.find(w => w.id === by)!.to!);
  }
  // Gone to a way of another arena: the picture is dimmed at once, so that it is seen that they go (data-leaves); is
  // dark once that one is ready; and comes up again there. How long until it is dark, as arenas.css has it.
  private static readonly dark = 80;
  private async dims(): Promise<void> {
    const { frame } = this;
    if (frame.hasAttribute('data-away')) { return; }
    frame.toggleAttribute('data-away', true);
    await new Promise(done => { setTimeout(done, ArenaPage.dark); });
  }
  private lights(): void { for (const dark of ['data-away', 'data-leaves']) { this.frame.toggleAttribute(dark, false); } }
  async comes({ arena, way }: WayTo): Promise<void> {
    const there = this.arenas.find(a => a.kind === arena);
    if (!there || this.passing) { return; }
    this.frame.toggleAttribute('data-leaves', true);
    if (arena === this.given.runs?.within) { await this.down(there, way); return; }
    this.passing = true;
    if (there === this.shown) {
      await this.dims();
      this.play!.enters(way);
      this.view.stands();
    } else { await this.show(there, way); }
    this.lights();
    this.passing = false;
    this.hands.headed();
    if (this.onward()) { this.go(); }
  }
  // Its name pressed: what it asks said again, and the whole of it seen, or whoever walks there again.
  private named(arena: Arena): void {
    if (this.passing) { return; }
    if (arena.kind === this.given.runs?.within) { void this.runs(); return; }
    if (arena !== this.shown) { void this.show(arena); return; }
    this.words();
    this.view.whole();
  }
  // What an arena asks of whoever is in it, said on coming in, and again when its name is pressed, and gone in a while
  // or as the picture is moved. The corner is otherwise the walker's own: who they are, in a line.
  private static readonly lasting = 7000;
  private words(): void {
    const { shown } = this;
    if (!shown) { return; }
    this.view.point();
    this.say(shown.name, [this.news || shown.asks]);
    this.news = '';
    this.fold(false);
    clearTimeout(this.until);
    this.until = window.setTimeout(this.rest.bind(this), ArenaPage.lasting);
    if (this.play?.people.by(this.play.walk.at)) { this.told(); }
  }
  private until = 0;
  private rest(): void {
    clearTimeout(this.until);
    this.until = 0;
    const { person } = this;
    if (person.tried) { this.asks(); return; }
    this.say(person.name, [this.life], { quiet: true });
  }
  // On a phone the card is its title alone while the picture is gone about, and open for what is pressed (arenas.css).
  private fold(fold = true): void {
    if (fold && this.until) { this.rest(); }
    this.card.toggleAttribute('data-folded', fold);
  }
  private get life(): string { const { left, figures: { hp } } = this.person; return ArenaWords.left(left, hp); }
  private moved(): void {
    this.climbs();
    this.nears();
    const { play } = this;
    if (play?.wakes) { this.given.acted({ does: 'wakes', to: play.wakes }); play.wakes = undefined; }
    if (play?.leads) { const { id, to } = play.leads; play.leads = undefined; this.given.acted({
      does: 'through', thing: id, to: to! });
    }
    if (this.byKeys || OwnEyes.asked) { this.beside(); } else { this.hands.again(); }
  }
  private look(point: Point): void {
    this.byKeys = false;
    this.view.peek(this.view.level.square(point));
    this.told(this.under(point));
  }
  private under(point: Point): Standing | undefined {
    return ArenaPicked.at(this.play?.pointed ?? [], this.view.level.square(point), this.view.level.scale);
  }
  // The floor pressed is walked to. A thing pressed is only looked at from far off; by it, it is put to its use, or
  // struck if it is loose, as a rat is that is near enough.
  private press(point: Point): void {
    const { play } = this, at = this.view.level.square(point), thing = this.under(point);
    if (!play || this.passing) { return; }
    this.look(point);
    this.fold(!thing);
    if (play.ratBy(at)) { play.turns(at); this.strike(); return; }
    if (thing && thing.what !== 'room') {
      this.puts(thing, at);
      return;
    }
    this.bound = this.view.storey(point);
    if (this.onward() || play.to(at)) { this.go(); }
  }
  // By a thing, it is put to its use, or struck if it is loose.
  private puts(thing: Standing, at: Point): void {
    const { play } = this;
    if (!play?.beside(thing.name) || this.passing) { return; }
    play.turns(at);
    if (play.thing(thing.name)) { this.strike(); } else { this.does(thing); }
  }
  // The same of what they look at themselves; and where that is nothing, a blow that way.
  private meant(): void {
    const at = this.play?.eyed;
    if (at) { this.puts(at, ArenaPicked.middle(at)); } else { this.strike(); }
  }
  private solid(): boolean { return !!this.play?.arena.storeyed?.solids; }
  private faces(): number | undefined { return this.play?.bearing.facing; }
  // On their way to a place on another storey: to the next stair of it, or to the place itself once they are there.
  private bound?: Bound | undefined;
  private onward(): boolean {
    const { bound, play } = this;
    if (!bound || !play) { return false; }
    if (bound.kind === play.arena.kind) { this.bound = undefined; return !!play.to(bound.at); }
    const way = this.route.first(play.arena, play.walk.at, bound);
    if (!way) { this.bound = undefined; }
    return !!way && !!play.to(ArenaRoute.end(way));
  }
  private strike(): void {
    const { play } = this, { looking: { way: [x, y] = [] } = {} } = OwnEyes;
    if (this.passing || !play) { return; }
    // From their own eyes a blow goes where they look.
    if (x !== undefined) { play.turns([play.walk.at[0] + x, play.walk.at[1] + y!]); }
    play.strike(); this.view.wake();
  }
  private use(): void {
    const { play } = this, at = OwnEyes.asked ? play?.eyed : play?.faced;
    if (!at || this.passing || (OwnEyes.asked && !play?.beside(at.name))) { return; }
    this.byKeys = true;
    this.beside();
    this.does(at);
  }
  stops(at: Point): string | undefined { return this.play?.loose.against(at)?.name; }
  // The act a thing is for is named and handed out, and never done here.
  private does(at: Standing): void {
    const act = ArenaUses.of(at, this.shown!, this)?.act;
    if (act && !this.play?.down) { this.given.acted(act); }
  }
  private walked(to: Point): void {
    this.play?.head(this.passing ? [0, 0] : to);
    if (to[0] || to[1]) { [this.byKeys, this.bound] = [true, undefined]; this.view.peek(); this.go(); }
  }
  private go(): void { this.view.lens.follow = this.play?.walk.at; this.view.wake(); }
  // By the keys, what they stand by is what is looked at.
  private beside(): void { this.told(OwnEyes.asked ? this.play?.eyed : this.play?.faced); }
  // What is looked at is outlined and said; where nothing is, the arena itself.
  // Whoever one could speak to is offered while nothing else is pointed at.
  private told(pointed?: Standing): void {
    const { shown, play: here } = this, at = pointed ?? (OwnEyes.asked ? undefined : here?.people.by(here.walk.at));
    this.view.point(at);
    // The arena's own words stand their while with nothing pointed at.
    if (!at) { if (!this.until) { this.rest(); } return; }
    clearTimeout(this.until);
    this.until = 0;
    if (this.reading?.thing === at.name) {
      const { held: { title, says, books = [] } } = this.reading;
      this.say(title, [...says, ...books.map(b => ArenaWords.spine(b))]);
      return;
    }
    this.reading = undefined;
    const { title, lines } = ArenaWords.of(at, shown?.pointed?.find(p => p.what === 'room' && p.name === at.room));
    const use = shown && ArenaUses.of(at, shown, this), { play } = this, thing = play?.thing(at.name);
    if (use?.act?.does === 'keeps') { this.asks(); return; }
    const hurt = thing && thing.left < thing.hp ? [ArenaWords.left(thing.left, thing.hp)] : [];
    this.say(use?.title ?? title, [...use?.lines ?? lines, ...hurt],
      { verb: play?.beside(at.name) ? use?.verb : undefined, goes: this.does.bind(this, at) });
  }
  // Whether what is tried is to be kept, for as long as that is not answered and nothing else is looked at.
  private asks(): void {
    const { person: { of, rules } } = this;
    this.say(`Be a ${of}?`, [rules[of]?.says ?? ''], { ways: [[`Be a ${of}`, this.keeps.bind(this)],
      ['Give it back', this.gives.bind(this)]] });
  }
  private said = '';
  // verb: what E does there, or a press of the word itself (goes), for whoever has no keys. ways: what may be
  // answered, each by its number too. Whoever is hurt has that said under anything else.
  private say(title: string, lines: readonly string[],
    { verb, goes, quiet = false, ways = [] }: { verb?: string; goes?: () => void; quiet?: boolean;
      ways?: readonly (readonly [string, () => void])[] } = {}): void {
    const { person } = this, hurt = !quiet && person.left < person.figures.hp;
    const said = [title, ...lines, verb, ...ways.map(w => w[0]), hurt && this.life].join('\n');
    if (said === this.said) { return; }
    this.said = said;
    this.card.toggleAttribute('data-quiet', quiet);
    const head = document.createElement('h1');
    head.textContent = title;
    this.card.replaceChildren(head, ...lines.map(l => ArenaPage.line(l)), ...verb ? [this.used(verb, goes)] : [],
      ...ways.map(([label, goes]) => this.button(label, goes)),
      ...hurt ? [ArenaPage.line(`${person.name}, ${this.life}`, 'arena-life')] : []);
  }
  private used(verb: string, goes?: () => void): HTMLElement {
    const press = this.button(verb, () => { this.frame.focus(); goes?.(); });
    press.className = 'arena-use';
    return press;
  }
  private static line(text: string, kind = ''): HTMLElement {
    return Object.assign(document.createElement('p'), { textContent: text, className: kind });
  }
}
