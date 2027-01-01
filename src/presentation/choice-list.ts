import { FightStakes } from './fight-stakes'; import { Odds } from './odds'; import { FightPace } from './fight-pace';
import { SpellModes } from '../rules/spell-modes';
import { Metamagic } from '../rules/metamagic'; import { ChoiceKind } from './choice-kind';
import type { Act, CombatScreen, ExitRow, ItemRow, Screen, TargetRow, Transition } from './screen-types';
import { Patience } from './patience'; import { Tending } from './tending'; import { Kindling } from './kindling'; import { Marks } from './marks';
import type { Press } from './press'; import { Counted } from '../counted'; import { OutOf } from './out-of';
import { SpellSchools } from './spell-schools'; import { SpellForms } from './spell-forms'; import { ChoicePrice } from './choice-price';
import type { Mark } from './glance-types';
import { ChoiceWords } from './choice-words'; import type { CastSaid } from './spell-words';
import { ChoiceTries } from './choice-tries';
import { TradeModel } from './trade-model';
import { WayNames } from './way-names'; import { PackAlight } from './pack-alight'; import { ChoiceIds } from './choice-ids'; import { Wards } from './wards'; import { Wearing } from './wearing';
import { RowPerson } from './row-person'; import { BlowAsked } from './blow-asked'; import { Hurt } from './hurt';

type Move = CombatScreen['abilities'][number];
export type Tone = 'way' | 'person' | 'creature' | 'thing' | 'company' | 'item' | 'member' | 'ability' | 'spell';
// A question bound as the row that asks it is offered: its own act as it is grounded (Choice.act), the command that
// does it, and whom it is asked of. Done as this act by whatever name the row goes by and wherever it stands (OR-8079).
export interface Asked { act: string; command: string; of: string }
// One thing the player can choose. A choice either performs its command when chosen or opens a short list of
// further choices (who carries the torch, which goods to buy). A disabled choice says why it cannot be done.
export interface Choice {
  // How much good a move of a fight would do now, by the company's own tactics (Tactics.score): what its hand leads by.
  rank?: number;
  // A look promoted as its sole act keeps the look's marks, but the drawn act has its own id.
  drawnAs?: string;
  // Of a row whose label is its title however the act within it is called (RestingPage.tended).
  titled?: true;
  id: string; label: string; tone: Tone;
  // act: the grounded act its row carries (row.action.id), which a client sends with the command (OR-8750).
  command?: string; act?: string; children?: Choice[];
  // asks: of a talk's row titled by a question within it, what its press puts to them once the talk is open (FourAsks).
  asks?: Asked;
  // cast: the spell cast for it, by whom and what it spends (Act.cast), which its note says too.
  note?: string; cast?: CastSaid; about?: string; risk?: boolean; minutes?: number; disabled?: string; gutters?: string;
  // idle: a fight's act that would do nothing in it now (FightIdle).
  roused?: string; idle?: true;
  // What it is called standing alone, out of its group (see Act.alone); what it is said as apart from the words
  // joined before it by a dash, a way's or a group's ("Look at the corn-store padlock" of "To the old corn-store — look
  // at the corn-store padlock"), set where the engine joins them, never cut out of the label (OR-5201).
  alone?: string; apart?: string;
  // In a fight, whom it is aimed at: how likely it lands and what it then costs them, in words (FightStakes.ahead).
  odds?: string; harm?: string;
  // In a fight, what it does to a heavy blow gathered against the company, said on its row (FightStakes).
  // stakeBrief: in few words, for a row with no room for the whole.
  stake?: string; stakeBrief?: string;
  // In a fight, others whom the choice says the same of as whom it is aimed at, given no row of their own (ToldApart):
  // each still struck where it is itself picked out, on its card.
  alike?: Choice[];
  // What it is done in place of (see Act.instead).
  instead?: string; versus?: string;
  // One question standing for many it folds (see Act.folds).
  // opens: turning to talk to someone, or to look at a thing, the opener of it (Attending.opener), never its id's
  // spelling (OR-5200).
  folds?: string[]; news?: true; opens?: 'talk' | 'look';
  // What kind of act it is, and what it is done to or with (see Act.does, Act.targets).
  does?: string; targets?: string[]; binds?: Record<string, string>; to?: string;
  // Whether doing it takes the company somewhere, or teaches it something (see Act.moves, Act.teaches).
  // And whether saying it would move whoever hears it to act, by what the company has learned (see Telling: CL-31).
  offTrail?: true; moves?: boolean; teaches?: boolean; sways?: boolean;
  // A way about the settlement or site the company is in, however long it takes (see ExitRow).
  local?: boolean;
  // What cannot be undone by it: the page says so, and asks again, before it is done; and how it is taken, where not
  // at a press (Press, OR-1975): held, or held long, as its act says.
  grave?: string; press?: Press;
  // What is read on turning to it, an opener: what bars a way, said whole (the speaking door's riddle), its rows the
  // answers (see Doable.Row.says).
  focus?: string;
  // An answer to the question just put; one of the place's own, and one done, not said; a question asked once more
  // (see Act, Act.again).
  // spent: done here with nothing new to give, for now (Spent, OR-6700): drawn in neutral grey by every client.
  // lesson: what a lesson teaches, by name (see Act.lesson).
  // kindles: it lights the dark the company stands in (Kindling).
  // awaited: an answer to what one of the company asked of it (Act.awaited).
  answer?: boolean; awaited?: true; own?: boolean; deed?: boolean; spoken?: boolean; again?: true; spent?: true;
  // toss: words whose failure is a fight, at odds below likely (Act.toss).
  lesson?: string; kindles?: true; toss?: true;
  // What it risks, said on it before it is chosen (see Marks).
  marks?: Mark[];
  // The emblem drawn beside its words: a spell's school or domain (see SpellSchools), an icon in ink, never a tone.
  // And its price, the act's (Act.price), never its words'; in a trade, how many are left, what it is for, how it
  // compares, dear, a sale's (TradeQuestion). costs, decides: what doing it takes from the purse (Act.costs), and
  // whether it rules out others said there (Act.decides), drawn by no client (OR-9890, OR-10432); final: whether a try
  // failed is the only one (Act.final); spends: the minutes it takes, half an hour or more (Act.spends);
  // follows: what its words leave out (Act.follows); looks: how the try looks (Act.looks); fails: the fight failing
  // brings (Act.fails). What costs coin or hours, has one try or may bring a fight is said where its words do not.
  emblem?: string;
  // terms: what it is for, beside its coin ("6 coin for a week": Act.terms).
  priced?: { coin: number; terms?: string; left?: number; use?: string; versus?: string; dear?: true; fetches?: true };
  costs?: number; decides?: true; final?: true; spends?: number; follows?: string; looks?: string; fails?: string;
}
// What the choices are about: a person, a creature, a thing, the ways out, the company itself.
export interface Section {
  // Something about the subject the company has not seen before, at a place it has been before.
  fresh?: boolean;
  id: string; title: string; tone: Tone; glyph: string; note?: string; about?: string; choices: Choice[];
}

// The play screen as direct choices, built only from the screen model's legal commands. It never adds, removes or
// reinterprets a command; it decides how they read and in what order: who and what is here first, then the ways
// on, then what the company can do by itself.
export class ChoiceList {
  static readonly glyphs: Record<string, string> = {
    walk: '→', enter: '⇥', leave: '⇤', level: '⇅', ascend: '↑', descend: '↓', travel: '⇢', cross_plane: '✶',
  };
  // The tries anything might be given, by their words under the thing ("Look closely", "Listen at it").
  static readonly trying = Object.values(ChoiceTries.rules).map(r => r.path[0]!);
  static explore(screen: Screen): Section[] {
    const counter = TradeModel.laid(screen), things = screen.things.filter(t => !counter.has(t.id));
    return Marks.on(screen, this.waited(screen, [
      ...[...screen.people, ...things].map(t => this.subject(t, screen.fresh)),
      ...(screen.exits.length ? [this.ways(screen.exits)] : []),
      ...this.company(screen)]));
  }
  // What the company can do by itself: light a light in the dark, tend whoever is hurt (see Tending), camp, rest and
  // the rest, and prepare spells.
  private static company(screen: Screen): Section[] {
    const lit = Kindling.choices(screen), tend = Tending.choices(screen);
    // What puts a light out is the pack's, with the light (PackAlight).
    const done = new Set([...[...lit, ...tend].map(c => c.command), ...PackAlight.held(screen)]);
    const choices = [...lit, ...Wards.choices(screen), ...tend, ...Wearing.choices(screen),
      ...this.flatten([...screen.camp, ...screen.unplaced], 'company', 'company').filter(c => !done.has(c.command)), ...this.preparing(screen)];
    return choices.length ? [{ id: 'company', title: 'The company', tone: 'company', glyph: '○', choices }] : [];
  }
  // Warned off, whatever would take the company past the minutes they will wait says so (see Patience).
  private static waited(screen: Screen, sections: Section[]): Section[] {
    const warned = screen.warned;
    return warned ? sections.map(s => ({ ...s, choices: s.choices.map(c => this.marked(c, screen)) })) : sections;
  }
  // What is done toward whoever warns (a blow, a coin, a word) is no wait to them: the spiders' Attack read "will not
  // wait for it" (play 9). The warning stands in place of the plain note, one thing said beside the act, never two
  // run out of the row half-said (M22's OR-06: "the way yo… · The rats … wil…").
  private static marked(c: Choice, screen: Pick<Screen, 'warned' | 'exits' | 'people'>): Choice {
    return c.children ? { ...c, children: c.children.map(k => this.marked(k, screen)) }
      : Patience.spends(screen, c) ? { ...c, note: Patience.note(screen, c.command) } : c;
  }
  // A caster's spells can be prepared from wherever the company is: an hour of study or prayer.
  // What a companion can do with study: spend a level gained, or prepare a different spell.
  private static preparing(screen: Screen): Choice[] {
    return screen.party.flatMap(m => m.acts.filter(a => ['Advance', 'Prepare spells'].includes(a.label))
      .sort((a, b) => a.label.localeCompare(b.label))
      .map(a => this.scored(ChoiceWords.called(this.choice(a, `${a.label === 'Advance' ? 'advance' : 'prepare'}:${m.id}`, 'spell'),
        RowPerson.does(screen, m, a.label.toLowerCase())), m)));
  }
  // A quality to raise says what it is now and what it would be.
  private static scored(c: Choice, m: Screen['party'][number]): Choice {
    const score = m.attributes[c.label.toLowerCase()];
    const note = score !== undefined && !c.children ? { note: `${score} → ${score + 1}` } : {};
    return { ...c, ...note, ...(c.children ? { children: c.children.map(k => this.scored(k, m)) } : {}) };
  }
  static subject(t: TargetRow, fresh: string[] = []): Section {
    const tone: Tone = t.kind === 'person' ? 'person' : ['creature', 'animal'].includes(t.kind) ? 'creature' : 'thing';
    const glyph = t.state ? '✝' : tone === 'person' ? '☺' : tone === 'creature' ? '◆' : t.kind === 'feature' ? '▣' : '·';
    const fell = t.state === 'dead' ? (t.device ? 'broken' : 'dead') : 'down';
    const note = [t.activity ?? t.note, t.use, t.state && fell].filter(Boolean).join(' · ');
    const about = [...t.says ?? [], t.look, t.activity ? `${t.name.split(', ')[0]}: ${t.activity}.` : '',
      t.reckoning?.text, t.reckoning?.help].filter(Boolean).join(' ');
    // A fight or a risk comes after the gentler ways with the same subject, so Enter on arrival is never a blow; an
    // attack says what the company makes of its chances.
    const choices = this.flatten(t.acts, t.id, tone).map(c => this.blow(c) && t.reckoning ? { ...c,
      note: [c.note, this.chances[t.reckoning.danger]].filter(Boolean).join(' · '),
      about: [c.about, t.reckoning.text, t.reckoning.help].filter(Boolean).join(' ') } : c);
    return { id: t.id, title: t.name, tone, glyph, ...(note ? { note } : {}), ...(about ? { about } : {}),
      ...(t.says?.some(x => fresh.includes(x)) ? { fresh: true } : {}),
      choices: [...choices.filter(c => !c.risk), ...choices.filter(c => c.risk && !this.blow(c)),
        ...choices.filter(c => c.risk && this.blow(c))] };
  }
  // The blow itself, last even of the risks: a word that may be taken ill is a risk, and gentler (skerrow's sergeant).
  private static blow(c: Choice): boolean { return c.label === 'Attack'; }
  static readonly chances: Record<NonNullable<TargetRow['reckoning']>['danger'], string> = { slight: 'easily won',
    fair: 'should be won', hard: 'a hard fight', grave: 'could be lost', deadly: 'beyond you' };
  // What a way that goes one way only says before it is taken (a mage and a bard went down the great pipe at
  // Pluwalac, feet first, and could not come back up it: the play-structure investigation's PT-17).
  static readonly oneWay = 'There is no coming back this way.';
  static ways(exits: ExitRow[]): Section {
    const labels = exits.map(e => this.wayLabel(e));
    // Two ways from here into the same enclosure (a tower by its door and by its well) are told apart by where they
    // arrive; a way into one that other ways lead into from elsewhere, by its own name (What Tessary Owes' two ways
    // into the Strongrooms, W16).
    const twice = this.alike(labels);
    const told = exits.map((e, i) => twice.has(labels[i]!) && !e.unmarked
      ? this.lead(labels[i]!, this.inline(e.destination.name)) : labels[i]!);
    // Ways that read alike still, to places of one name (from a road, its ways off into the stretches of one wood it
    // crosses, each "among the trees of Beorquudu": NAV-04), are each told by their own way.
    const still = this.alike(told), choices = exits.flatMap((e, i) => {
      const label = still.has(told[i]!) && e.way ? `${told[i]!} by ${this.inline(e.way)}`
        : twice.has(labels[i]!) ? told[i]!
          : e.several && e.transition === 'enter' || e.oneWay ? this.byWay(e, labels[i]!) : labels[i]!;
      return this.way(e, OutOf.once(label)).map(c => e.local ? { ...c, local: true } : c).map(c => e.oneWay && c.command
        ? { ...c, grave: ChoiceList.oneWay } : c);
    });
    return { id: 'ways', title: 'Ways on', tone: 'way', glyph: '→', choices };
  }
  // A way in, told by its own name, where that says more than the place's.
  static byWay(e: ExitRow, label: string): string {
    return e.way && !WayNames.named(e.way, e.scope ?? e.destination.name)
      ? `${label} by ${this.inline(WayNames.unrepeated(e.way, e.scope))}` : label;
  }
  // The word a way's label leads with, before another place's name: none for a place whose name says where it is.
  private static lead(label: string, room: string): string {
    return ChoiceList.whereabouts.test(label) ? this.upper(room) : `${label.split(' ')[0]} ${room}`;
  }
  private static alike(labels: string[]): Set<string> {
    return new Set(labels.filter((l, i) => labels.indexOf(l) !== i));
  }
  private static way(e: ExitRow, label: string): Choice[] {
    const about = this.wayAbout(e), id = e.id, minutes = ChoiceKind.longest(e.acts);
    // Where the company has not been is on the map; the note is which way goes deeper, and how long the way takes; or,
    // of a walk out to a side of the hex, what the whole of it costs, said before it is set out on (DR-409, OR-11254).
    const long = e.walk ? WayNames.outing(e.walk) : minutes > 10 ? this.minutes(minutes) : '';
    const note = [e.deeper ? ChoiceList.deeper : '', long].filter(Boolean).join(' · ');
    const barred: Choice = { id, label, tone: 'way', disabled: e.blocked ?? 'Not possible from here right now.', about,
      note: 'barred', does: 'go' };
    if (!e.acts.length) { return [barred]; }
    // A way that is barred, with something to try on what bars it, is the way, barred, saying what bars it (and what
    // another way there would want), and then those tries: "Into the bailey" had opened on looking closely, pushing
    // and listening at a portcullis, nothing saying why it was no way in (play 8).
    // Where a try on it is grave (a word to press), what bars it is said whole on turning to it (its focus: the
    // speaking door's riddle, every word of it), and the way's own reason, one line, names it: the riddle had been the
    // way's reason, cut short to a line on the page, and turning to the door had said nothing of it (the owner, 18
    // November, CL-34). A grille to push is still done by its first try.
    if (e.blocked && !e.acts.some(a => this.moves(a))) {
      const tries = this.tries(e, label, about).map(c => ({ ...c, about: [...new Set([e.blocked!, c.about ?? ''])]
        .filter(Boolean).join(' '), ...c.children?.some(k => k.grave) ? { focus: e.blocked } : {} }));
      return [e.via && tries.some(c => c.focus) ? { ...barred, disabled: `${this.upper(e.via)} bars the way.` } : barred,
        ...tries];
    }
    // A way with one thing to do, and that thing is to go, is just the way; anything else (open the door, risk the
    // pit) is said, so a choice never pretends to lead somewhere it does not.
    const only = e.acts.length === 1 && !e.acts[0]!.children && this.moves(e.acts[0]!) ? e.acts[0]! : undefined;
    if (only) {
      return [{ id, label, tone: 'way', ...(only.command ? { command: only.command } : {}), ...only.act ? { act: only.act } : {},
        ...ChoiceKind.of(only),
        ...(only.moves ? { moves: true } : {}), about: only.about ?? about,
        ...(note ? { note } : {}), ...(only.minutes ? { minutes: only.minutes } : {}),
        ...(only.risk ? { risk: true } : {}), ...(only.gutters ? { gutters: only.gutters } : {}),
        ...(only.roused ? { roused: only.roused } : {}),
        ...(only.grave ? { grave: only.grave } : {}), ...(only.press ? { press: only.press } : {}) }];
    }
    return this.tries(e, label, about);
  }
  // Several ways to act on one passage (go by the shaft or the postern; risk the pit or disarm it) each stand alone,
  // the way through first, as the page leads with it; a risk taken on something not yet looked at closely says so.
  // Play 9 risked a hidden switch whose answer, the cleric's insight, would have shown on a closer look (M17-56).
  private static tries(e: ExitRow, label: string, about: string): Choice[] {
    const unlooked = ChoiceTries.unlooked(e.acts);
    const acts = e.acts.flatMap(a => ChoiceWords.laid(a, !!e.blocked) ? ChoiceWords.parts(a).map(k => ({ a: k, id: `${e.id}/${a.key}` }))
      : [{ a, id: e.id }]);
    return acts.map(({ a, id }) => {
      const c = ChoiceWords.called(this.choice(a, id, 'way')), going = this.moves(a) || a.label.startsWith('Go by ');
      const how = this.moves(a) && !a.label.startsWith('Go by ') ? label : a.label.startsWith('Go by ') ? `${label}, ${a.label.slice(3)}`
        : `${label} — ${c.label.charAt(0).toLowerCase()}${c.label.slice(1)}`;
      const blind = ChoiceTries.risky(a)
        && ChoiceKind.leaves([a]).some(k => (k.targets ?? []).some(t => unlooked.has(t)));
      // Gone by, or risked, which goes by it.
      const through = !!e.deeper && (going || ChoiceTries.risky(a));
      return { ...c, label: how, ...going ? {} : { apart: c.label }, about: c.about ?? about,
        ...blind || through ? { note: [through ? ChoiceList.deeper : '', c.note, blind ? ChoiceList.unexamined : '']
          .filter(Boolean).join(' · ') } : {} };
    });
  }
  static readonly unexamined = 'not looked at closely';
  static readonly deeper = 'the way deeper';
  // Whether an act at a way is going by it: its action moves the company (Act.moves), never its label's word.
  private static moves(a: Act): boolean { return !!a.moves; }
  // A place whose name says where it is ("among the trees of Beorquudu", "under the bridge") is gone to without a
  // "to": the navigation review's march-stone had offered "To among the trees of …" (NVR-05).
  static readonly whereabouts = new RegExp(`^(${['among', 'amid', 'amongst', 'by', 'under', 'over', 'beneath', 'below',
    'above', 'beside', 'behind', 'beyond', 'across', 'along', 'inside', 'outside', 'within', 'between', 'near', 'past',
    'through'].join('|')})\\s`, 'i');
  static readonly leads: Partial<Record<Transition, string>> = { leave: 'Out', ascend: 'Up', descend: 'Down',
    cross_plane: 'Through' };
  static wayLabel(e: ExitRow): string {
    // A walk out to a side of the hex is by where it goes to, not by the place its first day ends at.
    if (e.walk?.begins) { return `Toward ${this.inline(e.walk.side)}`; }
    // An act, still without saying where (LOR-11): "By the door" had read as a row's note with no title to it (the
    // owner, 19 November).
    if (e.unmarked && e.way) { return `Go by ${this.inline(e.way)}`; }
    const room = this.inline(e.destination.name);
    if (e.bearing) { return `${e.bearing.charAt(0).toUpperCase()}${e.bearing.slice(1)}: ${room}`; }
    const into = this.inline(e.scope ?? room);
    if (e.transition === 'enter') { return ChoiceList.whereabouts.test(into) ? this.upper(into) : `Into ${into}`; }
    const lead = ChoiceList.leads[e.transition], where = ChoiceList.whereabouts.test(room);
    return lead ? `${lead} ${where ? '' : 'to '}${room}` : where ? this.upper(room) : `To ${room}`;
  }
  private static wayAbout(e: ExitRow): string {
    const minutes = ChoiceKind.longest(e.acts);
    if (e.unmarked && e.way) { return `${this.upper(e.way)}: where it goes, nothing here says.`; }
    const room = e.destination.name, to = ChoiceList.whereabouts.test(room) ? room : `to ${room}`;
    const span = minutes > 10 ? `, ${this.span(minutes)} away` : ', a few steps away';
    const how = e.way ? ` by ${e.way}` : '';
    // Inside another building or level, the room is named with it when the two names differ.
    const within = e.scope && e.scope !== room && !room.includes(e.scope) ? `, in ${e.scope}` : '';
    const where = { walk: `${this.upper(room)}${span}${how}.`, enter: `${this.upper(room)}${within}${span}.`,
      leave: `Out ${to}${within}${span}.`, level: `${this.upper(room)}${within}${span}.`,
      ascend: `Up ${to}${span}.`, descend: `Down ${to}${span}.`,
      travel: `Across country ${to}${e.scope ? `, ${e.scope}` : ''}${minutes > 10 ? ` (${this.span(minutes)})` : ''}${how}.`,
      cross_plane: `Across a planar threshold to ${room}.` }[e.transition];
    return [where, e.via && e.via !== e.way ? `The way runs past ${e.via}.` : '', e.hazard ?? e.blocked ?? '']
      .filter(Boolean).join(' ');
  }
  // A list of acts as choices. "Talk" is transparent: its topics are things to say, so they stand as choices.
  static flatten(acts: Act[], prefix: string, tone: Tone): Choice[] {
    return acts.flatMap(a => a.label === 'Talk' && a.children ? this.flatten(a.children, `${prefix}/${a.key}`, tone)
      : ChoiceWords.laid(a) ? this.flatten(ChoiceWords.parts(a), `${prefix}/${a.key}`, tone) : [this.choice(a, prefix, tone)]);
  }
  static choice(a: Act, prefix: string, tone: Tone): Choice {
    const id = `${prefix}/${a.key}`;
    if (a.children?.length === 1) {
      // A list of one is no choice: "Take › for Bran" is "Take for Bran", "Buy › A ration" is "Buy a ration", and
      // "Lift it › Bran takes the weight" is "Lift it — Bran takes the weight".
      const only = this.choice(a.children[0]!, id, tone), said = ChoiceWords.joined(a.label, only.label);
      const after = ChoiceWords.runs(a.label, only.label) ? only.apart : only.label;
      return { ...ChoiceWords.called(only, said), id, ...after ? { apart: after } : {} };
    }
    if (a.children) {
      return { id, label: a.label, tone, children: a.children.map(c => this.choice(c, id, tone)),
        ...(a.about ? { about: a.about } : {}), ...(a.risk ? { risk: true } : {}) };
    }
    // A skilled choice names who does it; one the company cannot make says what it needs; a price is said beside it,
    // as a time is, not run into what is done ("A ration", 2 coin).
    // A night's sleep lasts until morning, however long that is from now; taken by day, until the hour it ends.
    // By day it is a sleep in the open, not a night's camp ("Make camp for the night, until 5:40 p.m.": Mission 19).
    // Its price apart from its words, which say it last (ChoiceGrouping.price): the engine's number, not the label's.
    const priced = a.price ? `${a.price} coin` : undefined, named = ChoicePrice.unsaid(a.label, priced);
    const label = a.until && !/^7:00 a\.m\./.test(a.until) && named === 'Make camp for the night'
      ? 'Make camp and sleep' : named;
    const span = a.until ? /^7:00 a\.m\./.test(a.until) ? 'until morning' : `until ${a.until}`
      : /^Make camp/.test(a.label) ? 'until morning'
        : a.minutes && a.minutes > 10 && !ChoiceKind.spans.has(a.does ?? '') ? this.minutes(a.minutes) : '';
    // One that cannot be made now says why beneath it (the coin it costs, the skill it wants), not that no one can.
    // Of a fight only failing would bring on, that it would be one: its odds are the check's, said on the row.
    const odds = a.reckoned && !a.reckoned.failed ? this.chances[a.reckoned.danger] : a.fails ?? '';
    const note = a.disabled ? '' : [[priced, a.terms].filter(Boolean).join(' '), span, a.cast?.said, a.by?.join(', '), odds, a.ground].filter(Boolean).join(' · ');
    const about = [a.about, a.reckoned?.text].filter(Boolean).join(' ');
    return { id, label, tone, ...(a.command ? { command: a.command } : {}), ...a.act ? { act: a.act } : {},
      ...(note ? { note } : {}), ...a.cast && !a.disabled ? { cast: a.cast } : {},
      ...a.costs ? { costs: a.costs } : {}, ...a.decides ? { decides: true } : {}, ...a.final ? { final: true } : {},
      ...a.spends ? { spends: a.spends } : {}, ...a.follows ? { follows: a.follows } : {},
      ...a.looks ? { looks: a.looks } : {}, ...a.fails && !a.disabled ? { fails: a.fails } : {},
      ...(a.minutes ? { minutes: a.minutes } : {}), ...(about ? { about } : {}),
      ...(a.risk ? { risk: true } : {}), ...a.toss ? { toss: true as const } : {},
      ...(a.gutters ? { gutters: a.gutters } : {}),
      ...(a.roused ? { roused: a.roused } : {}), ...(a.sways ? { sways: true } : {}),
      ...(a.disabled ? { disabled: a.disabled } : {}), ...(a.press ? { press: a.press } : {}),
      ...ChoiceKind.of(a),
      ...(a.moves ? { moves: true } : {}), ...(a.teaches ? { teaches: true } : {}),
      ...(a.grave ? { grave: a.grave } : {}), ...(a.answer ? { answer: true } : {}), ...(a.own ? { own: true } : {}),
      ...a.awaited ? { awaited: true } : {},
      ...(a.deed ? { deed: true } : {}), ...(a.spoken ? { spoken: true } : {}), ...a.versus ? { versus: a.versus } : {},
      ...(a.again ? { again: true } : {}), ...(a.alone ? { alone: a.alone } : {}), ...(a.news ? { news: true } : {}),
      ...(a.apart ? { apart: a.apart } : {}), ...(a.instead ? { instead: a.instead } : {}),
      ...(a.folds ? { folds: a.folds } : {}), ...(a.lesson ? { lesson: a.lesson } : {}),
      ...SpellSchools.field(a.targets), ...a.cast?.emblem ? { emblem: a.cast.emblem } : {},
      ...a.price ? { priced: { coin: a.price, ...a.terms ? { terms: a.terms } : {} } } : {} };
  }
  // Nothing is held (the owner, 23 November, OR-185: "No long presses"; a night's rest, a camp and a journey had been,
  // 16 and 18 November): every act is done at one press, and what one spends is said on its row before it is chosen,
  // by the engine for every client: a rest or a camp "until morning" or the hour it ends, a way or a journey how long
  // it takes (its note, above; the journey's card), and whether it ends after dark (Marks). What cannot be undone asks
  // once (Grave), as it always has.
  static journey(command?: string): boolean { return !!command?.startsWith('travel:'); }
  // The pack: each companion's things, and what each can do with them.
  static pack(screen: Screen): Section[] {
    return [
      ...PackAlight.owners(screen).map(owner => {
        const items = PackAlight.carried(screen, owner), out = PackAlight.doused(screen, owner);
        return { id: `pack:${owner}`, title: RowPerson.is(screen, owner) ? 'You carry' : `${PackAlight.whose(screen, owner)} carries`, tone: 'item' as const, glyph: '○',
          choices: [...PackAlight.rows(screen, owner).map(r => out.length ? { ...r, children: this.flatten(out, r.id, 'item') } : r),
            ...Counted.together(items, i => i.kept ?? i.slot ?? '').map(({ item, count }) => this.item(item, count))] };
      }),
      ...this.tending(screen),
    ];
  }
  // Alike things are one row ("Eight torches"), and what is done with it is done with one of them.
  private static item(i: ItemRow, count = 1): Choice {
    const note = i.equipped ? `in use${i.slot ? ` · ${i.slot}` : ''}` : i.kept ?? i.slot ?? '';
    const label = this.upper(count > 1 ? Counted.many(count, i.name.replace(/^(a|an|the|some) /i, '')) : i.name);
    const base = { id: i.id, label, tone: 'item' as const, about: `${i.description}${i.points ? ` ${i.points}` : ''}`,
      ...(note ? { note } : {}) };
    return i.acts.length ? { ...base, children: this.flatten(i.acts, i.id, 'item') } : base;
  }
  private static tending(screen: Pick<Screen, 'party'>): Section[] {
    const tenders = screen.party.filter(m => m.acts.length);
    if (!tenders.length) { return []; }
    return [{ id: 'tend', title: 'Tend the company', tone: 'member', glyph: '✚',
      choices: tenders.flatMap(m => this.flatten(m.acts, `tend:${m.id}`, 'member')
        .map(c => RowPerson.is(screen, m.id) ? c : { ...c, label: Tending.whom(c.label, m.name) })) }];
  }
  static party(screen: Screen): Section[] {
    return [{ id: 'party', title: 'The company', tone: 'member', glyph: '☺', choices: screen.party.map(m => ({
      id: m.id, label: m.name, tone: 'member' as const, note: `${m.line} · level ${m.level}`,
      ...(m.hp ? {} : { about: RowPerson.is(screen, m.id) ? 'You are down.' : `${m.name} is down.` }),
      ...(m.acts.length ? { children: this.flatten(m.acts, m.id, 'member') } : {}) })) }];
  }
  // The acting companion's options in the order a player reaches for them: strike, abilities, spells, then defend,
  // wait or withdraw. Targeted options open the list of eligible targets, each naming whom it is aimed at (targets: the
  // fighter's id), so that a client lights the one aimed at without reading the command.
  static combat(c: CombatScreen): Section[] {
    // A fight that has ended is held on its page, how it ended and what it was worth, until the player goes on.
    if (c.outcome) { return [{ id: 'onward', title: '', tone: 'way', glyph: '→', choices: c.onward ?? [this.onward] }]; }
    if (c.watched) { return [{ id: 'clock', title: '', tone: 'ability', glyph: '▶', choices: c.watched.rows }]; }
    if (!c.ours || c.time?.running) { return c.time?.running ? FightPace.held() : []; }
    if (c.abilities.some(a => a.id === 'celerity')) {
      return FightPace.interrupt(c.abilities.map(a => this.ability(a, c)));
    }
    const risen = FightStakes.risen(c.abilities);
    const titles: Record<string, string> = { tempo: 'Engage', orders: 'Company orders', strike: 'Strike', answer: 'Answer it', out: 'Get out', away: 'Get away', hurt: 'Get away', abilities: 'Abilities', spells: 'Spells',
      carried: 'What you carry', words: 'Words', other: 'Defend, wait or withdraw' };
    const grave = ['grave', 'deadly'].includes(c.danger ?? ''), hurt = c.allies.some(m => m.acting && m.hp <= m.maxHp / 4);
    const flee = c.grind ? 'out' : hurt ? 'hurt' : grave ? 'away' : 'other';
    // A fight the company's blows barely bite, by the third round, offers its way out on the hand, saying why (out;
    // OR-1858: FightTurn); one reckoned grave or deadly among its other rows, not behind Other (away; OR-1391), its
    // threshold having asked first; or by whoever has the turn, at a quarter of their health or less (OR-13019: five
    // presses down at 2 of 15, in a fight reckoned an easy one). Neither above a move of the fighter's own (FightHand,
    // OR-11154).
    return Object.entries(titles).map(([id, title]): Section => {
      const list = c.abilities.filter(a => (risen.includes(a.id) ? 'answer' : a.id === 'flee' ? flee
        : this.kind(a)) === id)
        .sort((a, b) => (a.spell?.level ?? 0) - (b.spell?.level ?? 0)
          || this.last.indexOf(a.id) - this.last.indexOf(b.id));
      // And what cannot be used now, in its place, saying why (the completion plan, §2.4).
      const not = (c.unavailable ?? []).filter(u => (u.carried ? 'carried' : u.spell ? 'spells' : 'abilities') === id)
        .map(u => ({ id: `unusable:${u.id}`, label: u.name, tone: id === 'spells' ? 'spell' as const : 'ability' as const,
          disabled: u.why, ...SpellSchools.field([u.id]) }));
      return { id, title, tone: id === 'spells' ? 'spell' as const : 'ability' as const, glyph: id === 'spells' ? '✦' : '⚔',
        choices: [...['abilities', 'spells'].includes(id) ? this.fold(list, id, c) : list.map(a => this.ability(a, c)), ...not] };
    }).filter(s => s.choices.length).concat(FightPace.of(c));
  }
  // A long list of abilities or spells shows the three that would do most good now, in their usual order, and folds
  // the rest under one choice, a tap away.
  private static fold(list: CombatScreen['abilities'], id: string, c: CombatScreen): Choice[] {
    const rows = SpellForms.rows(list, a => this.ability(a, c));
    if (rows.length <= 4) { return rows; }
    const best = new Set([...rows].sort((a, b) => (b.rank ?? 0) - (a.rank ?? 0)).slice(0, 3));
    const rest = rows.filter(a => !best.has(a)), tone: Tone = id === 'spells' ? 'spell' : 'ability';
    return [...rows.filter(a => best.has(a)), { id: `${ChoiceIds.fold}${id}`, tone, note: `${rest.length} more`,
      label: id === 'spells' ? 'Other spells' : 'Other abilities', children: rest }];
  }
  private static readonly last = ['defend', 'wait', 'flee'];
  private static readonly kinds: Record<string, string> = { melee: 'strike', ranged: 'strike', demand: 'words',
    engage_time: 'tempo', company_strike: 'orders', company_hold: 'orders', defend: 'other', wait: 'other', flee: 'other' };
  private static readonly onward: Choice = { id: 'onward', label: 'Go on', tone: 'way' };
  private static kind(a: CombatScreen['abilities'][number]): string {
    return ChoiceList.kinds[a.id] ?? (a.carried !== undefined ? 'carried' : a.spell ? 'spells' : 'abilities');
  }
  private static ability(a: CombatScreen['abilities'][number], c: CombatScreen): Choice {
    const tone: Tone = a.spell ? 'spell' : 'ability';
    // A levelled spell says how many castings are ready; a cantrip, that it is free.
    const cost = Metamagic.form(a.id) || SpellModes.price(a.id) ? a.price : a.spell && a.spell.level > 0 ? `${a.spell.ready} ready`
      : a.carried === 1 ? 'the last' : a.carried ? `${a.carried} carried` : a.price;
    // Withdrawing ends the fight for all, a call to yield (Parley) if they yield, each said with how likely (sure, now,
    // as a fight comes at the company); what a technique does besides a blow, and when again (MechanicsText.gist).
    const ends = ({ flee: 'ends the fight for all', demand: 'ends the fight if they yield' } as Record<string, string>)[a.id];
    const scope = ends ? `${a.odds === undefined ? '' : a.odds >= 1 ? 'sure, now · ' : `${this.odds(a.odds)} · `}${ends}` : a.targets.length ? ''
      : ({ party: 'the whole company', allies: 'every ally', enemies: 'every foe', all: 'everyone' } as Record<string, string>)[a.scope] ?? '';
    const note = [a.id === `company_${c.company?.order}` ? 'Current order' : '', FightPace.plain(a.id, c), a.turns, cost, a.gist, scope].filter(Boolean).join(' · ');
    const base = { id: `ability:${a.id}`, ...FightStakes.row(a), ...FightPace.short(a.id, c), ...a.rank === undefined ? {} : { rank: a.rank }, ...a.idle ? { idle: true as const } : {}, label: a.name, tone, about: a.id === 'flee' && c.grind ? `${c.grind} ${a.text}` : a.text,
      ...(note || a.step ? { note: [a.step?.leads, note].filter(Boolean).join(' · ') } : {}), ...SpellSchools.field([Metamagic.original(a.id)]) };
    if (!a.targets.length) { return { ...base, command: `${a.id}>` }; }
    const apart = BlowAsked.of(c, a.targets);
    // With only one possible target, or several all the same (ToldApart), there is nothing to choose: the choice names
    // it and acts at once, in words (an arrow had stood between the two: OR-8547).
    if (apart.length === 1) {
      const t = apart[0]!.t, ahead = FightStakes.ahead(t);
      const joined = [a.step?.leads, ...FightStakes.noted(ahead), note, t.against, FightStakes.breaks(t)].filter(Boolean).join(' · ');
      return { ...base, ...ahead, ...FightStakes.aimed(a, ahead), label: `${a.name}: ${RowPerson.aimed(c, t.id) ?? t.name}`, command: `${a.id}>${t.id}`, targets: [t.id], ...joined ? { note: joined } : {} };
    }
    return { ...base, children: apart.map(({ t, tells, alike }) => ({ ...this.target(c, a, t, tells),
      ...alike.length ? { alike: alike.map(o => this.target(c, a, o)) } : {} })) };
  }
  // Whom a move is aimed at, a row: by name, and what tells them from others called alike (ToldApart).
  private static target(c: CombatScreen, a: Move, t: Move['targets'][number], tells = ''): Choice {
    const f = [...c.foes, ...c.allies].find(x => x.id === t.id), ahead = FightStakes.ahead(t);
    const under = (f?.statuses ?? []).filter(s => !s.helps).map(s => s.name), hurt = f && Hurt.word(f);
    const note = [...FightStakes.noted(ahead), FightStakes.breaks(t), hurt, ...under, t.against].filter(Boolean).join(' · ');
    return { id: `ability:${a.id}/${t.id}`, label: [this.aimed(c, t), tells].filter(Boolean).join(', '),
      tone: a.spell ? 'spell' : 'ability', command: `${a.id}>${t.id}`, targets: [t.id], ...note ? { note } : {}, ...ahead,
      ...t.breaks || t.stops ? { stake: FightStakes.breaks(t) } : {} };
  }
  private static aimed(c: CombatScreen, t: { id: string; name: string }): string {
    const you = RowPerson.aimed(c, t.id);
    return you ? this.upper(you) : t.name;
  }
  // A blow's chance as people put it (Odds).
  static odds(p?: number): string { return Odds.said(p); }
  // Every choice in a list of sections, in display order (what digits and arrow keys walk through).
  static all(sections: Section[]): Choice[] { return sections.flatMap(s => s.choices); }
  static find(sections: Section[], id: string): Choice | undefined { return this.walk(this.all(sections), id); }
  // The choice that does this command, among these and theirs.
  static command(choices: Choice[], command: string): Choice | undefined {
    for (const c of choices) {
      if (c.command === command) { return c; }
      const inner = c.children && this.command(c.children, command);
      if (inner) { return inner; }
    }
    return undefined;
  }
  private static walk(choices: Choice[], id: string): Choice | undefined {
    for (const c of choices) {
      if (c.id === id) { return c; }
      const inner = c.children && this.walk(c.children, id);
      if (inner) { return inner; }
    }
    return undefined;
  }
  static upper(s: string): string { return s.charAt(0).toUpperCase() + s.slice(1); }
  // A name inside a sentence: "The Returning Oar" reads "the Returning Oar".
  static inline(name: string): string { return name.replace(/^(The|A|An) /, m => m.toLowerCase()); }
  static span(m: number): string {
    const words: Record<number, string> = { 20: 'twenty minutes', 30: 'half an hour', 60: 'an hour', 90: 'an hour and a half',
      120: 'two hours' };
    return words[m] ?? this.minutes(m);
  }
  static minutes(m: number): string {
    return m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ''}` : `${m}m`;
  }
}
