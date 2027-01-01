import type { Point } from 'kyr-cartographer';
import { ArenaHands } from './arena-hands';
import type { ArenaPainter } from './arena-painter';
import { ArenaPicked } from './arena-picked';
import { ArenaPlain } from './arena-plain';
import { ArenaNoteLine } from './arena-note-line';
import { ArenaNotes } from './arena-notes';
import { ArenaPerson, type Rules } from './arena-person';
import { ArenaPlay } from './arena-play';
import { ArenaTiles } from './arena-tiles';
import { ArenaMessenger } from './arena-messenger';
import { ArenaTalks } from './arena-talks';
import type { Arena, Errand, Held, Messenger, Standing, WayTo } from './arena-types';
import { ArenaUses, type Act } from './arena-uses';
import { ArenaView } from './arena-view';
import { ArenaWords } from './arena-words';

// What the page is given: the way back; whoever does what its acts name (DR-693); the rules' figures; what is laid
// over its picture; whoever would draw it before the plain painter does; the arena that is shown first, by its kind;
// and what else may be gone to from here, told which arena it was left from; on: of one that is gone about in now.
// game: the letters of the king's messenger, where those are carried; an arena's name is then left for it (opens).
export interface Given { leave(): void; acted(act: Act): void; rules?: Rules; first?: string;
  places?: readonly { name: string; on?: boolean; goes(from?: string): void }[];
  game?: Messenger | undefined; opens?(kind: string): void;
  painters?: readonly (() => ArenaPainter)[] }

// The page behind the title's sword (DR-686, OR-14119): the arenas there are, one of them drawn large, somebody who
// walks about in it, and a card for whatever of it is pointed at. It knows of no life and touches none.
export class ArenaPage {
  private readonly view: ArenaView;
  private readonly hands: ArenaHands;
  private readonly card = document.createElement('section');
  private readonly choice = document.createElement('nav');
  private readonly frame = document.createElement('div');
  private shown?: Arena;
  private play?: ArenaPlay;
  readonly person: ArenaPerson;
  // Each arena that has been come into, as it was left.
  private readonly plays: Record<string, ArenaPlay> = {};
  // Whether they are on their way from one arena to another.
  private passing = false;
  // Whether what is looked at is what whoever walks there stands by, the keys having walked them last.
  private byKeys = false;
  constructor(page: HTMLElement, readonly arenas: readonly Arena[], private readonly given: Given) {
    this.person = new ArenaPerson(given.rules);
    const { frame } = this, away = this.button('Back', given.leave);
    away.setAttribute('aria-label', 'Back to the title');
    Object.assign(frame, { className: 'arena-frame', tabIndex: -1 });
    this.card.className = 'arena-card';
    this.card.setAttribute('aria-live', 'polite');
    this.choice.className = 'arena-choice';
    this.choice.setAttribute('aria-label', 'The arenas');
    away.classList.add('arena-away');
    this.choice.append(...arenas.map(a => this.button(a.name, () => { this.named(a); frame.focus(); })),
      ...(given.places ?? []).map(p => this.placed(p)));
    page.append(frame, this.choice, this.card, away);
    this.view = new ArenaView(frame, this.moved.bind(this),
      [...given.painters ?? [], ArenaPage.plain]);
    this.hands = new ArenaHands(this.view, { look: this.look.bind(this), press: this.press.bind(this),
      walk: this.walked.bind(this), moved: this.fold.bind(this), strike: this.strike.bind(this),
      use: this.use.bind(this), again: this.again.bind(this),
      note: this.note.bind(this), copy: this.copy.bind(this), frames: this.view.measured.bind(this.view),
      effects: this.view.turned.bind(this.view) });
    window.addEventListener('keydown', this.keyed.bind(this));
    // A site built without its pictures has none to show, and says so.
    const first = arenas.find(a => a.kind === given.first) ?? arenas[0];
    if (first) { void this.show(first); } else { this.say('No arena has been drawn here.', []); }
  }
  private placed({ name, on, goes }: NonNullable<Given['places']>[number]): HTMLButtonElement {
    const b = this.button(name, () => {
      if (!on) { goes(this.shown?.kind); return; }
      this.words();
      this.view.whole();
      this.frame.focus();
    });
    b.setAttribute('aria-pressed', String(!!on));
    return b;
  }
  get game(): Messenger | undefined { return this.given.game; }
  private static plain(this: void): ArenaPainter { return new ArenaPlain(); }
  private button(label: string, press: () => void): HTMLButtonElement {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.addEventListener('click', press);
    return b;
  }
  private keyed(e: KeyboardEvent): void { if (e.key === 'Escape') { e.preventDefault(); this.given.leave(); } }
  // way: the one they came in by, where they came by one.
  async show(arena: Arena, way?: string): Promise<void> {
    const play = this.plays[arena.kind] ??= new ArenaPlay(arena, this.person);
    if (way === undefined) { this.turns(play); }
    await this.view.show(play, way === undefined ? undefined : this.passes.bind(this, play, way));
    for (const { to } of arena.spawns ?? []) {
      const next = this.arenas.find(a => a.kind === to?.arena);
      if (next) { ArenaTiles.warm(next); }
    }
    this.words();
  }
  // It is this one that is walked in from now on.
  private turns(play: ArenaPlay, way?: string): void {
    if (way !== undefined || play !== this.play) { play.enters(way); }
    [this.shown, this.play] = [play.arena, play];
    for (const [i, a] of this.arenas.entries()) {
      const named = this.choice.children[i] as HTMLElement;
      named.hidden = !!a.later && !this.plays[a.kind];
      named.setAttribute('aria-pressed', String(!this.game && a === play.arena));
    }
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
  // A letter given or had, and what is said with it.
  letter(act: Extract<Act, { does: 'letter' }>): void {
    this.person.letter(act);
    this.reads(act.thing, act.held);
    this.view.wake();
  }
  // What is carried, read again.
  private again(): void {
    const letter = ArenaTalks.carried(this.person, this.game);
    if (letter) { this.stays('The letter you carry', [letter.cover, letter.way]); }
  }
  // Said until they walk on or the mouse is on something, whatever they stand by; and whether anything is.
  private stays(title: string, lines: readonly string[]): void {
    this.saying(title, lines);
    [this.byKeys, this.staying] = [true, true];
  }
  private staying = false;
  private readonly notes = ArenaNotes.here();
  // The line that a note is being written in.
  private asked?: ArenaNoteLine | undefined;
  // What is looked at, and what the card calls it.
  private looked?: { at: Standing; title: string } | undefined;
  // A word of the player's own about that, or the arena where there is nothing.
  private note(): void {
    const { shown, play, card } = this;
    if (!shown || !play || this.asked) { return; }
    const { title, at: { name: of } } = this.looked ?? { title: shown.name, at: { name: shown.kind } };
    this.fold(false);
    card.toggleAttribute('data-noting', true);
    card.toggleAttribute('data-quiet', false);
    this.asked = new ArenaNoteLine(card, title, word => {
      if (word) { this.notes.keep({ title, of, arena: shown.kind, at: play.walk.at, word }); }
      [this.asked, this.said] = [undefined, ''];
      card.toggleAttribute('data-noting', false);
      this.stays(title, [word ? 'Your note is kept.' : 'No note is kept.']);
      this.frame.focus();
    });
  }
  private copy(): void {
    const { notes, notes: { many } } = this;
    if (!many) { this.stays('Your notes', ['None are kept yet. N keeps one of whatever you face.']); return; }
    void notes.copied().then(done => { this.stays('Your notes', [!done ? 'They could not be copied.'
      : many > 1 ? `All ${many} are copied, one to a line.` : 'The one there is has been copied.']); });
  }
  // Made somebody of a class.
  becomes(of: string): void {
    this.person.becomes(of);
    this.said = '';
    this.beside();
    this.view.wake();
  }
  // Gone to a way of another arena: the picture goes dark once that one is ready, and comes up again there.
  private static readonly dark = 150;
  private async dims(): Promise<void> {
    this.frame.toggleAttribute('data-away', true);
    await new Promise(done => { setTimeout(done, ArenaPage.dark); });
  }
  async comes({ arena, way }: WayTo): Promise<void> {
    const there = this.arenas.find(a => a.kind === arena);
    if (!there || this.passing) { return; }
    this.passing = true;
    if (there === this.shown) {
      await this.dims();
      this.play!.enters(way);
      this.view.stands();
    } else { await this.show(there, way); }
    this.frame.toggleAttribute('data-away', false);
    this.passing = false;
    this.hands.headed();
  }
  // Its name pressed: what it asks said again, and the whole of it seen, or whoever walks there again.
  private named(arena: Arena): void {
    if (this.passing) { return; }
    if (this.game) { this.given.opens?.(arena.kind); return; }
    if (arena !== this.shown) { void this.show(arena); return; }
    this.words();
    this.view.whole();
  }
  // What an arena asks of whoever is in it, said on coming in, and again when its name is pressed, and gone in a while
  // or as the picture is moved. The corner is otherwise the walker's own: who they are, in a line.
  private static readonly lasting = 7000;
  private words(): void {
    const { shown, game, person } = this;
    if (!shown) { return; }
    const first = game && !person.had(game.letters[0]!.id);
    if (!game) { this.saying(shown.name, [shown.asks]); }
    else { this.saying(first ? ArenaMessenger.named : shown.name, first ? [game.first,
      'N keeps a note of whatever you face, and C copies them all.'] : []); }
  }
  private saying(title: string, lines: readonly string[]): void {
    this.view.point();
    this.say(title, lines);
    this.fold(false);
    clearTimeout(this.until);
    this.until = window.setTimeout(this.rest.bind(this), ArenaPage.lasting);
  }
  private until = 0;
  private rest(): void {
    clearTimeout(this.until);
    this.until = 0;
    const letter = ArenaTalks.carried(this.person, this.game);
    if (letter) { this.say(letter.cover, [], { verb: 'Read it again', key: 'R', quiet: true }); return; }
    this.say(this.person.name, [this.life], { quiet: true });
  }
  // On a phone the card is its title alone while the picture is gone about, and open for what is pressed (arenas.css).
  private fold(fold = true): void {
    if (fold && this.until) { this.rest(); }
    this.card.toggleAttribute('data-folded', fold);
  }
  private get life(): string { const { left, figures: { hp } } = this.person; return ArenaWords.left(left, hp); }
  private moved(): void {
    const { play } = this;
    if (play?.wakes) { this.given.acted({ does: 'wakes', to: play.wakes }); play.wakes = undefined; }
    if (play?.leads) { const { id, to } = play.leads; play.leads = undefined; this.given.acted({ does: 'through', thing: id, to: to! }); }
    if (this.byKeys) { this.beside(); } else { this.hands.again(); }
  }
  private look(point: Point): void {
    this.byKeys = false;
    this.view.peek(this.view.lens.square(point));
    this.told(this.under(point));
  }
  private under(point: Point): Standing | undefined {
    return ArenaPicked.at(this.play?.pointed ?? [], this.view.lens.square(point), this.view.lens.scale);
  }
  // The floor pressed is walked to. A thing pressed is only looked at from far off; by it, it is put to its use, or
  // struck if it is loose, as a rat is that is near enough.
  private press(point: Point): void {
    const { play } = this, at = this.view.lens.square(point), thing = this.under(point);
    if (!play || this.passing) { return; }
    this.look(point);
    this.fold(!thing);
    if (play.ratBy(at)) { play.turns(at); this.strike(); return; }
    if (thing && thing.what !== 'room') {
      if (!play.beside(thing.name)) { return; }
      play.turns(at);
      if (play.thing(thing.name)) { this.strike(); } else { this.does(thing); }
      return;
    }
    if (play.to(at)) { this.go(); }
  }
  private strike(): void { if (!this.passing) { this.play?.strike(); this.view.wake(); } }
  private use(): void {
    const at = this.play?.faced;
    if (!at || this.passing) { return; }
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
    if (to[0] || to[1]) { this.byKeys = true; this.view.peek(); this.go(); }
  }
  private go(): void { this.view.lens.follow = this.play?.walk.at; this.view.wake(); }
  // By the keys, what they stand by is what is looked at.
  private beside(): void { this.told(this.play?.faced); }
  // What is looked at is outlined and said; where nothing is, the arena itself.
  private told(at?: Standing): void {
    this.staying &&= this.byKeys && !this.play?.walk.moving;
    if (this.staying) { return; }
    const { shown } = this;
    this.view.point(this.play?.folk.ringed(at));
    // The arena's own words stand their while with nothing pointed at.
    this.looked = undefined;
    if (!at) { if (!this.until) { this.rest(); } return; }
    clearTimeout(this.until);
    this.until = 0;
    if (this.reading?.thing === at.name) {
      const { held: { title, says, books = [] } } = this.reading;
      this.looked = { at, title };
      this.say(title, [...says, ...books.map(b => ArenaWords.spine(b))]);
      return;
    }
    this.reading = undefined;
    const { title, lines } = ArenaWords.of(at, shown?.pointed?.find(p => p.what === 'room' && p.name === at.room));
    const use = shown && ArenaUses.of(at, shown, this), { play } = this, thing = play?.thing(at.name);
    const hurt = thing && thing.left < thing.hp ? [ArenaWords.left(thing.left, thing.hp)] : [];
    this.looked = { at, title: use?.title ?? title };
    this.say(use?.title ?? title, [...use?.lines ?? lines, ...hurt],
      { verb: play?.beside(at.name) ? use?.verb : undefined });
  }
  private said = '';
  // verb: what E does there, or another key. Whoever is hurt has that said under anything else.
  private say(title: string, lines: readonly string[],
    { verb, key = 'E', quiet = false }: { verb?: string; key?: string; quiet?: boolean } = {}): void {
    if (this.asked) { return; }
    const { person } = this, hurt = !quiet && person.left < person.figures.hp;
    const said = [title, ...lines, verb, hurt && this.life].join('\n');
    if (said === this.said) { return; }
    this.said = said;
    this.card.toggleAttribute('data-quiet', quiet);
    const head = document.createElement('h1');
    head.textContent = title;
    this.card.replaceChildren(head, ...lines.map(l => ArenaPage.line(l)), ...verb ? [ArenaPage.used(verb, key)] : [],
      ...hurt ? [ArenaPage.line(`${person.name}, ${this.life}`, 'arena-life')] : []);
  }
  private static used(verb: string, key: string): HTMLElement {
    const line = this.line(verb, 'arena-use');
    line.dataset['key'] = key;
    return line;
  }
  private static line(text: string, kind = ''): HTMLElement {
    return Object.assign(document.createElement('p'), { textContent: text, className: kind });
  }
}
