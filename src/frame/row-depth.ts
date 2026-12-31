import type { Aspect, Ground, Signal, Source } from '../presentation/glance-types';
import type { Leaf } from '../presentation/fold';
import { Emphasis } from '../presentation/emphasis';
import { DailyNeeds } from '../presentation/daily-needs';
import { Presses, type Press } from '../presentation/press';
import { ChoiceList, type Choice } from '../presentation/choice-list';
import { ChoicePrice } from '../presentation/choice-price';
import { QuestionTitle } from '../presentation/question-title';
import { Words } from '../presentation/words';
import { MarkAsked, type Asked } from './mark-asked';

// A row's three depths (the owner, 28 November, OR-2223: "favor just printing out the high-level intent for actions if
// they're long at all, and have the full title somewhere else … deep explanations of the action, but the high-level
// presentation in the four menu items is simple and clear";
// doc/design/direction-2026-11-28-spectrum.md (archived: docs-prune-2026-12-28)). Every row the
// engine asks carries them, so that every client reads the same:
// - intent: what it is, short enough for one of the four ("Ask about the barrow", "Go down", "Pay the toll"): the
//   title itself where it is short, else worked out from its words here (RowDepth.intent), never written by an author;
// - title: its full words, as the page draws them where there is room;
// - why: for a row in an Atlas colour, what each colour means here and how the company knows it: the grounds' entitled
//   words (Grounds, Glance.grounds, carried by each witness of its leaves), never words made up for it.
// - says: where the intent is drawn, what the title says beyond it, never its words again (the owner, 30 November,
//   night: "We should use subtitles to unpack what the action item is, not to mostly repeat its text"): what its cut
//   phrases say ("Down the cut to Porthalen · likely · one try" under "Pole Ianto's fuel boat"; "Wenna goes first").
// - stake: what the press takes from the purse, the hours of a long way or of a try that may fail, that there is one
//   try, its odds, the fight that failing brings, a load that would slow the company, and how a fight it begins would
//   go, where the intent drops them: from the act's own fields (Choice.costs, Choice.spends, Choice.final,
//   Choice.looks, Choice.fails, Choice.follows, its fight's mark), the one that weighs most first, drawn on the row by
//   every client, lit or not (OR-11567: "Sit down across from Morwen" had taken a coin, said only in the line under
//   the rows, and only of the row lit).
// - more: whether a second look at it says anything (what it says beyond its intent, or a why), and how a hand that
//   cannot hover reaches it (OR-2270; the owner, 28 November: a tap reads, a long press commits): 'press', the row's
//   own press, where the engine says the row is held (Press, OR-1975: a press reads it and a hold takes it); 'beside',
//   a small mark beside the row, where a press takes it, as every row of play is taken (OR-185), so that a tap meant
//   to read never does the act. A row with nothing more says none, and no client draws a way to it.
export interface Why { aspect: Aspect; means: string; said: string; source: Source; signal: Signal }
export type More = 'press' | 'beside';
// - asked: what a marked row answers when the player asks why it is marked (MarkAsked), whole.
// - odds: which of what it stakes is how its try looks, the last a row with no room for all of it leaves out (few).
export interface Depth { intent: string; title: string; says?: string; stake?: string; odds?: string; why?: Why[];
  more?: More; asked?: Asked[] }
// What a row stakes, as its act says it.
export type Staked = Pick<Choice, 'costs' | 'final' | 'spends' | 'follows' | 'looks' | 'fails' | 'disabled'> & { fight?: string; terms?: string };
// What of a depth a second look is said from.
type Colour = Pick<Why, 'aspect' | 'said'> & Partial<Pick<Why, 'means'>>;
interface Weighed { title: string; says: string; why: readonly Colour[] }
export class RowDepth {
  // How many characters one of the four holds on its first line on a phone: measured on the built page at 390 wide (28
  // November: Source Sans 3 at 15.5 px, the row's words about 270 px; four long titles broke after 28, 34, 34 and 41
  // characters), as the census counts what is wider (scripts/row-depths.ts).
  static readonly width = 34;
  // And where there is room for its title (OR-8558): at 1280 the menu's column is min(34rem, 42vw) less its insets
  // (frame.css: about 481 px), its words the row's less its padding and edge (menu.css: about 443 px), at the phone's
  // measure of about 7.9 px a character, 55 characters; and no less at any width over a phone's (601 px: 80% of it,
  // the safe zone's, the same 443 px). A title wider than that is drawn by its intent wherever it is drawn.
  static readonly desk = QuestionTitle.desk;
  // The words a row is drawn by, on one line (OR-8558: never two, never cut by a client): its intent on a phone
  // (narrow), its title where there is room for it, else its intent.
  static line(depth: Pick<Depth, 'intent' | 'title'>, narrow: boolean): string {
    return narrow || depth.title.length > this.desk ? depth.intent : depth.title;
  }
  // press: how the row is taken, where the engine says (Press); none, a press takes it.
  static of(title: string, leaves: readonly Leaf[] = [], press?: Press, staked: Staked = {}): Depth {
    const intent = this.intent(title), stakes = this.stakes(intent, staked);
    const why = this.fought(this.why(leaves), staked);
    // What stands on the row itself is not said again beneath it.
    const says = this.beyond(intent, title.split(' · ').filter(s => !stakes.includes(s)).join(' · '));
    const more = !!says || why.length > 0, stake = stakes.join(' · '), asked = MarkAsked.of(leaves);
    return { intent, title, ...says ? { says } : {}, ...stake ? { stake } : {},
      ...staked.looks && stakes.includes(staked.looks) ? { odds: staked.looks } : {}, ...why.length ? { why } : {},
      ...asked.length ? { asked } : {}, ...more ? { more: Presses.held(press) ? 'press' as const : 'beside' as const } : {} };
  }
  // A danger's why without how its fight would go, where the row says that ("Danger: easily won: It is no match for
  // you." under "Attack the dead cat · easily won").
  private static fought(why: Why[], { fight }: Staked): Why[] {
    return fight ? why.map(w => w.aspect === 'danger' ? { ...w, said: w.said.replace(`${fight}: `, '') } : w) : why;
  }
  // In the order a title says them ("Heave · unlikely · one try"). One that cannot be done says why instead.
  private static stakes(intent: string, c: Staked): string[] {
    const said = c.disabled ? [] : [c.costs && !ChoicePrice.says(intent, c.costs) ? [`${c.costs} coin`, c.terms].filter(Boolean).join(' ') : '',
      c.spends ? ChoiceList.minutes(c.spends) : '', ...c.follows?.split(' · ') ?? [], c.looks ?? '',
      c.final ? 'one try' : '', c.fails ?? '', c.fight ?? ''];
    return said.filter(s => s && !intent.includes(s));
  }
  // What of it the words drawn leave out: a title drawn whole says its coin, its one try and its odds, never a way's
  // hours.
  static staked(stake: string | undefined, drawn: string): string {
    // That failing means a fight, said by the words drawn (Patience), is not said again beside how hard a one.
    const { fought } = Words, told = drawn.includes(fought);
    return (stake?.split(' · ') ?? []).filter(s => !drawn.includes(s))
      .map(s => told && s.startsWith(`${fought}: `) ? s.slice(fought.length + 2) : s).join(' · ');
  }
  // What a row says of it with no room for the whole, the longest first: a check's odds with the coin and hours before
  // them, the odds alone, and those in one word; of what is no check, the first. The hours had been kept and the odds
  // let go ("Work out the missing wheel's teeth", of "2h · unlikely"), and in a talk all of it (OR-12463). A fight that
  // failing brings is said before the odds alone are: by itself with them, or as "or a fight" (OR-14109).
  static few({ stake, odds }: Pick<Depth, 'stake' | 'odds'>, drawn: string): string[] {
    const said = this.staked(stake, drawn).split(' · ').filter(Boolean), at = said.indexOf(odds ?? '');
    const fight = said.find(s => s.startsWith('fail, and you '));
    if (at < 0) { return fight ? [fight, 'or a fight'] : said.slice(0, 1); }
    const short = odds!.replace(/^an (even) chance$/, '$1');
    return [...new Set(fight ? [`${odds} · ${fight}`, `${short}, or a fight`, 'or a fight']
      : [said.slice(0, at + 1).join(' · '), odds!, short])];
  }
  // A row's own note less what stands on the row itself: its price, its hours, alone or at the end of what it says
  // ("5 coin · would join you, 5 coin" beside Theobald's asking); and, on a row that asks them to, that they would.
  static unstaked(note: string | undefined, stake: string | undefined, intent = ''): string | undefined {
    const on = stake?.split(' · ') ?? [], asks = / join the company$/.test(intent);
    return note?.split(' · ').filter(s => !on.includes(s)).map(s => {
      const own = on.find(o => s.endsWith(`, ${o}`));
      return own ? s.slice(0, -own.length - 2) : s;
    }).filter(s => !(asks && s === 'would join you')).join(' · ') || undefined;
  }
  // What stands beside a row's words: what it costs, takes and risks that they leave out, of its stake and of its own
  // note; nothing else (OR-13798, the owner's strict budget: 393 of 1318 rows had carried a note, 9 in 10 of them the
  // indicator's meaning again, a list of what More ways holds, or a way already named).
  static beside({ stake, intent }: Partial<Depth>, drawn: string, note?: string): string | undefined {
    const on = this.staked(stake, drawn), own = this.unstaked(note, on, intent)?.split(' · ') ?? [];
    const sells = /^Sell /.test(drawn);
    return [on, ...own.filter(s => this.borne.test(s) || sells && / coin$/.test(s))].filter(Boolean).join(' · ') || undefined;
  }
  // The rest of its note, for a second look at it.
  static further({ stake, intent }: Partial<Depth>, drawn: string, note?: string): string | undefined {
    const on = this.beside({ stake, intent }, drawn, note)?.split(' · ') ?? [];
    return this.unstaked(note, stake, intent)?.split(' · ').filter(s => !on.includes(s)).join(' · ') || undefined;
  }
  // Hours, the odds of a fight and those of a try, alone.
  private static readonly borne = new RegExp(`^(?:\\d+h(?: \\d+m)?|\\d+m|likely|unlikely|an even chance|${
    Object.values(ChoiceList.chances).join('|')})$`);
  static wide(intent: string): boolean { return intent.length > this.width; }
  // What a second look at a row says beyond the words drawn, and never those words again: what its title says beyond
  // its intent, where the intent was drawn, and each colour's why ("To learn: Holgar told you how things are"); for
  // the rail's diamond, its why alone (Rail.why). gilded: whether the aim's gold is drawn here, without which its why
  // is not said either. What a press costs or risks first (weighed).
  static look(depth: Partial<Weighed>, drawn?: string, gilded = true): string[] {
    const { costs, rest } = this.weighed(depth, drawn, { gilded });
    return [...costs, ...rest];
  }
  // The same in two parts, for a line with no room for all of it (OR-11206): what a press costs or risks, never cut
  // (what its title says beyond its intent, a danger's why, and the row's own note of its price, its hours and its
  // odds, where the client does not say that on the row itself), and the rest, which may be (why it is the aim's, what
  // is to be learned of it).
  static weighed(depth: Partial<Weighed>, drawn?: string, { note = '', gilded = true }: { note?: string;
    gilded?: boolean } = {}): { costs: string[]; rest: string[] } {
    const why = (depth.why ?? []).filter(w => gilded || w.aspect !== 'undertaking')
      .map(w => ({ danger: w.aspect === 'danger', said: `${this.upper(w.means ?? Emphasis.word(w.aspect))}: ${w.said}` }))
      .filter(w => drawn === undefined || !this.repeats(drawn, w.said));
    const beyond = depth.says && drawn !== undefined && drawn !== depth.title ? [depth.says] : [];
    const own = [...beyond, ...why.filter(w => w.danger).map(w => w.said)];
    // Nor is a note a colour's why says after it ("seen for yourself · To learn: seen for yourself": OR-11586).
    const rest = why.filter(w => !w.danger).map(w => w.said);
    const noted = note && !own.some(l => l.includes(note)) && !rest.some(l => l.includes(`: ${note}`))
      && !this.repeats([drawn ?? '', ...own].join(' '), note);
    return { costs: noted ? [note, ...own] : own, rest };
  }
  // What the title says beyond its intent, where the intent is its head: the phrases cut from it ("for Wenna",
  // "· likely · one try", "Wenna goes first"), and nothing where they would say its words again.
  static beyond(drawn: string, full: string): string | undefined {
    // Of a thing named before its act, what the act says beyond the act drawn ("And let her deal you a hand").
    const thing = this.titled.exec(full), act = this.titled.exec(drawn);
    const [title, intent] = thing ? [this.upper(thing[2]!), this.upper(act?.[2] ?? drawn)] : [full, drawn];
    const lie = intent.startsWith('Lie to ') && this.lie.exec(title)?.[2];
    if (lie) { return this.upper(lie); }
    if (intent === title || !title.startsWith(intent)) { return undefined; }
    // Whom an act is for is said before words set apart of its thing: "With not a moth-hole in it for Giles Marsh".
    const rest = title.slice(intent.length)
      .replace(/^, ([^,·]+) (for (?:[A-Z][\w'’-]*(?: (?=[A-Z])|$))+)$/, '$2, $1')
      .replace(/^[\s,;:·—–-]+/, '').trim()
      // Under what is set out to do, the way it goes by is where a press of it goes, as the row's own note has it: "By
      // Halcyon's docking ring" had stood after "To Halcyon's docking ring" (Tethys's concourse, 31 December).
      .replace(/^by /, title.startsWith('Set out ') ? 'to ' : '$&');
    if (!rest || this.repeats(intent, rest)) { return undefined; }
    // What says which thing is meant is said with the thing: "Of Arawn after the work in Grovewatch" had stood alone
    // under "Ask at the church" (returner-v3-3, P22).
    const whose = /^(?:of|that) /.test(rest) && this.last.exec(intent)?.[0];
    return this.upper(whose ? `${whose} ${rest}` : rest);
  }
  // The thing a row's words end on.
  private static readonly last = /\b(?:the|an?|[\w-]+['’]s) (?:[\w-]+ ){0,2}[\w-]+$/i;
  // Each colour the row bears, in the one precedence (Emphasis), with the first ground that entitles it. Never that
  // somebody may have something for you: "To gain: the woodcutter may have something for you" told nothing the green
  // beside it did not (25 December). What is owed or would be bought is known, and is said.
  static why(leaves: readonly Leaf[]): Why[] {
    const grounds = leaves.flatMap(l => l.witnesses.flatMap(w => w.grounds ?? []));
    const borne = new Set(leaves.flatMap(l => l.witnesses.flatMap(w => w.aspects)));
    const why = [...Emphasis.ranked([...borne]), ...borne.has('companionship') ? ['companionship' as const] : []]
      .flatMap(a => {
        const g = grounds.find(x => x.aspect === a && !(a === 'payoff' && x.courtesy));
        return g ? [{ aspect: a, means: this.means(g), said: g.said, source: g.source, signal: g.signal }] : [];
      });
    // An aim's words are said once, by the first colour that says them: the brothers' errand had been said whole three
    // times over one row ("Your aim: …", "To gain: an errand for Clovis: …", "To learn: an aim you hold: …"; OR-12978).
    return why.map((w, i) => {
      const aim = /^(?:an errand for [^:]+|an aim you hold|you were told of it): (.+)$/.exec(w.said)?.[1];
      return aim && why.slice(0, i).some(o => o.said.includes(aim))
        ? { ...w, said: w.said.slice(0, -aim.length - 2) } : w;
    });
  }
  // A colour's word, which its ground is said after: more of a thing where the ground is how it is known already ("To
  // learn more: Beatrix told you some of it"; "To learn: Beatrix told you" was a broken line, OR-11652).
  // An aim held and not followed is said as one held: a candle's foot had read "Your aim: Kill the hollow's wolf" of a
  // wolf nobody had set out after (OR-13016).
  private static means(g: Pick<Ground, 'aspect' | 'source' | 'fact' | 'held'>): string {
    if (g.held) { return 'an aim you hold'; }
    const known = g.aspect === 'knowledge' && (!!g.fact || g.source === 'testimony');
    return `${Emphasis.word(g.aspect)}${known ? ' more' : ''}`;
  }
  // The title where it fits; else its words taken down, a step at a time, to what it is: the act before what is said
  // beside it (" · likely"), before the clause after it (", and say what you found"), the act after the talk that
  // leads to it ("Talk to Bartle — talk shop with Bartle"), the question asked after whom it is asked of ("Gek: the
  // coin on the cord …"), the asking without the name ("Ask the reeve about …"), and its last phrases of place and
  // purpose ("… for Wenna", "… above Porthalen"). Each step keeps what it took only where at least two words are
  // left and none hangs at the end ("Take the fiddle down from"); a title no step brings within the width stays as it
  // is taken down, and the census counts it (scripts/row-depths.ts). Before the phrases are shed (OR-2271), a person
  // asked or told is called by the first of their names ("Ask Dai Probert to join the company": "Ask Dai to join the
  // company"), and a telling of how something stands is the telling of it ("Tell Holgar the fuel boat is at the quay":
  // "Tell Holgar of the fuel boat").
  static intent(title: string, room = this.width): string {
    let t = title.trim();
    for (const step of this.steps) {
      if (t.length <= room) { return t; }
      const next = step === 'clause' && this.speech(t) ? undefined : this.step(step, t);
      if (next && this.whole(next)) { t = next; }
    }
    while (t.length > room && !this.speech(t)) {
      const next = this.shed(t);
      if (!next) { break; }
      t = next;
    }
    return t;
  }
  // OR-8558 added five, for the lens's rows the four had never held: a bearing's ground ("South-east: open fields"),
  // the first of two acts joined ("Sit down across from Morwen", of "… and let her deal you in"), the help given
  // without whom it is given to (as the asking is: "Help take the old pump apart"), one sat with or come from by
  // the first of their names ("from Morwen Ashlock": "from Morwen"), and a road named by the places it is between.
  // And a thing named before its one act (DR-389, ThingTitle), kept by a shorter name where the act goes with that.
  // And a row led for what the company needs keeps the need, its place made shorter ("To the loft, for your own bed"),
  // or gone: "Go for a bed" (DailyNeeds, OR-11311).
  private static readonly steps = ['wanted', 'noted', 'dashed', 'bearing', 'thing', 'asked', 'clause', 'anded',
    'nameless', 'named', 'firsted', 'between', 'told', 'pretended', 'measured', 'quartered', 'owned'] as const;
  private static step(step: (typeof RowDepth.steps)[number], t: string): string | undefined {
    return step === 'noted' ? t.split(' · ')[0] : step === 'clause' ? t.split(/[,;] /)[0] : this[step](t);
  }
  private static wanted(t: string): string | undefined {
    const led = DailyNeeds.parted(t), room = led ? this.width - led.tail.length : 0;
    if (!led?.alone) { return led?.head; }
    const head = this.intent(led.head, room);
    return head.length <= room ? `${head}${led.tail}` : led.alone;
  }
  // "South-east: open fields south-east of Brookfield" as "South-east: open fields": a bearing and what lies on it,
  // to its first phrase of place.
  private static bearing(t: string): string | undefined {
    const m = /^((?:North|South|East|West)(?:-(?:east|west))?): (.+)$/.exec(t);
    if (!m) { return undefined; }
    const ground = m[2]!.split(this.bearings)[0]!;
    return `${m[1]}: ${ground}`;
  }
  private static readonly bearings = new RegExp(' (?=(?:about|of|by|beyond|near|round|past'
    + '|(?:north|south|east|west)(?:-(?:east|west))?) )');
  // "Sit down across from Morwen and let her deal you in" as "Sit down across from Morwen": the first of two acts,
  // without the comma they were joined by.
  private static anded(t: string): string | undefined {
    const m = / and (?=(?:let|say|ask|tell|take|go|come|see|wait|bring|give|try|make|keep|get|show|watch) )/.exec(t);
    return m ? t.slice(0, m.index).replace(/[,;]$/, '') : undefined;
  }
  // "from Morwen Ashlock" as "from Morwen": one sat with or come from by the first of their names.
  // Only where that brings it within the width: else the name stays whole.
  private static firsted(t: string): string | undefined {
    const next = t.replace(/\b(from|with) ([A-Z][\w'’-]*)(?: [A-Z][\w'’-]*)+\b/, '$1 $2');
    return next === t || this.wide(next) ? undefined : next;
  }
  // "To the road between Porthalen and Brookfield" as "To the Porthalen–Brookfield road": a way between two places
  // named by them; and the way into a country named for two, by the first ("To the way into Tolleth").
  private static between(t: string): string | undefined {
    const m = /^(To|Into|Onto|Along) the ([\w-]+) between ([A-Z][\w'’-]*) and ([A-Z][\w'’-]*)$/.exec(t);
    return m ? `${m[1]} the ${m[3]}–${m[4]} ${m[2]}` : /^To the way into [A-Z][\w'’-]*(?= and )/.exec(t)?.[0];
  }
  // "Pretend to two footpads you are after the same thing" as "Lie to two footpads": what the lie is, said beyond it.
  private static pretended(t: string): string { return t.replace(this.lie, 'Lie to $1'); }
  private static readonly lie = /^Pretend to (.+?) (you are .+)$/;
  // "Gather a handful of bergamot leaves" as "Gather bergamot leaves": how much of it is for the title to say.
  private static measured(t: string): string | undefined {
    const some = '(?:bunch|bundle|cluster|handful|sprig|strand|twist)';
    return t.replace(new RegExp(`^(Gather|Collect|Take|Pick) an? (?:[a-z]+ )?${some} of `), '$1 ');
  }
  // "To open fields south-east of Brookfield" as "To open fields": the map says what lies which way of a town.
  private static quartered(t: string): string | undefined {
    return t.replace(/ (?:north|south|east|west)(?:-(?:east|west))? of [A-Z].*$/, '');
  }
  // "Back to the foot of the sounding-shaft" as "Back to the sounding-shaft's foot": a part of something by its owner;
  // of several, "the steps' foot".
  private static owned(t: string): string | undefined {
    return t.replace(new RegExp(`\\bthe (${[...this.parts].join('|')}) of (the [\\w-]+(?: [\\w-]+)?)$`),
      (_, part: string, owner: string) => `${owner}${/[^s]s$/.test(owner) ? "'" : "'s"} ${part}`);
  }
  // Of "X — Y": the act after a talk or a way that leads to it, else the act before what is said of it.
  private static dashed(t: string): string | undefined {
    const m = /^(.+?) — (.+)$/.exec(t);
    if (!m) { return undefined; }
    return /^(Talk to|To|Into|Out|Up|Down|Across|Through|Back|Over|Under) /.test(m[1]!) ? this.upper(m[2]!) : m[1];
  }
  // "The cards on the doorstep: play the hand out" as "The cards: play the hand out": the thing by the longest name
  // that leaves room for its act whole, else by the shortest, the act taken down to go with it; none where no words
  // do, and the act is then said alone (asked). Never a question put to someone ("The factor: where his drove went").
  private static thing(t: string): string | undefined {
    const m = this.titled.exec(t);
    if (!m) { return undefined; }
    const names = this.called(m[1]!), least = names.at(-1)!, act = this.upper(m[2]!);
    const said = names.some(n => n.length + 2 + act.length <= this.width) ? act
      : this.intent(act, this.width - least.length - 2);
    const name = names.find(n => n.length + 2 + said.length <= this.width);
    return name && `${name}: ${said.charAt(0).toLowerCase()}${said.slice(1)}`;
  }
  // The act of a title that names its thing first ("The altar of Nodens: leave an offering"), else the title.
  static act(t: string): string { const m = this.titled.exec(t); return m ? this.upper(m[2]!) : t; }
  private static readonly titled = new RegExp('^((?:The|A|An|Some) [^:]+): '
    + '(?!(?:what|whether|where|why|how|who|if|when|the|a|an|his|her|their|its|your|some)\\b)(.+)$');
  // A thing's names, the longest first: to its first phrase of place ("The fiddle" of "… over the settle"), without its
  // owner's ("The fiddle" of "The old man's fiddle"), and by its noun alone ("The bird" of "The clockwork bird").
  private static called(name: string): string[] {
    const head = name.split(this.placed)[0]!;
    const owned = head.replace(/^.*[’']s /, 'The ');
    return [name, head, owned, / of /.test(owned) ? owned : `The ${owned.split(' ').at(-1)!}`];
  }
  private static readonly placed =
    / (?=(?:\w+ed )?(?:in|on|at|by|over|under|across|round|near|beside|behind|from|with|of the) )/;
  // Of "Gek: the coin on the cord", the question asked after it; of "Wenna: light a torch", the act.
  private static asked(t: string): string | undefined {
    const m = /^([A-Z][^:]{0,40}): (.+)$/.exec(t);
    if (!m) { return undefined; }
    const after = m[2]!, whose = this.meant(m[1]!, after);
    if (whose && !this.wide(`${whose}: ${after}`)) { return `${whose}: ${after}`; }
    const would = this.would(whose, after) ?? this.bidden(m[1]!, after);
    if (would) { return would; }
    if (/^(what|whether|where|why|how|who|if|when)\b/.test(after)) { return `Ask ${after}`; }
    return /^(the|a|an|his|her|their|its|your|some)\b/.test(after) ? `Ask about ${after}` : this.upper(after);
  }
  // The first name of whoever is asked, where the question says he, she or they: with nobody named, "Ask why she was
  // left behind" had asked it of no one on a phone ("Sibyl Bywater: why she was left behind"; OR-12165).
  private static meant(name: string, after: string): string | undefined {
    const first = /^([A-Z][\w'’-]*)(?: [A-Z][\w'’-]*)*$/.exec(name)?.[1];
    return first && !/^(The|An?|Some)$/.test(first) && /\b(?:he|she|they|him|her|them|his|their)\b/.test(after) ? first
      : undefined;
  }
  // "Joyce Lamb: whether she would come along" as "Ask Joyce to come along": two such at one shrine had stood as one
  // row twice, "Ask whether she would come along", neither saying of whom (OR-12982).
  private static would(whose: string | null | undefined, after: string): string | undefined {
    const what = /^whether (?:he|she|they) would (.+)$/.exec(after)?.[1], said = `Ask ${whose} to ${what}`;
    return whose && what && !this.wide(said) ? said : undefined;
  }
  // "Averne Fennick: to join the company" as "Ask Averne to join the company": the row had read "To join the company",
  // of nobody, on two pages of a church with a stranger in it (OR-13388).
  private static bidden(name: string, after: string): string | undefined {
    const said = [name, Words.given(name)].map(n => `Ask ${n} ${after}`);
    return /^[A-Z][\w'’-]*(?: [A-Z][\w'’-]*)*$/.test(name) && /^to [a-z]/.test(after)
      ? said.find(s => !this.wide(s)) : undefined;
  }
  // "Ask the reeve about the sea-gate" as "Ask about the sea-gate": whom it is asked of is the page's to show. One
  // asked by name keeps it where what is asked about can be said shorter and still be known ("Ask Ziven about the
  // clerk", of "… the clerk with the chain"; never "about the way", of "… the way to the old halls": OR-11881).
  private static nameless(t: string): string | undefined {
    if (/^Help (?:[A-Z][\w'’-]* ){1,3}(?=[a-z])/.test(t)) { return t.replace(/^Help (?:[A-Z][\w'’-]* ){1,3}/, 'Help '); }
    const m = /^(Ask|Tell) ((?:[A-Z][\w'’-]* )+)((?:about|how|why|what|whether|where|who|if|when) .+)$/.exec(t);
    const whose = m && this.meant(m[2]!.trim(), m[3]!), said = whose && `${m[1]} ${whose} ${m[3]}`;
    if (said && !this.wide(said)) { return said; }
    const would = this.would(whose, m?.[3] ?? '');
    if (would) { return would; }
    const kept = /^Ask [A-Z][\w'’-]* about /.test(t) ? this.shed(t) : undefined;
    if (kept && !this.wide(kept) && / about /.test(kept) && !/^ (?:to|of|for) /.test(t.slice(kept.length))) {
      return kept;
    }
    const bare = t.replace(/^(Ask|Tell) (?:\S+ ){1,4}?(about|how|why|what|whether|where|who|if|when) /, '$1 $2 ');
    // A telling as long without the name keeps it: "Tell what the hill is waiting for, and that it is hers to decide"
    // was told to nobody, and hers was no one's (OR-12865).
    return bare === t || this.speech(t) && this.wide(bare) ? undefined : bare;
  }
  // "Ask Dai Probert to …" as "Ask Dai to …": of a run of names after the asking or telling, the first.
  private static named(t: string): string | undefined {
    const m = /^(Ask|Tell|Thank|Pay|Warn) ([A-Z][\w'’-]*)((?: [A-Z][\w'’-]*)+)( .+)?$/.exec(t);
    return m ? `${m[1]} ${Words.given(`${m[2]}${m[3]}`)}${m[4] ?? ''}` : undefined;
  }
  // "Tell Holgar the fuel boat is at the quay" as "Tell Holgar of the fuel boat": what is told of, where it is told how
  // that stands.
  private static told(t: string): string | undefined {
    const m = /^Tell ([A-Z][\w'’-]*) ((?:the|a|an|his|her|their|its|your|our) .+?) (?:is|are|was|were|has|had|have) .+$/
      .exec(t);
    return m ? `Tell ${m[1]} of ${m[2]}` : undefined;
  }
  // The title less its last phrase of place or purpose that leaves it whole, the latest first.
  private static readonly phrase = new RegExp(` (?:${['to', 'down', 'for', 'at', 'in', 'on', 'from', 'over', 'behind',
    'under', 'past', 'above', 'below', 'by', 'round', 'through', 'along', 'across', 'toward', 'towards', 'into',
    'before', 'after', 'beside', 'with', 'beyond', 'near', 'of', 'that(?= (?:lies|stands|hangs|leads|waits|runs) )']
    .join('|')})(?= )`, 'g');
  // A head left on a particle after the thing it is done to ("Hold the boy's kite up") only where no other head is.
  private static shed(t: string): string | undefined { return this.shedding(t, false) ?? this.shedding(t, true); }
  private static shedding(t: string, lenient: boolean): string | undefined {
    const at = [...t.matchAll(this.phrase)].map(m => m.index).reverse();
    for (const i of at) {
      const head = t.slice(0, i);
      // Never "to" before an act ("Ask Dai to join"): only before a place or a person ("to the reeve", "to Porthalen").
      if (/^ to /.test(t.slice(i)) && !/^ to (the|a|an|[A-Z])/.test(t.slice(i))) { continue; }
      // Nor "of" within a thing's name ("the jar of day"): only before a place or a person ("of the brothers' house").
      if (/^ of /.test(t.slice(i)) && !/^ of (the|a|an|[A-Z])/.test(t.slice(i))) { continue; }
      if (this.whole(head) && this.object(head, lenient)) { return head; }
    }
    return undefined;
  }
  // A saying (the owner, 30 November, night: "'Say you have come' — well, okay?"): what is said is the act, so none of
  // its words is shed ("Say you have come for the woundwort", "Tell Owain nobody hangs for four cattle").
  static speech(t: string): boolean {
    return /^(Tell|Say|Answer|Admit|Promise|Swear|Agree|Insist|Claim|Deny|Confess|Remind|Beg|Plead|Lie)\b/.test(t);
  }
  // A head left by shedding ends on what the act is done to, or where it goes: a thing named after its article or its
  // owner ("Collect the dead man's box", "Take the fiddle"), or a name ("Talk to Finnan"); never on a verb or a
  // particle that wanted what was shed ("Sit down across", "Your sister went", "Ask what is out").
  private static object(head: string, lenient = false): boolean {
    const words = head.split(/\s+/), last = words.at(-1)!;
    if (this.asking(words)) { return true; }
    if (lenient && this.parted(words)) { return true; }
    if (this.particles.has(last.toLowerCase()) || this.subject(words) || this.part(words)) { return false; }
    if (words.length > 1 && /^[A-Z]/.test(last)) { return !/^(Ask|Tell)$/.test(words[0]!) || words.length > 2; }
    return this.fetched.test(words.at(-2) ?? '')
      || words.slice(1, -1).some((w, i) => this.articles.test(w) && words.length - (i + 1) <= 5);
  }
  // What is had by the measure, with no article ("Resolve to get charcoal", of "… from Ianto's fuel boat").
  private static readonly fetched = /^(get|fetch|bring|buy)$/i;
  // A head that ends on a clause's subject still waiting for its verb ("Resolve to find out why the survey outpost",
  // shed of "on Tethys IV went silent": OR-8694): the words after its last "why", "whether", "how" … are a thing named
  // after its article and no copula, so what was shed held the clause's verb.
  private static subject(words: readonly string[]): boolean {
    const k = words.findLastIndex((w, i) => i > 0 && this.openers.test(w)), rest = words.slice(k + 1);
    return k > 0 && rest.length >= 2 && this.articles.test(rest[0]!)
      && !rest.some(w => this.copulas.has(w.toLowerCase()));
  }
  // A part of something names nothing with the thing shed of it: "Into the foot" (of the sounding-shaft), "Put an ear"
  // (to the stone), "To the mouth" (OR-12977).
  private static part(words: readonly string[]): boolean {
    return /^(?:the|an?)$/.test(words.at(-2) ?? '') && this.parts.has(words.at(-1)!);
  }
  private static readonly parts = new Set(['foot', 'head', 'top', 'mouth', 'end', 'edge', 'side', 'back', 'bottom',
    'way', 'rest', 'ear', 'eye', 'hand', 'piece', 'part', 'heart', 'middle']);
  // A thing named and the particle its act takes after it ("Hold the boy's kite up", "Take the old pump apart"): the
  // particle after the thing, never after another particle ("Sit down across").
  private static parted(words: readonly string[]): boolean {
    const last = words.at(-1)!.toLowerCase(), before = words.at(-2)?.toLowerCase() ?? '';
    return words.length >= 4 && this.separable.has(last) && !this.particles.has(before)
      && words.slice(1, -2).some(w => this.articles.test(w));
  }
  private static readonly separable = new Set(['up', 'down', 'out', 'off', 'away', 'back', 'apart', 'over']);
  private static readonly openers = /^(why|whether|how|where|when|who|what|if)$/i;
  private static readonly particles = new Set(['down', 'up', 'out', 'in', 'off', 'away', 'back', 'across', 'over',
    'through', 'about', 'around', 'round', 'along', 'there', 'here', 'it', 'them', 'him', 'her', 'you', 'us', 'me', 'went', 'come',
    'came', 'go', 'is', 'are']);
  // A thing named after its article, its owner or how many there are ("two sacks of charcoal").
  private static readonly articles = new RegExp('^(the|a|an|his|her|their|its|your|our|my|some|any|this|that|two|three|'
    + 'four|five|six|seven|eight|nine|ten|\\d+|[\\w-]+[\'’]s)$', 'i');
  private static readonly hanging = new Set(['the', 'a', 'an', 'of', 'to', 'and', 'or', 'but', 'is', 'are', 'was',
    'were', 'be', 'will', 'would', 'from', 'with', 'for', 'at', 'in', 'on', 'by', 'his', 'their', 'its', 'my',
    'your', 'our', 'that', 'which', 'who', 'what', 'whether', 'how', 'why', 'where', 'if']);
  // At least two words, none of them hanging at its end; a question asked ends whole on its verb ("Ask what the
  // matter is", "Ask where the boat was"), where a telling does not ("Tell Holgar the fuel boat is").
  private static whole(t: string): boolean {
    const words = t.trim().split(/\s+/), last = words.at(-1)!.toLowerCase();
    return words.length >= 2 && (!this.hanging.has(last) || this.asking(words)
      || /\blet (?:you|us|me|him|her|them) by$/i.test(t));
  }
  private static readonly copulas = new Set(['is', 'are', 'was', 'were']);
  private static asking(words: readonly string[]): boolean {
    return this.copulas.has(words.at(-1)!.toLowerCase()) && words[0] === 'Ask'
      && /^(what|where|who|how|which)$/i.test(words[1] ?? '') && words.length >= 4;
  }
  // Whether words said under a row repeat its words (the owner, 30 November, night: "we should never repeat ourselves
  // onscreen … use subtitles to unpack what the action item is, not to mostly repeat its text"): they begin with the
  // row's words, or hold more than half of the words that carry its meaning and add no more than they repeat.
  static repeats(label: string, said: string): boolean {
    const l = this.words(label), s = this.words(said);
    if (!l.length || !s.length) { return false; }
    if (l.every((w, i) => s[i] === w)) { return true; }
    const meant = l.filter(w => !this.slight.has(w)), held = new Set(s), own = new Set(l);
    const again = meant.filter(w => held.has(w)).length;
    const added = new Set(s.filter(w => !own.has(w) && !this.slight.has(w))).size;
    return again * 2 > meant.length && added <= again;
  }
  private static words(t: string): string[] {
    return t.toLowerCase().replace(/[‘’'"“”]/g, '').split(/[^a-z0-9-]+/).filter(Boolean);
  }
  // Words that carry no meaning of their own in a row's words.
  private static readonly slight = new Set(['the', 'a', 'an', 'to', 'of', 'in', 'on', 'at', 'for', 'by', 'with',
    'and', 'or', 'your', 'you', 'his', 'her', 'their', 'its', 'from', 'into', 'up', 'down', 'out', 'is', 'are']);
  private static upper(t: string): string { return `${t.charAt(0).toUpperCase()}${t.slice(1)}`; }
}
