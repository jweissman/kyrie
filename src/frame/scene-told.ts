import type { Exchange, ExchangeLine, Leaf } from '../presentation/narrator';
import type { SceneSubject } from '../presentation/scene';
import type { Screen } from '../presentation/screen-types';
import type { Glance } from '../presentation/glance-types';
import type { Focus } from '../session/focus';
import { Illumination } from '../ui/illumination';
import { AimSaid } from '../presentation/aim-said';
import { Typography } from '../presentation/typography';
import { Words } from '../presentation/words';
import { ToldLines } from '../presentation/told-lines';
import { Sure } from '../presentation/sure';
import { PerkAsked } from '../presentation/perk-asked';
import { DyingTold } from './dying-told';

// What the scene tells, in the order it is told, composed once by the engine for every client (OR-2413: the painted
// page had ordered it, recalled the place, added the dark's note and left out who is drawn beside it for itself, and
// the Spectrum had composed a simpler third). Each part is words to be drawn as they are; a client chooses only how
// (a paragraph, a block, a line), and how much of a long telling its room holds.
// recap: where the company left off, taken up again; journey: the way here as it went (no glance); came: how the
// company came, in a line (the glance), its legs the journey part's; dark: the dark's note, where a
// light is had and the company has none to hand; happened: what came of what was done (its exchange, and the lines a
// plain client says of it at the budget's room: ToldLines), said where it was done where the company stands, unsaid
// what of it the glance leaves to the place; life: a sign of life now, as the glance gives it, and a danger with who
// and what it is (who, what) and how a fight with it would go, where no row says that (fight);
// setting: the place at rest (the glance's lines, who and what is about, what is held for a deliberate look); place
// and presence: the place and who is about it where there is no glance, recalled by its first sentence while something
// is done in it; goal: the first goal, unless the opening said it; changed: what has changed since the company was
// last here; next: the one thing that pulls next (the glance's own); asked: what a grave act chosen once asks before it
// is done, whole and last (asking), its row saying only that it is chosen again (Grave.again); or what a perk asked
// lets its taker do (perk); need: what the company wants for, what bars its way on, and why the gold stops or turns
// back (the glance's need), said once.
// rest: drawn only with no lens open (a lens's acts want the room); look: drawn only while the place is looked about
// (the Look lens), something having been done where the company stands; travel: the journey just made, leg by leg,
// is the frame's (Frame.travel), drawn as it went.
export type ToldPart =
  | { kind: 'recap'; aim?: string; last?: { said: string; told: string; at: string; line: string } }
  | { kind: 'journey'; lines: string[]; travel?: true }
  | { kind: 'came'; text: string }
  | { kind: 'dark'; text: string }
  | { kind: 'happened'; exchange: Exchange; lines: ExchangeLine[]; said?: true; unsaid?: string[]; struck?: true }
  | { kind: 'life'; text: string; id?: string; subject?: string; danger?: true; rest?: true; sure?: string[];
    who?: string; what?: string; fight?: string }
  | { kind: 'setting'; lines: string[]; presence: string[]; held: string[]; look?: true; sure?: string[]; roll?: string }
  | { kind: 'place'; lines: string[]; recall?: true; sure?: string[] }
  | { kind: 'presence'; lines: string[]; quiet?: true }
  | { kind: 'goal'; text: string; rest?: true }
  | { kind: 'changed'; lines: string[] }
  | { kind: 'next'; text: string }
  | { kind: 'need'; text: string; rest?: true }
  | { kind: 'asked'; text: string };
// What it is told of: the frame's screen and leaf, and the place's subjects as the resting scene holds them.
export interface ToldOf { screen: Screen; leaf: Leaf; subjects: readonly SceneSubject[]; bound?: unknown;
  travel?: unknown }
export class SceneTold {
  // Whether all that is told is news: a life's first page, or a place come to for the first time. It is read from its
  // own first line, in every dress: what happened there as the company came had been brought into view, and what the
  // place is and what to do in it left above the box's head (the overturned cart: returner-v3-1, P194; OR-12349), and
  // a life's first page had opened partway down its story, at the aim.
  static fresh(glance: Pick<Glance, 'arrival'> | undefined): boolean {
    return glance?.arrival === 'first' || glance?.arrival === 'opening';
  }
  // In the dark with nothing to see by, said with what a light costs and where it is had: a dark room had not said
  // that a light is cheap, nor where it is sold (the authors' AB-05).
  static readonly unlit = 'It is dark here. You have no light to see by. A torch or a candle is a coin at a chandler’s or a general store.';
  // The dark is the engine's to say (its own line, or what is heard and felt in it): the page's own "It is dark here."
  // had stood in italic over the undercroft's one sentence heard (OR-2310). Said only where a light is had, to a
  // company the engine says has none to hand (its need, "No light"), and none it can make. Not where the place says
  // its own dark (what is felt and heard in it): the oubliette's pit, its gear taken, had been told of a chandler's
  // over its one felt sentence, which the frame then scrolled out of sight at 390.
  // Nor where no way out can be taken (a prison: the oubliette's pit, its walls sheer, had been told of a chandler's
  // after each match struck, OR-7923): no shop is within reach of it.
  static dark(screen: Pick<Screen, 'items' | 'party' | 'exits'>, need: readonly string[] | undefined,
    own: readonly string[] = []): string | undefined {
    const held = !screen.exits.some(e => !e.blocked);
    return need?.includes('No light') && !Illumination.kindles(screen) && !own.length && !held ? this.unlit : undefined;
  }
  // Something that could be fought, among the place's subjects.
  static danger(this: void, s: SceneSubject): boolean {
    return s.kind !== 'companion' && s.state !== 'dead' && (s.kind === 'creature' || !!s.danger);
  }
  // A paragraph's first sentence: the place, recalled while something is done in it.
  static first(text: string): string {
    return /^.*?[.!?](?=\s|$)/.exec(text)?.[0] ?? text;
  }
  // What of what came of what was done every client draws: each happened part's lines, less what the glance leaves
  // to a deliberate look (unsaid). The telling's contract reads this, never the narrator's line list (OR-10304: a
  // level earned, a ration eaten and a bounty's sum had stood in the engine's lines and on no page).
  static drawn(parts: readonly ToldPart[]): ExchangeLine[] {
    return parts.flatMap(p => p.kind === 'happened' ? p.lines : []);
  }
  // A leaf of no place (the map open, a card of its own: no situation said) tells nothing here (OR-2413's mend: the
  // map's card had been asked its place's telling, and thrown).
  static of(at: ToldOf, focus?: Focus): ToldPart[] {
    if (!at.leaf.situation) { return []; }
    return DyingTold.of(at.leaf.glance ? this.glanced(at, focus) : this.placed(at), at);
  }
  // The telling with what a grave act chosen once asks, last of all, as the newest thing said (OR-10890: a fight's four
  // sentences, its odds, its length and what would help, had stood on the act's own row, a phone's cut to "Could be
  // l…" and "Choose it again to do it" with it, and the press read as answered by nothing).
  static asking(told: readonly ToldPart[], armed: { said: string } | undefined): ToldPart[] {
    return armed ? [...told, { kind: 'asked', text: armed.said }] : [...told];
  }
  // Those of a part's lines the company is sure of (Sure.of over the leaf's), where any is.
  private static sure(leaf: Leaf, lines: readonly string[]): { sure?: string[] } {
    const sure = lines.filter(l => Sure.of(leaf, l));
    return sure.length ? { sure } : {};
  }
  // What someone here is doing is told with them, not again in the telling (an origin's greeting was told twice); so
  // is what a danger is doing, in its own block (its first line).
  private static beside(subjects: readonly SceneSubject[]): string[] {
    return [...this.dangers(subjects), ...subjects.filter(x => !SceneTold.danger(x) && x.kind === 'person')
      .flatMap(x => x.says ?? [])].map(t => Typography.curl(t));
  }
  // What each danger is doing, as its own block has it.
  static dangers(subjects: readonly SceneSubject[]): string[] {
    return subjects.filter(SceneTold.danger).flatMap(x => x.says?.slice(0, 1) ?? []);
  }
  // What came of what was done, where anything did.
  private static exchange(leaf: Leaf): Exchange | undefined {
    const ex = leaf.exchange;
    return ex && (ex.lines.length || ex.notes.length) ? ex : undefined;
  }
  private static happened(exchange: Exchange, { said, unsaid, struck }: { said?: boolean; unsaid?: string[];
    struck?: boolean } = {}): ToldPart {
    // A fight held on its own page is not told over the place again, blow by blow (its log and the Story's).
    // Nor what the glance leaves unsaid: each client had it to take away, and the Spectrum did not (one crystal
    // elemental "is here" and, three lines on, "is coming along the walkway toward you": impatient-presser-v3-8, P128;
    // OR-12807).
    const left = new Set((unsaid ?? []).map(t => Typography.curl(t)));
    const lines = ToldLines.said(exchange.lines, false).filter(l => (l.kind !== 'fight' || !exchange.held)
      && !left.has(Typography.curl(l.text)));
    return { kind: 'happened', exchange, lines, ...said ? { said: true } : {}, ...unsaid ? { unsaid } : {},
      ...struck ? { struck: true } : {} };
  }
  // At rest in a place, as the glance has it (the owner, 4 and 5 November: a settled contract): how the company came,
  // the dark's note, a danger before the place, the place whole unless something was done where the company stands,
  // a sign of life, the first goal, what has changed, and what came of what was done under it; hurt on the way in, what
  // happened before all of it (Exchange.struck; Narration.placeFirst).
  private static glanced(at: ToldOf, focus?: Focus): ToldPart[] {
    const { leaf, screen } = at, g = leaf.glance!, told = this.exchange(leaf), stayed = !!leaf.glanced?.stayed;
    const struck = !!leaf.moved && !!told?.struck, dark = screen.dark
      ? this.dark(screen, g.need, leaf.situation) : undefined;
    const life = this.life(at), opened = focus?.kind === 'place' ? focus.opened : undefined;
    const before = !!g.life?.danger;
    return this.needing(this.wanted(g), [
      ...this.recap(at),
      ...struck && told ? [this.happened(told, { struck })] : [],
      ...g.came ? [{ kind: 'came' as const, text: g.came }] : [],
      ...dark ? [{ kind: 'dark' as const, text: dark }] : [],
      // A danger before the place's telling: under it, its words had been below the fold (round 4, E 61).
      ...life && before ? [life] : [],
      { ...this.setting(at, opened?.beats ?? []), ...stayed ? { look: true as const } : {} },
      ...life && !before && !stayed ? [{ ...life, rest: true as const }] : [],
      // Said here, at once, and in the log (an opening with no aim of its own on its last page, a1's, had left the
      // first goal on no screen at all, only in the book: the second blind playtest, BL-04); never faded in after the
      // opening's words as a notice (OR-5140).
      ...g.goal && !stayed ? [{ kind: 'goal' as const, text: g.goal, rest: true as const }] : [],
      ...g.changed.length ? [{ kind: 'changed' as const, lines: g.changed }] : [],
      ...told && !struck ? [this.happened(told, { said: !leaf.moved, ...leaf.moved && leaf.glanced
        ? { unsaid: leaf.glanced.unsaid ?? [] } : {} })] : [],
      ...g.next ? [{ kind: 'next' as const, text: [AimSaid.pulls(g.next), g.next.at].filter(Boolean).join(' · ') }] : [],
      ...this.perk(at),
    ]);
  }
  // What the company wants for, less what the pages before have told and nothing has changed since (Glance.stood); and
  // while no row is gold, why, in short (Glance.still).
  static wanted({ need = [], stood = [], still }: Pick<Glance, 'need' | 'stood' | 'still'>): string[] {
    return [...need.filter(n => !stood.includes(n)), ...still ? [still] : []];
  }
  // The telling with what the company wants for, what bars its way on ("The stair behind the pivot-door: a door of
  // stone stands closed") and why the gold stops or turns back, the last thing told, in the telling's own hand. It had
  // stood over the painted page's rows in small capitals (the owner, 24 December, OR-11255), and in the Spectrum, the
  // site's own dress, nowhere at all: the gold turned back three times over in the impatient presser's run of 26
  // December, "You are hurt: rest before you go on" said by the engine each time and drawn on no page (OR-11883).
  // Said once: never the light where the dark's own line says there is none, nor a bar in the sentence the place has
  // just told it in (a word of someone's state is no such sentence: "You fall asleep" had unsaid "Hild: asleep", all
  // there was to say why nothing could be done but lie there). The place's sentence has its capital, and the bar, after
  // its colon, has not.
  static needing(need: readonly string[] = [], told: readonly ToldPart[]): ToldPart[] {
    const dark = told.some(p => p.kind === 'dark');
    const lines = told.flatMap((p): readonly (string | { text: string })[] => 'lines' in p ? p.lines : []);
    const heard = lines.map(l => typeof l === 'string' ? l : l.text).join(' ').toLowerCase();
    // Nor how the company is, in a word, where the telling or another want says it: "You are weary." over "Weary. You
    // are weary: rest before you go on." (OR-12979). A want told of so says only what is to be done.
    const stated = need.filter(n => !(/^\w+$/.test(n) && [heard, ...need.filter(o => o !== n)]
      .some(t => new RegExp(`\\b${n}\\b`, 'i').test(t))));
    const said = stated.filter(n => !(dark && n === 'No light') && !this.again(heard, n.slice(n.indexOf(': ') + 2)))
      .map(n => /^You are \w+: /.test(n) && heard.includes(n.slice(0, n.indexOf(':')).toLowerCase())
        ? Words.upper(n.slice(n.indexOf(': ') + 2)) : n);
    return said.length ? [...told, { kind: 'need', text: Words.passage(said), rest: true }] : [...told];
  }
  private static again(heard: string, words: string): boolean {
    return words.includes(' ') && heard.includes(words.toLowerCase());
  }
  // A perk to take, asked as the four (PerkAsked), is told last, as what is asked now: the word it comes from, and what
  // it lets its taker do.
  private static perk({ leaf, screen }: ToldOf): ToldPart[] {
    const text = PerkAsked.told(screen, leaf.glance?.offer?.primary ?? []);
    return text ? [{ kind: 'asked', text }] : [];
  }
  // A sign of life now, unless the place has told it already (the Stormy Horn's hiring line, told with the place and
  // again here): a danger carries whether the attack led with already says how the fight would go.
  // How a fight would go, said as a line of its own: "beyond you", alone in the danger box, had read as a stray
  // fragment (round 9, Q 69).
  static fight(chance: string): string { return `A fight: ${chance}.`; }
  private static life({ leaf, subjects }: ToldOf): Extract<ToldPart, { kind: 'life' }> | undefined {
    const g = leaf.glance!, life = g.life;
    if (!life) { return undefined; }
    // The stair's sounds are joined across several lines, some held for a closer look (OR-7265).
    // For other observations only the lines actually drawn count, even for an unnamed
    // observation like the Lady at the chart table (OR-10348).
    const lines = life.sounds ? leaf.situation : leaf.glanced?.situation ?? leaf.situation;
    const drawn = lines.map(t => Typography.curl(t)).join(' ');
    const subject = life.subject ? subjects.find(x => x.id === life.subject) : undefined;
    const ids = { ...life.id ? { id: life.id } : {}, ...life.subject ? { subject: life.subject } : {} };
    if (life.danger && subject) {
      const reckoned = g.acts.some(a => a.marks.some(m => m.kind === 'fight'));
      return { kind: 'life', text: life.text, ...ids, danger: true, ...this.sure(leaf, [life.text]),
        who: Words.upper(subject.name), ...subject.note ? { what: subject.note } : {},
        ...subject.danger && !reckoned ? { fight: this.fight(subject.danger) } : {} };
    }
    // Keep the observation the glance selected, as the terminal does (OR-4914). A gesture and the
    // words it leads into are one observation, whether or not its author used quotation marks.
    const text = life.text;
    if (drawn.includes(Typography.curl(text))) { return undefined; }
    return { kind: 'life', text, ...ids, ...this.sure(leaf, [text]) };
  }
  // The place as it is, whole, wherever the company is at rest in it (the owner, 5 November, late: never folded away),
  // within the scene's budget as the narrator tells it (Leaf.glanced): what is said of it, less what someone here is
  // doing (told with them) and what the opening's pages have just told (Mission 20's amendment 1); who and what is
  // about, less what is going on here (told whole in its own block); and what is held for a deliberate look.
  private static setting(at: ToldOf, beats: readonly string[]): Extract<ToldPart, { kind: 'setting' }> {
    const { leaf } = at, glanced = leaf.glanced ?? { situation: leaf.situation, presence: leaf.presence, held: [] };
    const beside = new Set(this.beside(at.subjects));
    // Just after the opening's pages, the place's own line is said only where they told all of it (see untold).
    // Nor a thing of the place that whoever is here is told by, in the same words and more: "A red scarf hangs on a
    // nail by the door.", over "A red scarf hangs on a nail by the door. The market's man wears one…" (OR-12973).
    const more = glanced.presence.map(p => Typography.curl(p));
    const lines = this.untold([...beats.length ? [] : this.sight(leaf, glanced), ...glanced.situation]
      .filter(p => !beside.has(Typography.curl(p)) && !more.some(m => m.startsWith(`${Typography.curl(p)} `))),
    beats, leaf);
    const life = leaf.glance?.life?.text, about = life && Typography.curl(life);
    const presence = this.presence(at, glanced.presence
      .filter(l => !about || !about.includes(this.first(Typography.curl(l))))
      .filter(l => !leaf.glance?.life?.danger || !!this.rolled(Typography.curl(l), about)));
    // The roll beside them, for a client that draws no likeness of who is here (the Spectrum: OR-11881); less whoever
    // is told to be here just above it, in the same words (the keeper, at every coming home: OR-12345).
    // And less a danger told of just above by its name, whatever else is said of it there: "The snakes are here, each
    // an adder" had "The snakes are here." under it (OR-12973).
    const danger = leaf.glance?.life?.danger ? about : undefined;
    const roll = about && leaf.roll ? this.rolled(Typography.curl(leaf.roll).replace(about, '').trim(), danger) : leaf.roll;
    return { kind: 'setting', lines, presence, held: glanced.held, ...this.sure(leaf, [...lines, ...glanced.held]),
      ...roll ? { roll } : {} };
  }
  private static rolled(roll: string, danger: string | undefined): string {
    const told = danger?.toLowerCase();
    return !told ? roll : this.sentences(roll).filter(s => {
      const m = /^(.+?)(?:, .+,)? (?:is|are) here\.$/.exec(s) ?? /^In the dark you can hear (.+) close by\.$/.exec(s);
      return !m || !told.includes(m[1]!.toLowerCase());
    }).join(' ');
  }
  // What the company sees first on coming, where the place's telling does not say it: a line changed since the company
  // was last here is left out of the place's telling as what has changed, and out of what has changed as the glance's
  // sight, so that the page and the Spectrum told it nowhere while the terminal, drawing the glance, told it (OR-10163,
  // the careful reader's fourth cold run: back in the mill yard, "Aled Hale hangs from the rim of his own wheel." on
  // no page). Not where anything else drawn says it: the telling, whole or for a deliberate look, what came of what
  // was done, how the company came, what is alive here and what has changed.
  private static sight(leaf: Leaf, glanced: { situation: string[]; presence: string[]; held: string[] }): string[] {
    const g = leaf.glance, sight = g?.sight?.text;
    if (!g || !sight) { return []; }
    const drawn = [...glanced.situation, ...glanced.presence, ...glanced.held,
      ...leaf.exchange?.lines.map(l => l.text) ?? [], g.came ?? '', g.life?.text ?? '', ...g.changed]
      .map(t => Typography.curl(t)).join(' ');
    return this.sentences(sight).every(s => drawn.includes(s)) ? [] : [sight];
  }
  // The place's lines less each sentence the opening's pages told, the rest of a line kept (a line had been dropped
  // whole for its first sentence). A scene is never told empty (the lead's ruling on OR-6602: the resting scene is its
  // painting and a short description): where every sentence of the place was the opening's, its own distinctive
  // line's first sentence not told, else the first of its whole telling not told, else its first sentence again.
  private static untold(lines: readonly string[], beats: readonly string[], leaf: Leaf): string[] {
    if (!beats.length) { return [...lines]; }
    const opened = beats.map(b => Typography.curl(b));
    const kept = lines.map(l => {
      const all = this.sentences(l), left = all.filter(s => !this.told(opened, s));
      return left.length === all.length ? l : left.join(' ');
    }).filter(Boolean);
    if (kept.length || !lines.length) { return kept; }
    const own = [leaf.glance?.sight?.text, ...leaf.situation].filter((t): t is string => !!t)
      .flatMap(t => this.sentences(t));
    return [own.find(s => !this.told(opened, s)) ?? this.first(Typography.curl(lines[0]!))];
  }
  // Whether a sentence is one an opening page told.
  private static told(opened: readonly string[], sentence: string): boolean {
    return opened.some(b => b.includes(sentence));
  }
  // A line's sentences, curled, each with its closing quote.
  static sentences(line: string): string[] {
    return Typography.curl(line).split(/(?<=[.!?][’”]?)\s+/).map(s => s.trim()).filter(Boolean);
  }
  // Who is about, as the narrator says it, less what is said beside them (a danger's first line, someone's doings),
  // and less the roll of who is here, which their likenesses show (AR-05), whole or as much of it as the scene's
  // budget left (OR-12759).
  private static presence({ leaf, subjects }: ToldOf, lines: readonly string[]): string[] {
    const beside = this.beside(subjects), roll = leaf.roll && Typography.curl(leaf.roll);
    return lines.filter(l => !roll?.includes(Typography.curl(l))).map(l => beside.reduce((rest, said) => rest.replace(said, ''),
      Typography.curl(l)).replace(/\s{2,}/g, ' ').trim()).filter(Boolean);
  }
  // A game taken up again: what the company is about and the last thing it did, once, first, whether the frame is told
  // by its glance or without one (PT-36; test/reload-recap: a resumed frame has a glance, and the recap had been told
  // only without one). The aim is recalled only where the foot does not say it (on the road).
  private static recap({ leaf, bound }: ToldOf): ToldPart[] {
    const recap = leaf.recap && { ...leaf.recap, aim: bound ? leaf.recap.aim : undefined };
    if (!recap || (!recap.aim && !recap.last)) { return []; }
    return [{ kind: 'recap' as const, ...recap.aim ? { aim: recap.aim } : {},
      ...recap.last ? { last: { ...recap.last, line: Words.recalled(recap.last.said, recap.last.told) } } : {} }];
  }
  // With no glance: where the company left off, the dark's note, the way here, the place (recalled by its first
  // sentence while something is done in it, what came of it first), who is about, and what has changed (M17-05: who
  // and what is here after the place's first paragraph). What the place says already is not told again as what came
  // of coming here (the hiring line at the Stormy Horn, told twice: the builder's browser walk, 8 November).
  private static placed(at: ToldOf): ToldPart[] {
    const { leaf, screen } = at, exchange = leaf.exchange;
    const placed = new Set(leaf.situation.map(t => Typography.curl(t)));
    const kept = exchange && { ...exchange, lines: exchange.lines.filter(l => !placed.has(Typography.curl(l.text))) };
    const told = kept && (kept.lines.length || kept.notes.length) ? kept : undefined;
    const stayed = !leaf.moved && !!told, struck = !stayed && !!told?.struck;
    const beside = new Set(this.beside(at.subjects));
    const situation = leaf.situation.filter(p => !beside.has(Typography.curl(p)));
    const dark = screen.dark ? this.dark(screen, leaf.glance?.need, leaf.situation) : undefined;
    const presence = this.presence(at, leaf.presence);
    const placeLines = stayed && situation.length ? [this.first(situation[0]!)] : situation;
    return [
      ...this.recap(at),
      ...dark ? [{ kind: 'dark' as const, text: dark }] : [],
      ...at.travel || leaf.moved && leaf.journey?.length ? [{ kind: 'journey' as const,
        lines: leaf.moved ? leaf.journey ?? [] : [], ...at.travel ? { travel: true as const } : {} }] : [],
      ...told && (stayed || struck) ? [this.happened(told, { said: stayed, struck })] : [],
      // Always, its lines or none: what is at hand is drawn under its first paragraph, or alone.
      { kind: 'place' as const, lines: placeLines, ...stayed && situation.length ? { recall: true as const } : {},
        ...this.sure(leaf, placeLines) },
      ...presence.length ? [{ kind: 'presence' as const, lines: presence, ...stayed ? { quiet: true as const } : {} }]
        : [],
      ...leaf.changed.length ? [{ kind: 'changed' as const, lines: leaf.changed }] : [],
      ...told && !stayed && !struck ? [this.happened(told)] : [],
    ];
  }
}
