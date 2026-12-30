import type { CreationEdge, StepPage } from './creation-pages';
import { SchoolPages } from './school-pages';
import { Rolls } from '../rules/rolls';
import { CreationDefaults } from './creation-defaults';
import { BackgroundCatalog } from '../rules/background-catalog';
import { CreationRules } from './creation-rules';
import { Words } from '../presentation/words';
import type { Catalog, CatalogEntry, Figure, Member, Setting } from './protocol';
import type { PageHints } from './opening-pages';
import { CreationLots } from './creation-lots';
import { CreationSpells, type SpellStepId } from './creation-spells';
import { CreationEntries } from './creation-entries';
import { CreationReview, type Reviewed } from './creation-review';
import { Presses, type Press } from '../presentation/press';
import { CreationOffers } from './creation-offers';
import { StandingCallings } from './standing-callings';
import { Circumstances } from './circumstances';
import { CardDraw, type DrawnFace } from './card-draw';

// One card of a step: what it is, in a few words and a sentence, the group it is shown under (a trade's kind), and why
// it cannot be taken, where it cannot (a way an elf may not take).
// emblem: the id of its emblem (see Emblems), drawn as a line glyph on the page and as its character in text (Signs).
// aside: the few words a page sets beside its name (a sign's month, a way of presenting's words); say: the sentence it
// is considered by, where that is not its line (a people's first sentence); whole: that sentence tells what the aside
// does too (a perk's), so that a page saying the two together says the one (OR-12769).
// entry: what the reference says of it (the handbook's own entry: its facts and rules), for a client to set beside the
// choice as it is considered (the owner, 17 November: "hovering over Elf shows the details for elves"; PA-05).
// figure: its small figure (a calling's), where the setting draws one (Figure); art: its emblem, a picture (a path
// among the paintings: a calling's), for an instrument that draws the step.
// face: a card of the draw as it lies (CardDraw: face down, or turned over to its face and its two plain lines).
export interface CreationCard {
  id: string; name: string; line?: string; text?: string; group?: string; shut?: string; emblem?: string;
  aside?: string; say?: string; whole?: true; entry?: CreationEntry; figure?: Figure; face?: DrawnFace; art?: string;
}
// play: what it is in play, in a line (a people's qualities as a stat line, a calling's hit die and armour: see
// CreationEntries), set under its name.
// groups: things listed under the entry, a heading over each, each by its emblem, its name and a line (the spells a
// school sets out knowing, at will and at first level); after: a line under them (those known now, cast later).
// text: its words as the encyclopedia has them, each under its head where it has one (a people's description, then
// how they look and live), and book: the encyclopedia's section it is a page of (Ancestries), for a client that sets
// it as that page (OR-1801).
// gives: what it gives in play besides, as facts read from the rules (a people's callings, the ways shut to it), set
// with play and the groups before the reference's other facts (OR-1973: a people's card had put its life and numbers
// where what it gives had stood).
// scores: the six qualities and what it adds to each, for a stat block's row (a people's, a calling's).
// statbox, levels and ways: a calling's page, a page deep (CallingPage, OR-2513): its statbox's lines under the six,
// its levels from the first, and its ways, the small traits chosen at the making.
export interface CreationEntry {
  facts: [string, string][]; rules: string[]; play?: string; text?: { heading?: string; text: string }[]; book?: string;
  gives?: [string, string][]; scores?: [string, number][];
  statbox?: [string, string][]; levels?: NonNullable<CatalogEntry['levels']>; ways?: NonNullable<CatalogEntry['ways']>;
  groups?: { heading: string; rows: { id: string; name: string; line: string; emblem?: string }[] }[]; after?: string;
}
// How a step is best drawn, a hint every client may take or leave (the owner, 17 November: the engine says the
// question, its options and how they may be shown; no client keeps a page of its own per step): as cards (a people,
// a calling), as rows, as one dense list (the names of a people, creation's one exception to four in view), or as
// rows over the sky they are signs of (the observatory), or as figures: borderless cards, each its small figure beside
// its name, lit when considered and grey otherwise (the callings, where each has one: the owner, 28 November, evening);
// or as a draw: the cards dealt, drawn large side by side (one at a time on a phone), each face down until a press
// turns it over, its face and its two plain lines then as large as its name (CardDraw; the owner, 1 December); or as
// large cards, as large as the page gives them, the question over them and nothing beside them (how one presents: the
// owner, 28 December, "a very simple screen -- basically just those three as large cards"; OR-13304).
export type CreationPresent = 'cards' | 'rows' | 'list' | 'sky' | 'figures' | 'draw' | 'large';
export type CreationStepId = 'you' | 'sign' | 'standing' | 'calling' | 'specialty' | 'minor' | 'before' | 'trade' | 'perk'
  | 'card' | 'presenting' | 'name' | SpellStepId;
// What may be chosen besides a step's card, behind Details (the page's own rules once: workflow-parity's first rows):
// a trade by name within the kind of life; the weapon in hand; two qualities' rolls changed over ("a:b"); the rolls
// thrown again; and the first spells known ("a,b,c").
// A name taken from the table of names (drawn) is borne but still the table's: a new people or way of presenting draws
// again over it, as over a name never written.
// back and onward move between the steps (the flow keeps where it stands); roll deals another hand of a step's options
// (the names of a people). origin is where the life begins, named outside the making (a tester's ?origin=): no step
// asks it (OB-16).
// to: straight to a step by its id, as the review before setting out goes back to one (OR-1975).
// face: a card of the draw turned over, to be read (CardDraw), by its id. likeness: another of the faces the life could
// have (CreationPortrait.another).
export type CreationChoice = CreationStepId | 'trade' | 'weapon' | 'place' | 'reroll' | 'spells' | 'drawn' | 'back'
  | 'onward' | 'roll' | 'origin' | 'to' | 'page' | 'face' | 'likeness';
// One step of making the protagonist: its question, its cards, which is chosen, and for the name the names drawn.
// cards: every card, the four the step leads with first (the owner, 14 November: four promoted on every surface, the
// rest reachable); a client shows the first four and offers the rest, numbered as they stand, unless all (every card
// at once: they are few, or a list). write: a field to write one's own in, by its placeholder; roll: the act that
// deals another hand of the cards, by its aside; again: that act's words, as it truly does it (OR-1274): "Roll again"
// where the hand is drawn (the names), "More…" where it is the next of a list in its order (the trades, best suited
// first), never a draw promised that is not made.
// leads: what the next step asks hangs on the card chosen here (the calling's art, the kind's trades, the names for
// how one presents), so a client waits for the engine's answer before going on, never showing the next step as it
// stood before.
// emblems: each card's emblem is drawn beside its name, whatever the step is drawn as (a school's, a spell's school).
// from: the page it is opened from and goes back to, for a step nobody is asked on the way (a caster's first spells,
// opened from setting out: CreationSpells).
export interface CreationStep {
  id: CreationStepId; ask: string; cards: CreationCard[]; chosen?: string; names?: string[]; present: CreationPresent;
  all?: boolean; write?: string; roll?: string; again?: string; leads?: boolean; emblems?: boolean;
  from?: 'go';
  // What the life would set out with at this step unchosen (drawn or defaulted, OR-1684): not shown as chosen, but what
  // a client that takes a step's own answer (the terminal's Enter) takes, as setting out at once does.
  drawn?: string;
  // How a choice is made, said once, at the first step: a press reads a row, a hold takes it (OR-255, OR-1975).
  how?: string;
  // How its cards are taken (Press, OR-1975): held, where the choice is consequential (CreationReview.press); unsaid, a
  // press takes one.
  press?: Press;
  // Where the step stands in the making, and how many steps there are with setting out the last (OR-1136, the third
  // review: the steps had looked alike, and nothing said how far through the player was): a hint every client draws
  // quietly (the page over its question, the terminal on the line before it).
  place?: { at: number; of: number };
  // Where the page is to be the question and its cards alone, the words of the one small arrow that unfolds the rest of
  // it: where the making stands, what the choice is for and how it is made, and the ways out (OR-13304). A client that
  // draws no such page says the step whole.
  fold?: string;
  // Its cards a page at a time, as the engine holds the page turned to (CreationPages, OR-2411); set by the engine's
  // making (EngineCreation.state) on every step.
  page?: StepPage;
  // Its ways out (CreationPages.edges, OR-2411): Back, or Another country at the first, and Set out now.
  edges?: CreationEdge[];
  // What the step's page is drawn with (PageHints): the making's sky behind it (CreationFlow.hints), and the stars
  // it is read through where it asks the sky. Given every step by steps().
  hints?: PageHints;
}

// Making the protagonist, one flow for every client. The engine says the steps in order, each with its question and
// its cards and which is chosen, and what choosing a card settles. A client only shows the cards and says which was
// chosen: the page as its decks, the terminal as numbered lines (the owner, 14 November: "presenting a set of cards to
// the player should be a basic engine capability… the creation script should not be defined per-client").
// The rules of a choice are the page's own as they stood: a people narrows its callings; a calling clears its way,
// spells, weapon and trade and places the rolls where it wants them; how one presents draws a name again until one is
// written (see CreationDefaults).
export class CreationFlow {
  readonly member: Member;
  origin?: string;
  // Who stood across the title before this life was made, where any did (EngineCreation.seen).
  seen?: readonly string[];
  named = false;
  // A name written that someone of the country has already (Setting.held), refused, and said at the name (OR-4544).
  private refused?: string;
  // Whether the reason for having come was named (a tester's address or a spec: no step asks it); else the world
  // gives it at setting out, as the life's circumstance (see circumstance).
  private asked = false;
  // Whether the player chose what the life did before (its kind of life), which the circumstance follows.
  private past = false;
  // Whether the trade within it was chosen too (the life then says it: "Once a sailor").
  private traded = false;
  // The sign the life was first drawn under: the signs turn from it, and never from the one chosen since.
  private readonly drawnSign?: string;
  // Who the life is to the draw (CardDraw): the country and the name it was begun with, whatever is chosen since; and
  // the cards dealt it that have been turned over.
  private readonly key: string;
  private readonly turned = new Set<string>();
  // The step the making stands at ('go': setting out), and the hands of names dealt since the people or the way of
  // presenting last changed.
  private at?: CreationStepId | 'go';
  // The first spell being changed for another, while one is (CreationSpells).
  private instead?: string;
  private rolls = 0;
  // Who one is, chosen by the player (the owner's playtest, 26 November, OR-1272: ancestry and presentation had shown
  // as chosen before they were): until a step is chosen, none of its cards is marked chosen. So of every step (the
  // owner's play, 27 November, OR-1684: "Things were pre-selected that might have been 'good' but it wasn't clear why
  // they were selected"): what a life would set out with unchosen is drawn or defaulted, never suggested for a reason,
  // so it is not shown as chosen. Set out at once, a life is still what they make it; the cards that suit the calling
  // still lead (ranked).
  private readonly owned = new Set<CreationChoice>();
  // The hands of trades dealt since the kind of life last changed (see trades).
  private dealt = 0;
  // Gone back to a step from the review before setting out ('to'): a choice made there comes back to setting out,
  // unless what is asked next hangs on it (a new calling's way), which is asked on the way (OR-1975).
  private revising = false;
  // The catalog as the setting offers it (CreationOffers): the reference game's core, or the whole.
  readonly catalog: Catalog;
  constructor(readonly setting: Setting, catalog: Catalog, member = setting.party[0]!) {
    this.catalog = CreationOffers.narrowed(catalog, setting.offers);
    this.member = structuredClone(member);
    this.offered();
    // Born under a sign until another is chosen: one of the sky's, drawn by the country and the name.
    const signs = catalog.signs, drawn = [...`${setting.title}${member.name ?? ''}`].reduce((n, ch) => n + ch.charCodeAt(0), 0);
    if (signs.length && !this.member.sign) { this.member.sign = signs[drawn % signs.length]!.id; }
    // Never one that begins the life somewhere of its own: that is chosen, not dealt (OR-10895).
    if (!this.member.perk) { CreationLots.gift(this.catalog, this.member, `${setting.title}${member.name ?? ''}`); }
    this.drawnSign = this.member.sign;
    this.key = `${setting.title}|${member.name ?? ''}`;
  }
  // The life begun as the setting offers it: a people not offered gives way to the first that is, named again as they
  // name their own, and a calling not offered to the first offered, as creation's rules take a calling.
  private offered() {
    const m = this.member, { people, calling } = CreationOffers.held(m, this.catalog);
    if (people) { m.name = CreationDefaults.names(m, this.setting)[0] ?? m.name; }
    if (calling) { CreationFlow.changed(m, this.catalog, 'classId', calling); }
  }
  // The reason for having come is not asked: the world gives it, as where the life begins (the owner, 17 November:
  // "remove the abstract origin-quest selection in favor of diegetic starting circumstances"; see circumstance).
  // A step's card shown as chosen, once the player has chosen at that step (OR-1272, OR-1684).
  private mine(step: CreationChoice, value?: string): { chosen?: string; drawn?: string } {
    return value === undefined ? {} : this.owned.has(step) ? { chosen: value } : { drawn: value };
  }
  steps(): CreationStep[] {
    // Not the steps the setting leaves unasked (the life before and its trade: the owner, 28 November, evening,
    // OR-2227: "must be answered diegetically or not at all"), their answers drawn as a life set out at once draws
    // them. The rest in order of how each is taken, the presses before the holds, so that the making teaches its
    // grammar in turn (OR-2228), each kept in its own order within.
    const unasked = this.setting.offers?.unasked ?? [];
    const all = this.unranked().filter(step => CreationFlow.asking(step) && !unasked.includes(step.id))
      .map((step, i) => ({ step, i, weight: Presses.weight(CreationReview.press(step.id)) }))
      .sort((a, b) => a.weight - b.weight || a.i - b.i).map(x => x.step);
    // How a choice is made is said at the first step taken each way (CreationReview.hows).
    return all.map((step, i) => {
      const press = CreationReview.press(step.id), weight = Presses.weight(press);
      const first = all.findIndex(x => Presses.weight(CreationReview.press(x.id)) === weight) === i;
      const how = step.how ?? (first ? weight ? CreationReview.hows.hold : CreationReview.hows.tap : undefined);
      return { ...step, ...how ? { how } : {}, cards: this.ranked(step),
        place: { at: i + 1, of: all.length + 1 },
        hints: CreationReview.hinted(step, CreationFlow.hints),
        ...press ? { press } : {}, ...CreationFlow.leading.includes(step.id) ? { leads: true } : {} };
    });
  }
  // Whether a step asks anything: one with a single card and no field to write in is not shown, its card simply
  // taken (the reference game's one people: CreationOffers), never a page with one option on it.
  private static asking(step: CreationStep): boolean {
    return step.cards.length > 1 || !!step.write;
  }
  // How one presents leads too: the names asked next are drawn for it, and the page going on before the engine's answer
  // had shown the hand drawn before (a woman's names) and then swapped in the new (OR-119: the names page flickering).
  // And the standing one is born to: a commoner is asked no calling (OR-8850), and the callings had stood there until
  // the engine answered, for a press meant for the step before to fall on.
  static readonly leading: CreationStepId[] = ['standing', 'calling', 'specialty', 'minor', 'before', 'presenting'];
  // What every page of the making is drawn over, setting out's too (the owner, 28 December: "Maybe the 'cosmic'
  // background should be for _every_ page in the painted creation flow"; OR-13303): the night sky its signs are read
  // in, never a painting (OR-1800), into which New Game let the title's fire go (DR-533). It took the place of the
  // black curtain and its embers (27 November).
  static readonly hints: PageHints = { backdrop: 'sky' };
  // Where the making stands: the step asked now (the first until another), or setting out.
  current(): CreationStepId | 'go' {
    const ids = this.steps().map(x => x.id);
    return this.at === 'go' || this.spells().length || (this.at && ids.includes(this.at)) ? this.at! : ids[0] ?? 'go';
  }
  // What each step took, or would set out with unchosen, for the review before setting out (CreationReview).
  review(): Reviewed[] { return CreationReview.review(this.steps(), this.member.name); }
  // The step a step on, or back (from setting out, the last step); back from the first, none.
  beside(by: 1 | -1): CreationStepId | 'go' | undefined {
    if (this.spells().length) { return this.instead ? 'learn' : 'go'; }
    const ids: (CreationStepId | 'go')[] = [...this.steps().map(x => x.id), 'go'], i = ids.indexOf(this.current());
    return ids[Math.min(ids.length - 1, i + by)];
  }
  private move(by: 1 | -1) { this.at = this.beside(by) ?? this.at; this.instead = undefined; }
  // Where a card chosen at the step asked goes on to: the next step, or back to setting out where it was revised.
  next(): CreationStepId | 'go' {
    const here = this.current();
    return this.revising && here !== 'go' && !CreationFlow.leading.includes(here) ? 'go' : this.beside(1) ?? 'go';
  }
  private onward() { const to = this.next(); if (to === 'go') { this.revising = false; } this.at = to; }
  // Where the life begins: the reason chosen by hand where one was; else, where the player chose what the life did
  // before, a circumstance of that kind of life (one who came over the hills with their trade), drawn among them by
  // the country and the life so that lives made differently begin differently; else the country's first.
  circumstance(): string | undefined {
    const origins = this.setting.origins ?? [];
    if (this.asked || !origins.length) { return this.origin; }
    const kind = this.past ? this.kindOf(this.member.backgroundId) : undefined;
    // A life begins so for its own background's kind of past, and for any its manifest names (`kinds`).
    const own = kind ? origins.filter(o => o.kinds?.includes(kind)
      || (o.background && this.kindOf(o.background) === kind))
      : Circumstances.drawing(this.setting) ? Circumstances.fitting(this.setting, this.member) : [];
    if (!own.length) { return origins[0]!.id; }
    const m = this.member, key = `${this.setting.title}|${m.raceId}|${m.classId}|${m.backgroundId ?? ''}|${m.pronouns ?? ''}`;
    const n = [...key].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
    return own[kind ? n % own.length : Circumstances.drawn(key, m, own.length)]!.id;
  }
  // A step's cards in the order it leads with them, where it has more than four: of peoples, those of this country
  // (its names are theirs); of kinds of life, those best suited to the calling (as a trade of the kind is chosen);
  // and the rest as the catalog gives them. Never by what is chosen: a card chosen had leapt to the front, and the
  // deck reshuffled under the player's hand at every press (the owner, 14 November).
  private ranked(step: CreationStep): CreationCard[] {
    // Four or fewer are all shown, in their own order (she, he, neither); so is a set shown whole (the twelve signs in
    // the months' order, as the zodiac beside them stands: FM-02).
    if (step.cards.length <= 4 || step.id === 'sign' || step.id === 'name' || step.id === 'trade') { return step.cards; }
    return step.cards.map((card, i) => ({ card, i, score: this.score(step, card) }))
      .sort((x, y) => y.score - x.score || x.i - y.i).map(x => x.card);
  }
  private score(step: CreationStep, card: CreationCard): number {
    const c = this.catalog, wants = c.callings.find(x => x.id === this.member.classId)?.qualities ?? {};
    const suits = step.id === 'before' ? Math.max(0, ...c.backgrounds.filter(b => b.kind === card.id)
      .map(b => CreationFlow.fit(b.qualities, wants))) : 0;
    const here = step.id === 'you' && Object.hasOwn(this.setting.names ?? {}, card.id);
    // Of signs, those of the months following the one the life was drawn under, as the sky turns.
    const ids = step.cards.map(x => x.id), from = ids.indexOf(this.drawnSign ?? '');
    const turning = step.id === 'sign' && from >= 0 ? ids.length - ((ids.indexOf(card.id) - from + ids.length) % ids.length) : 0;
    return (here ? 1e6 : 0) + suits + turning;
  }
  // Coming to a row (the pointer over it, the arrow keys on it) or pressing it tells of it beside the question; holding
  // it takes it and goes on. Said nowhere, the first cold play's reader pressed Catfolk to read of it, and it was
  // chosen (OR-255, P2, P4); a tap had then still taken a sign blind on a phone (OR-1975).
  static readonly how = CreationReview.how;
  private unranked(): CreationStep[] {
    const c = this.catalog, m = this.member, people = c.ancestries.find(a => a.id === m.raceId);
    const open = c.backgrounds.filter(b => !b.calling || b.calling === m.classId);
    return [
      { id: 'you', ask: 'Choose your ancestry', present: 'cards',
        ...this.owned.has('you') ? { chosen: m.raceId } : {},
        cards: c.ancestries.map(a => ({ id: a.id,
        name: a.name, line: a.line, text: a.text, emblem: a.id, ...CreationFlow.said(a),
        ...CreationFlow.has(CardDraw.marked(c, CreationEntries.people(a, c.callings), a.difficult)) })) },
      // How one presents, second, before anything named for who one is (the owner, 19 November: "you can be a male
      // abbess"): a trade's word, an abbot or an abbess, is said for the one choosing it.
      { id: 'presenting', ask: 'How do you present?', present: 'large', all: true, emblems: true, fold: 'The rest of the page',
        ...this.owned.has('presenting') ? { chosen: m.pronouns } : {},
        cards: CreationFlow.presenting.map(([id, name, aside]) => ({ id, name, aside, emblem: `as_${id}`,
          say: 'The words the world will speak of you in.' })) },
      // The sky they were born under (data/imbar/sky.json): a sign of Imbar's own months, which the world can read in
      // them. A page may draw it as a sky; the terminal names it. The owner, 14 November: the observatory (TO-04).
      // All twelve at once, the whole zodiac beside them (FM-02: a fixed set's instrument, the four's exception).
      { id: 'sign', ask: 'Under which stars were you born?', present: 'sky', all: true, ...this.mine('sign', m.sign), cards: c.signs.map(x => ({
        id: x.id, name: x.name.replace(/^the /, 'The '), line: `${x.month}: ${x.line}`, emblem: x.id, aside: x.month,
        say: x.line, ...CreationFlow.has(x.entry) })) },
      ...this.standing(),
      // The calling as rows, each by its emblem: the cards are the ancestry's alone (the owner, 27 November: "use the
      // card very sparingly"; OR-1801). Where every calling offered has its small figure, as figures (the owner, 28
      // November, evening: "little icons in the game for selecting the class … simple cards (no borders, just a
      // subtitle with what they are)").
      CreationFlow.figured({ id: 'calling', ask: 'Choose your calling', present: 'rows', emblems: true,
        ...this.mine('calling', m.classId), cards: c.callings.filter(x => StandingCallings.offered(c, m.standing, x.id)
          && (!people || people.callings.includes(x.id) || StandingCallings.own(c, m.standing) === x.id))
          .map(x => ({ id: x.id, name: x.name, line: x.line, text: x.text, emblem: x.id,
          ...x.figure ? { figure: x.figure } : {}, ...x.art ? { art: x.art } : {}, ...CreationFlow.said(x),
          ...CreationFlow.has(CreationEntries.calling(x)) })) }),
      ...SchoolPages.of(c, m, this.calling(), { at: this.at, picked: this.mine('specialty', m.traits?.[0]) }),
      // Every kind of life at once, each said by what it is and beside it the reference's entry (the owner, 18
      // November, OR-88: "it's reasonable to show all of them rather than force multiple pages… some indication from
      // the encyclopedia of what the choice means"); then the trade within it, asked in its own words (OR-90).
      { id: 'before', ask: 'What did you do before this?', present: 'list', all: true,
        ...this.mine('before', open.find(b => b.id === m.backgroundId)?.kind),
        cards: c.kinds.filter(k => open.some(b => b.kind === k.id))
          .map(k => ({ id: k.id, name: k.name, line: k.does, emblem: `life_${k.id}`, ...k.life ? { say: k.life } : {},
            ...CreationFlow.has(CardDraw.marked(c, k.entry, k.difficult)) })) },
      ...this.trades(),
      ...this.card(),
      // The names of your people as one list, a hand of them at a time (creation's one dense menu: the owner, 17
      // November), another hand dealt on asking, and a field to write your own in.
      { id: 'name', ask: this.refused ? `Someone here is called ${this.refused}: choose another name` : 'Choose your name',
        present: 'list', all: true, ...this.mine('name', m.name),
        write: 'Or write your own',
        roll: 'other names of your people', again: 'Roll again', cards: CreationDefaults.table(m, this.setting, this.rolls)
          .map(name => ({ id: name, name, say: '' })), names: CreationDefaults.names(m, this.setting) },
      // A perk, the last thing chosen before the life made is shown (OR-153, DR-383).
      ...c.perks?.length ? [{ ...CreationLots.step(c, m, this.setting.title), ...this.mine('perk', m.perk) }] : [],
    ];
  }
  // The lot the life begins in, where the setting offers standings (the owner, 29 November, evening: "a phase of
  // creation dedicated to picking this";
  // doc/design/direction-2026-11-29-standing.md (archived: docs-prune-2026-12-28)): each by what it holds and owes
  // in a line, and the reference's facts of it (its purse, its kit, who knows the name, what it owes and reaches),
  // from the easiest; taken by a hold. Unchosen, a hero's: today's start, what a life set out at once is.
  private standing(): CreationStep[] {
    const all = this.catalog.standings ?? [];
    if (!all.length) { return []; }
    return [{ id: 'standing', ask: 'Choose your standing', present: 'rows', all: true,
      ...this.mine('standing', this.member.standing ?? CreationFlow.unborn), cards: all.map(x => ({ id: x.id,
        name: x.name, line: x.line, say: x.say,
        ...CreationFlow.has(CardDraw.marked(this.catalog, { facts: x.facts, rules: [] }, x.difficult)) })) }];
  }
  static readonly unborn = 'hero';
  // A card drawn at the making, or none, where the life is offered one (CardDraw: a mystical life, or one with a
  // difficult choice in it; the owner, 1 December): the three dealt, each face down until turned over, taken by a hold;
  // and Set the cards aside, what a life set out at once is given (a card is a debt as well as a gift, and is never
  // pressed on anyone).
  private card(): CreationStep[] {
    return CardDraw.steps(this.drawnCards(), this.turned).map(s => ({ ...s, ...this.mine('card', this.member.charm
      ?? CreationFlow.without) }));
  }
  private drawnCards() {
    return CardDraw.dealt(this.catalog, this.member, this.key, this.setting.offers?.unasked ?? []);
  }
  static readonly without = CardDraw.aside;
  // The first spells changed, where whoever plays has asked to at setting out (CreationSpells): the page asked, none
  // while the making stands anywhere else.
  spells(): CreationStep[] {
    return CreationSpells.asked({ at: this.at, instead: this.instead }, this.member, this.calling(),
      CreationFlow.hints);
  }
  // The row at setting out that opens it.
  learn(): { label: string } | undefined { return CreationSpells.row(this.member, this.calling()); }
  private calling() { return this.catalog.callings.find(x => x.id === this.member.classId); }
  // The trade within the kind of life chosen (once it is chosen), asked in the kind's own words ("What did you do on
  // the water?"), a hand of them at a time, the one best suited to the calling first (the calling's own, where it has
  // one of the kind).
  private trades(): CreationStep[] {
    const c = this.catalog, m = this.member, was = c.backgrounds.find(b => b.id === m.backgroundId);
    const kind = c.kinds.find(k => k.id === was?.kind);
    const wants = c.callings.find(x => x.id === m.classId)?.qualities ?? {};
    const of = c.backgrounds.filter(b => b.kind === kind?.id && (!b.calling || b.calling === m.classId))
      .sort((a, b) => Number(!!b.calling) - Number(!!a.calling) || CreationFlow.fit(b.qualities, wants)
        - CreationFlow.fit(a.qualities, wants) || a.name.localeCompare(b.name));
    if (!this.past || !kind || of.length < 2) { return []; }
    const hand = CreationDefaults.hand(of, this.dealt, CreationFlow.trades);
    return [{ id: 'trade', ask: kind.asks ?? 'What did you do before this?', present: 'list', all: true, ...this.mine('trade', was!.id),
      ...hand.length < of.length ? { roll: 'other trades', again: 'More…' } : {}, cards: hand.map(b => ({ id: b.id, emblem: `life_${kind.id}`,
        name: BackgroundCatalog.called(b, m.pronouns), say: b.text && `${Words.upper(b.text)}.`,
        ...CreationFlow.has(CardDraw.marked(c, CreationEntries.trade(b), b.difficult)) })) }];
  }
  static readonly trades = 8;
  // The life chosen, in a few sentences, its way in its noun, as setting out tells it: "An elf abjurer. Before this,
  // scholarship. A battleaxe in hand." In the words creation showed (M22's review: "abjurer" and "artificer", which no
  // page had said): the calling as chosen, unless a specialty was chosen too; the kind of life before, as the step
  // named it, not the trade filled in for it. Why the life came is the world's to give at setting out, not told here.
  life(): string[] {
    const catalog = this.catalog, m = this.member, people = catalog.ancestries.find(a => a.id === m.raceId);
    const calling = this.calling(), special = calling?.specializations.find(t => t.id === m.traits?.[0]);
    const held = m.weapon ?? (calling && CreationRules.best(calling.weapons, m, catalog)?.id);
    const weapon = calling?.weapons.find(w => w.id === held);
    const origin = this.asked ? this.setting.origins?.find(o => o.id === this.origin) : undefined;
    const was = catalog.backgrounds.find(b => b.id === m.backgroundId);
    const life = was && catalog.kinds.find(k => k.id === was.kind);
    const chosen = !!m.traits?.[0] && this.steps().some(x => x.id === 'specialty');
    const who = [people?.name.toLowerCase(), (chosen && special?.who) || calling?.name.toLowerCase()].filter(Boolean)
      .join(' ');
    return [`${Words.upper(who ? Words.article(who) : 'someone')}.`,
      ...origin ? [`${Words.upper(origin.title.replace(/\.$/, ''))}.`] : [],
      ...life && !this.traded ? [`Before this, ${life.name.toLowerCase()}.`] : was
        ? [`Once ${Words.article(BackgroundCatalog.called(was, m.pronouns).toLowerCase())}.`] : [],
      ...this.learn() ? [CreationSpells.heart(m, calling)] : [],
      CreationFlow.hand((weapon && catalog.perks?.find(p => p.id === m.perk)?.hand)
        ?? catalog.standings?.find(x => x.id === m.standing)?.carries ?? weapon?.name.toLowerCase())];
  }
  // What is in hand as setting out tells it: what a loadout puts there (LoadoutGear: a bishop's mace, before any
  // other, unless the calling fights with none), the standing's own (a commoner's dagger), else the calling's weapon.
  private static hand(held?: string): string { return held ? `${Words.upper(Words.article(held))} in hand.` : 'Bare hands.'; }
  private kindOf(background?: string): string | undefined {
    return this.catalog.backgrounds.find(b => b.id === background)?.kind;
  }
  // A card chosen at a step (or, at the name, the name written): what it settles, by the page's rules.
  choose(step: CreationChoice, value: string) {
    const here = this.current();
    if (step === 'back' || step === 'onward') { this.revising = false; this.move(step === 'back' ? -1 : 1); return; }
    // Back to a step done: from setting out, a step revised comes back to it (OR-1975); from a step on the way (the
    // stages' rail, OR-2256), the making goes on from there as before.
    if (step === 'to') {
      if (value === 'learn' ? !this.learn() : !this.steps().some(x => x.id === value)) { return; }
      this.revising = here === 'go' && value !== 'learn'; this.instead = undefined; this.at = value as CreationStepId;
      return;
    }
    if (step === 'specialty' && value === SchoolPages.door) {
      if (here === step && this.calling()?.specializations.some(t => t.minor)) { this.at = 'minor'; }
      return;
    }
    if (step === 'minor' && (here !== step || !this.calling()?.specializations.some(t => t.minor && t.id === value))) { return; }
    if (step === 'roll') { if (here === 'trade') { this.dealt++; } else { this.rolls++; } return; }
    if (step === 'face') { this.turned.add(value); return; }
    // A people the setting does not offer is not taken, whoever asks for it (DR-487).
    if (step === 'you' && !this.catalog.ancestries.some(a => a.id === value)) { return; }
    // A card shut is not taken (a way the people may not take, a spell that would leave none of the art).
    if (step === here && [...this.steps(), ...this.spells()]
      .some(x => x.id === here && x.cards.some(c => c.id === value && c.shut))) { return; }
    if (step === here && CreationSpells.is(step)) { this.spell(value); return; }
    // A card chosen at the step asked goes on to the next; a name being written, or a choice behind Details, does not.
    if ((step === here && step !== 'name') || (step === 'drawn' && here === 'name')) { this.settled(step, value); this.onward(); return; }
    this.settled(step, value);
  }
  // At the first spells: one to be changed asks what in its place, one taken comes back to them, and Keep these goes
  // back to setting out.
  private spell(value: string) {
    const out = this.instead;
    if (out) { CreationSpells.settle(this.member, this.calling(), out, value); }
    this.instead = out || value === CreationSpells.kept ? undefined : value;
    this.at = this.instead ? 'instead' : value === CreationSpells.kept ? 'go' : 'learn';
  }
  // And a card held that the life is no longer dealt (a calling changed from a mage's) is let go; a loadout held
  // follows the life's draw (CreationLots).
  private settled(step: CreationChoice, value: string) {
    this.settle(step, value);
    if (step !== 'perk') { CreationLots.kept(this.catalog, this.member, this.setting.title); }
    if (step === 'card') { this.turned.add(value); }
    if (!this.drawnCards().cards.some(x => x.id === this.member.charm)) { delete this.member.charm; }
  }
  private settle(step: CreationChoice, value: string) {
    const m = this.member, was = m.classId, people = m.raceId;
    if (step === 'minor') { step = 'specialty'; }
    this.owned.add(step === 'drawn' ? 'name' : step);
    if (step === 'origin') { this.origin = value; this.asked = true; return; }
    if (step === 'weapon') { m.weapon = value; return; }
    if (step === 'drawn') { m.name = value; this.named = false; return; }
    if (step === 'spells') { m.spells = value.split(',').filter(Boolean); return; }
    if (step === 'place') { this.place(value); return; }
    if (step === 'reroll') { this.reroll(); return; }
    if (step === 'trade') {
      if (value) { m.backgroundId = value; this.past = this.traded = true; } else { delete m.backgroundId; }
      return;
    }
    if (step === 'name') {
      this.refused = this.setting.held?.includes(value.trim()) ? value.trim() : undefined;
      if (this.refused) { return; }
      m.name = value.trim() || CreationDefaults.names(m, this.setting)[0] || m.name;
      this.named = !!value.trim();
      return;
    }
    if (step === 'sign') { m.sign = value; return; }
    if (step === 'perk') { m.perk = value; return; }
    // A hero's is today's start, said by none: a life that took it is the life that took nothing.
    if (step === 'standing') {
      if (value === CreationFlow.unborn) { delete m.standing; } else { m.standing = value; }
      // A standing that takes its own calling (the aristocrat's noble) takes it now; one left, a heroic one again.
      const calling = StandingCallings.after(this.catalog, m);
      if (calling) {
        this.change('classId', calling);
        CreationDefaults.settle(m, this.catalog, { trade: !this.given(), ...was ? { was } : {} });
      }
      return;
    }
    if (step === 'card') { if (value === CreationFlow.without) { delete m.charm; } else { m.charm = value; } return; }
    if (step === 'specialty') { m.traits = value ? [value] : []; delete m.spells; }
    else if (step === 'before') { m.backgroundId = this.trade(value) ?? m.backgroundId; this.past = true; this.dealt = 0; }
    else { this.change(step === 'you' ? 'raceId' : step === 'calling' ? 'classId' : 'pronouns', value); }
    CreationDefaults.settle(m, this.catalog, { trade: !this.given(), ...was ? { was } : {} });
    if ((step === 'you' && value !== people) || step === 'presenting') { this.rolls = 0; }
    if (!this.named && ((step === 'you' && value !== people) || step === 'presenting')) {
      m.name = CreationDefaults.names(m, this.setting)[0] ?? m.name;
    }
  }
  // Two qualities' rolls changed over, as the player places them ("strength:wisdom").
  private place(pair: string) {
    const rolled = this.member.rolled as Record<string, number> | undefined, [a, b] = pair.split(':');
    if (!rolled || !a || !b || rolled[a] === undefined || rolled[b] === undefined) { return; }
    [rolled[a], rolled[b]] = [rolled[b]!, rolled[a]!];
  }
  // Six new rolls of three dice, one on each quality where it falls, then placed where the calling wants them.
  private reroll() {
    const m = this.member;
    if (!m.rolled) { return; }
    const die = new Uint8Array(18);
    crypto.getRandomValues(die);
    m.rolled = Object.fromEntries(Object.keys(m.rolled).map((q, i) => [q,
      [0, 1, 2].reduce((sum, k) => sum + 1 + die[i * 3 + k]! % 6, 0)]));
    const wants = this.catalog.callings.find(c => c.id === m.classId)?.qualities;
    if (wants) { m.rolled = Rolls.suited(m.rolled as Record<string, number>, wants); }
  }
  private change(field: 'raceId' | 'classId' | 'pronouns', value: string) {
    CreationFlow.changed(this.member, this.catalog, field, value);
  }
  // One field of a member changed, and what follows from it by creation's rules: for the protagonist here, and for an
  // authored campaign's companions on its company page (the reader keeps no rules of its own: PA-04).
  static changed(m: Member, catalog: Catalog, field: string, value: string) {
    const was = m.classId;
    (m as Record<string, unknown>)[field] = value;
    // A people takes only the callings open to it: one that is not takes the first that is.
    const people = catalog.ancestries.find(a => a.id === m.raceId), open = people?.callings;
    if (field === 'raceId' && open?.length && !open.includes(m.classId ?? '')) { m.classId = open[0] as Member['classId']; }
    // A way and its spells are the calling's: a new calling, or a people that may not take the way, has none.
    if (field === 'classId' || m.classId !== was || m.traits?.some(t => people?.forbids.includes(t))) {
      delete m.traits; delete m.spells;
    }
    // A calling's weapons are its own; its rolls are placed where it wants them; and a trade is a calling's own.
    if (field !== 'classId') { return; }
    delete m.weapon;
    const wants = catalog.callings.find(c => c.id === m.classId)?.qualities;
    if (m.rolled && wants) { m.rolled = Rolls.suited(m.rolled as Record<string, number>, wants); }
    const trade = catalog.backgrounds.find(b => b.id === m.backgroundId);
    if (trade?.calling && trade.calling !== m.classId) { delete m.backgroundId; }
  }
  // Of a kind of life, the trade that best suits the calling (by what it adds where the calling wants it), as the
  // page's trade step ranks them.
  private trade(kind: string): string | undefined {
    const c = this.catalog, wants = c.callings.find(x => x.id === this.member.classId)?.qualities ?? {};
    const of = c.backgrounds.filter(b => b.kind === kind && (!b.calling || b.calling === this.member.classId));
    // The reason for having come's own trade where it is of the kind chosen: "Once a prospector" on Gone under's card
    // had become a collier at the trades' page, the prospector's own kind chosen (the second blind playtest, BL-06).
    const given = this.setting.origins?.find(o => o.id === this.origin)?.background;
    if (given && of.some(b => b.id === given)) { return given; }
    // A calling's own trade of the kind first (a cleric's novice), else the best suited.
    return (of.find(b => b.calling) ?? [...of].sort((a, b) => CreationFlow.fit(b.qualities, wants)
      - CreationFlow.fit(a.qualities, wants))[0])?.id;
  }
  static fit(adds: Record<string, number>, wants: Record<string, number>): number {
    return Object.entries(wants).reduce((t, [k, w]) => t + (adds[k] ?? 0) * w, 0);
  }
  // Whether the reason for having come gives a trade of its own (one who comes over the hills brings their own).
  private given(): boolean { return !!this.setting.origins?.find(o => o.id === this.origin)?.background; }
  // A life drawn whole, as the flow would draw it were nothing chosen (Set out now, OR-120): the country's people, how
  // they present and their name as drawn for it, the calling's first way and its spells, and the calling's own trade
  // unless the reason for coming gives one (see CreationDefaults).
  rolled() { CreationDefaults.settle(this.member, this.catalog, { trade: !this.given() }); }
  static readonly presenting = [['she', 'A woman', 'she, her'], ['he', 'A man', 'he, him'],
    ['they', 'Neither', 'they, them']] as const;
  private static has(entry?: CreationEntry): Pick<CreationCard, 'entry'> { return entry ? { entry } : {}; }
  // A step drawn as figures where every card has one, shown whole: the figures are one set, as the signs are (the
  // owner's six, 29 November), never four and a page on.
  private static figured(step: CreationStep): CreationStep {
    return step.cards.length && step.cards.every(c => c.figure) ? { ...step, present: 'figures', all: true } : step;
  }
  // A people's or a calling's aside and sentence: its line beside it, and the first sentence of its words.
  private static said(x: { line?: string; text?: string }): Pick<CreationCard, 'aside' | 'say'> {
    const first = x.text && (/^.+?[.!?](?=\s|$)/.exec(x.text)?.[0] ?? x.text);
    return { ...x.line ? { aside: x.line } : {}, ...first ? { say: first } : {} };
  }
}
