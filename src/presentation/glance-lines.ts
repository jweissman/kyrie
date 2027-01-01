import { Words } from './words';
import { Sentences } from './sentences';
import { SpeechTurns } from './speech-turns';
import type { CampaignView } from '../campaign-view';
import { ScreenEconomy } from './screen-economy';
import { type Module, type Observation, type Predicate, ModuleWriter, EntityIndex, ObservationText, Senses, Delta,
  type WorldDelta } from 'kyr-lang';
import { FictionalTime } from '../time';
import { Keepers, WayBars } from '../process';
import type { Screen, TargetRow } from './screen-types';
import { Typography } from './typography';
import { Charge } from './charge';
import { PlayerView } from './player-view';
import { CompanyRecall } from './company-recall';
import { CompanySenses } from './company-senses';
import type { Arrival, Glance } from './glance-types';
import { SceneBudget } from './scene-budget';
import { HeardAlike } from './heard-alike';
import { Knowing } from './knowing';
import { MadeOut, type TrapsTold } from './made-out';
import type { Told } from './narrator';

type Line = { id: string; text: string };
// What a place newly lit is told by (LitPlace).
export interface Lighting { here: string; module: Module; defs: Map<string, Observation>; recall: CompanyRecall;
  traps: TrapsTold; warns: (def: Observation) => boolean; contents: (at: { defs: Map<string, Observation>; told: (string | undefined)[] }) => Glance['contents'];
  // Who is here, in their sentence, where the light has shown the company someone it had not seen.
  who?: string }
// lived: who the life is of, read whether or not its words are said (Lines.life is what is said).
export interface Lines { sight?: Glance['sight']; life?: Glance['life']; contents?: Glance['contents']; changed: string[];
  pointed: Set<string>; lived?: string }

// The glance's few lines (OWN-18): the place's own distinctive line (at most two sentences, never cut inside one), a
// sign of life now, and on a return what has changed. A line is the place's own when its installation's, set at it,
// about nothing in particular, and no one's here; it is someone's when it is set near or beside them, is about them,
// names them, or holds only while they are here (Callow's sermon). Read from what the narrator tells now and what the
// module declares, never from the words.
export class GlanceLines {
  static readonly words = 50;
  // changes: what the last act changed, by which whoever warned the company off just now is known, its warning told
  // as what happened (see here).
  // apart: what an opening told just before (Telling.apart), said again in no line here; where it met someone on the
  // road, what lies about them is its telling's, and no list of what is here follows it (OR-1687).
  static of(campaign: CampaignView, screen: Screen, at: { arrival: Arrival; recall: CompanyRecall; kept: Line[];
    changed: string[]; gone?: string[]; spent?: number; delta?: WorldDelta;
    apart?: { texts: ReadonlySet<string>; met: boolean } }): Lines {
    const defs = this.defs(campaign.module), present = this.present(screen);
    // The place's own; else, where no line is its own (an opening's, an origin's), one set at it about nothing.
    // At the opening, only the company's charge (see Charge): the rest of the place is the second turn's.
    const charge = at.arrival === 'opening' && Charge.opening(campaign) ? Charge.at(campaign, screen) : undefined;
    const own = this.owned(charge ? charge.split(at.kept).told : at.kept, defs,
      { here: screen.place.id, present });
    const sight = at.arrival === 'stay' ? undefined : this.sight(screen, own, { defs, recall: at.recall,
      back: ['return', 'resume'].includes(at.arrival), opened: !!charge });
    // Staying, what was done leads: the place and its life are as they were.
    const warned = new Set((at.delta ? Delta.facts(at.delta, 'warned') : []).flatMap(a => a.length >= 2 ? [a[0]!] : []));
    const [lively, untold] = at.arrival === 'stay' ? [] : this.lively(screen, at.apart?.texts ?? new Set(),
      { defs, present, kept: at.kept, own, sight, arrival: at.arrival, recall: at.recall, warned });
    // Nor, at the opening, anyone's doings: the incident has just said who is at the company's elbow.
    const life = charge && own.length ? undefined : lively;
    // Who is alive here is read as ever (every client alike, the opening told apart or not); only its words go unsaid
    // where the opening has just said them (OR-1687); and of whoever it met, with a story to tell besides, that alone
    // is said (OR-14011: they had been told over whole for the sake of it).
    const said = life && untold;
    const passing = new Set(screen.observed.filter(o => ['weather', 'ambience'].includes(this.def(defs, o.id)?.aspect ?? ''))
      .map(o => Typography.curl(FictionalTime.prose(o.text))));
    const back = ['return', 'resume'].includes(at.arrival);
    const waits = this.waiting(screen, defs, [sight?.text, life?.text, ...at.gone ?? []]);
    const news = back ? [...new Set([...at.changed.filter(t => !waits.has(t)),
      ...this.left(campaign, screen, defs)])] : [];
    // Each sound that the life heard is told in, by itself: joined there with those like it (HeardAlike).
    const heard = new Set(life?.sounds ? this.sounds(at.kept, defs, back ? at.recall : undefined)
      .map(l => FictionalTime.prose(l.text)) : []);
    // Nor a sound told already since the day began, from whichever room: one band moving at the stair foot had been
    // told anew in each of the three rooms beside it (OR-11250).
    const old = new Set(screen.observed.filter(o => this.def(defs, o.id)?.aspect === 'sound'
      && at.recall.toldToday(o.text, screen.elapsed)).map(o => FictionalTime.prose(o.text)));
    const left = news.filter(t => !heard.has(t) && !old.has(t)
      && ![Typography.curl(t)].some(c => c === sight?.text || passing.has(c) || life?.text.includes(c)));
    const changed = HeardAlike.texts(left, screen.observed, defs).map(t => Typography.curl(t)).slice(0, 2);
    // What the lines told now name, of someone here or of the place (the taproom a dog lies at the door of).
    const pointed = new Set(screen.observed.flatMap(l => this.named(this.def(defs, l.id)?.text ?? '')));
    const contents = ['first', 'opening'].includes(at.arrival) && !screen.dark && !at.apart?.met
      ? this.contents(campaign, screen, { defs, told: [sight?.id, life?.id, life?.subject], charge }) : undefined;
    const lines = { ...sight ? { sight } : {}, ...said ? { life: said } : {}, ...contents ? { contents } : {} };
    const told = this.eased(at.spent === undefined ? lines
      : this.within(screen, lines, at.spent, this.def(defs, life?.id ?? '')));
    // Beside a danger that has just turned on the company, a trap waits for a look (the mill's yard, its captain's axe
    // out: test/mill-page-words).
    const armed = told.sight && !back && !life?.danger
      ? this.armed(screen, defs, MadeOut.traps(CompanySenses.traps(campaign), defs, at.delta).harms) : [];
    if (armed.length) { told.sight = { ...told.sight!, text: [told.sight!.text, ...armed].join(' ') }; }
    return { ...told, changed, pointed, ...life?.subject ? { lived: life.subject } : {} };
  }
  // What a place come to is told by at once, within a scene's three sentences (SceneBudget), as the page has told it
  // since Mission 21 and the terminal had not: what came of coming here first (spent), the place's lead, who or what is
  // about, and the lead's second sentence, in that order as far as they go; the rest waits for a look. A house come to
  // had told its fire, its herbs, whom the keeper points out and then what the keeper says, seventeen clauses. Told
  // whatever the room: a danger, whoever warns, a sound that marks a way, what someone the company has a stake in is
  // about (no id: life), someone there is something to ask of (a feature: who is looking for work), and what lies here
  // to be taken (contents: CL-42). The faint ones of these sounds (least) wait for a look where there is no room:
  // the barrow's mouth had told its ash, its roof, a mark and the steps of its wary (DR-707).
  private static within(screen: Screen, { sight, life, contents }: Pick<Lines, 'sight' | 'life' | 'contents'>,
    spent: number, def?: Observation): Pick<Lines, 'sight' | 'life' | 'contents'> {
    const own = life?.subject ? screen.people.find(p => p.id === life.subject) : undefined;
    const pressing = !!life && (!!life.danger || (!!life.sounds && !this.faint(life.id)) || def?.aspect === 'feature'
      || !!own && (!!own.stake && !life.id || !!own.gives || own.id === screen.warned?.id));
    let room = SceneBudget.sentences - spent - (sight ? 1 : 0);
    const alive = life && (pressing || room > 0) ? life : undefined;
    room -= (alive ? 1 : 0) + (contents ? 1 : 0);
    const seen = sight && room <= 0 ? { ...sight, text: SpeechTurns.part(sight.text, 0) } : sight;
    return { ...seen ? { sight: seen } : {}, ...alive ? { life: alive } : {}, ...contents ? { contents } : {} };
  }
  // A sound told takes the place of the least of a full page: what lies here to be taken, which its rows name, waits
  // for a look where the three together are past so many clauses (a page bears ten, ScreenCensus, what came of coming
  // with them).
  private static readonly most = 8;
  private static eased(told: Pick<Lines, 'sight' | 'life' | 'contents'>): Pick<Lines, 'sight' | 'life' | 'contents'> {
    const { contents, ...rest } = told, all = [rest.sight, rest.life, contents].flatMap(l => (l ? [l.text] : []));
    return rest.life?.sounds && contents && ScreenEconomy.clausesOf(all) > this.most ? rest : told;
  }
  // Come back to, where the place, its life and what was heard on coming have had their three sentences (SceneBudget),
  // a further word of the place's own that has come to hold since (the card saying the loft is to let, over the
  // keeper's news and his word of who is not up from below) waits for a look. Never a clue, nor a thing changed: those
  // are told.
  private static waiting(screen: Screen, defs: Map<string, Observation>, told: (string | undefined)[]): Set<string> {
    if (told.reduce((n, t) => n + (t ? SceneBudget.count(t) : 0), 0) < SceneBudget.sentences) { return new Set(); }
    return new Set(screen.observed.filter(o => {
      const def = this.def(defs, o.id), aspect = def?.aspect ?? 'fixture';
      return !!def && !def.about && !SceneBudget.bears({ ...def, aspect }) && SceneBudget.standing.has(aspect);
    }).map(o => FictionalTime.prose(o.text)));
  }
  // The lines as the glance says them.
  static said({ sight, life, contents, changed }: Lines): Pick<Glance, 'sight' | 'life' | 'contents' | 'changed'> {
    return { ...sight ? { sight } : {}, ...life ? { life } : {}, ...contents ? { contents } : {}, changed };
  }
  // What lies here to be taken, read or opened, by name, the first time the company comes: three at most, those its
  // author set a line beside first, then what is worth having, then the rest (the look tells them whole). A room's
  // things had been in its acts alone: the dead party's pack, notebook and coins at the back-stone, the beads in the
  // passage, the net in the cross-chamber, so that "The notebook lies open by the dead fire where you left it" was the
  // first word of either (cold play 4, CL-42). Not what is for sale, someone's, inside something, or a way's own
  // works (a portal stone's counterweight, said with the way), nor what is told already.
  static readonly listed = 3;
  static contents(campaign: CampaignView, screen: Screen, at: { defs: Map<string, Observation>;
    told: (string | undefined)[]; charge?: Charge }): Glance['contents'] {
    const byId = EntityIndex.of(campaign.module.entities).byId, works = WayBars.works(campaign.module);
    const lined = new Set(screen.observed.flatMap(o => {
      const d = this.def(at.defs, o.id);
      return d?.anchor === 'near' && d.place && !at.told.includes(o.id) ? [d.place] : [];
    }));
    const here = screen.things.filter(t => t.acts.length && !t.note && !at.told.includes(t.id)
      && (!at.charge || at.charge.thing(t.id))
      && !works.has(t.id) && (byId.get(t.id)?.type === 'item' || (byId.get(t.id)?.type === 'thing' && lined.has(t.id))));
    const ranked = [...here.filter(t => lined.has(t.id)), ...here.filter(t => !lined.has(t.id) && t.valuable),
      ...here.filter(t => !lined.has(t.id) && !t.valuable)].slice(0, this.listed);
    return ranked.length ? this.seen(ranked) : undefined;
  }
  static seen(things: readonly Pick<TargetRow, 'id' | 'name'>[]): NonNullable<Glance['contents']> {
    const names = things.map(t => Typography.plain(t.name));
    const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]!;
    return { text: this.curl(`You see ${list}.`), subjects: things.map(t => t.id) };
  }
  // What a trap that would hurt the company as it stands says of itself, whole, after the place's own sentence: see
  // PlaceParagraphs (OR-12442).
  private static armed(screen: Screen, defs: Map<string, Observation>, traps: ReadonlyMap<string, boolean>): string[] {
    const signs = this.signs(screen.observed, defs, traps);
    return screen.observed.filter(o => signs.has(o.id)).map(o => this.curl(FictionalTime.prose(o.text)));
  }
  // The lines here that are such a trap's own sign: neither why a row of it is shut ("It wants a rope.", a feature),
  // nor one the place's own words open with, as its author has it told.
  static signs(lines: readonly { id: string; text: string }[], defs: Map<string, Observation>,
    traps: ReadonlyMap<string, boolean>): Set<string> {
    const told = new Set(lines.filter(l => !this.def(defs, l.id)?.about).flatMap(l => this.sentences(l.text)));
    return new Set(lines.filter(l => {
      const def = this.def(defs, l.id);
      return !!def?.about && def.aspect !== 'feature' && traps.get(def.about) && !told.has(this.sentences(l.text)[0]!);
    }).map(l => l.id));
  }
  // The reading a place newly lit is told by, where the act told lit it.
  static lighting(campaign: CampaignView, screen: Screen, told: Told | undefined, who?: string): Lighting | undefined {
    if (!told?.feedback.lit) { return undefined; }
    const recall = CompanyRecall.of(campaign), shown = screen.people.some(p => !p.companion && !recall.sighted(p.id));
    const defs = CompanySenses.observations(campaign);
    return { here: screen.place.id, module: campaign.module, defs,
      traps: MadeOut.traps(CompanySenses.traps(campaign), defs, campaign.changed(told.event)), recall,
      ...who && shown ? { who } : {}, warns: Keepers.warns.bind(Keepers, campaign),
      contents: this.contents.bind(this, campaign, screen) };
  }
  // The traps the company has itself dealt with, that hurt nobody now. One stands on a way, and is seen from both ends
  // of it: "The enchanted object is made safe." had been told again with the room that the way it was on goes to, as if
  // it were in there (OR-12989).
  static dealt(campaign: CampaignView): Set<string> {
    const traps = [...CompanySenses.traps(campaign)].filter(([, harms]) => !harms), changed = Knowing.changed(campaign);
    return new Set(traps.map(([id]) => id).filter(id => changed.has(id)));
  }
  // What the company itself left changed here (a chest it opened), as it stands now: come back to, the place had been
  // told by its first sentence only, and what was done in it went unsaid (Quittance's QTC-10). By the world's record
  // of who changed what (changedBy), and the line's own subject, never the words.
  private static left(campaign: CampaignView, screen: Screen, defs: Map<string, Observation>): string[] {
    const w = campaign.world, changed = Knowing.changed(campaign), ours = new Set(['party', campaign.playerActor ?? '']);
    // Not whoever goes with the company: a shepherd's boy untied and following "rubs his wrists" had been news at
    // every place he came to (round 5).
    const along = new Set(['following', 'memberOf'].filter(n => w.relates(n))
      .flatMap(n => w.related(n).filter(r => ours.has(r.args[1]!)).map(r => r.args[0]!)));
    // Nor what was only read or looked at (a receipt, a body under a cloth: something read in it is a reading of it),
    // which had been read out again on coming back to the landing (cold play 6, CL-55).
    const read = new Set([...defs.values()].filter(d => d.aspect === 'reading' && d.about).map(d => d.about!));
    // Nor a trap dealt with, which is no news to who dealt with it: "The tripwire is made safe." had been told at each
    // end of its way and in each room beside it, four times in one first hour.
    const traps = CompanySenses.traps(campaign);
    // Said on one return, it is not news on the next (OR-5444: the king's door "stands open" at every return to the
    // antechamber, nine times in a walk).
    const recall = CompanyRecall.of(campaign);
    return screen.observed.filter(o => changed.has(this.def(defs, o.id)?.about ?? '')
      && ![along, read, traps].some(s => s.has(this.def(defs, o.id)?.about ?? ''))
      && !recall.cameTo(screen.place.id, o.text)).map(o => FictionalTime.prose(o.text));
  }
  // The place's lead line: in the dark, the dark, unless something here is heard or felt, which is told alone (the
  // undercroft's first frame had said "It is pitch dark. Without a light…" over the one sentence heard there, three
  // sentences where the dark is one: OR-2310), a sound with the life here (lively) and what is felt as the place itself
  // (a barrow's dark rooms had been come into, in the terminal, with no word of them: OR-13487); else its own lasting
  // line before its passing life, the first written.
  // Come back to, a line never seen here before (the night's, an authored "again") is told whole, and is no change; one
  // seen before is recalled by its first sentence.
  private static sight(screen: Screen, own: Line[], at: { defs: Map<string, Observation>; recall: CompanyRecall;
    back: boolean; opened?: boolean }): Glance['sight'] {
    const sensed = own.filter(l => this.sensed(at.defs, l.id));
    const dark = screen.dark && !sensed.length ? screen.observed.find(o => o.id === PlayerView.darkness.id) : undefined;
    const felt = screen.dark ? sensed.find(l => this.def(at.defs, l.id)?.aspect === 'felt') : undefined;
    if (screen.dark && !dark && !felt) { return undefined; }
    const line = dark ?? felt ?? own.find(l => (this.def(at.defs, l.id)?.aspect ?? 'fixture') === 'fixture')
      ?? own.find(l => this.def(at.defs, l.id)?.aspect === 'ambience') ?? (at.opened ? undefined
        : this.only(screen, own, at.defs));
    if (!line) { return undefined; }
    const text = Typography.curl(FictionalTime.prose(line.text));
    const recalled = at.back && !dark && at.recall.saw(line.id);
    if (recalled && this.wellKnown(text, at.recall.recalledSince(line.id))) { return undefined; }
    return { id: line.id, text: recalled ? this.recalled(text, at.recall.seenOnArrival(line.id)) : this.trim(text) };
  }
  // Of a place with no such line of its own, what it is told by: a part of it worth a closer look, or whatever stands
  // in it, as it is told beside that. A walkers' camp whose look is a feature, and a big top told by its ring, had
  // drawn a name and their ways (OR-12524). An opening has told its own ("You came here across the country, and have a
  // map of it." had been set over the drove road's incident).
  private static only(screen: Screen, own: Line[], defs: Map<string, Observation>): Line | undefined {
    const things = new Set(screen.things.map(t => t.id));
    return own.find(l => this.def(defs, l.id)?.aspect === 'feature') ?? screen.observed.find(o => {
      const def = this.def(defs, o.id);
      return def?.anchor === 'near' && SceneBudget.standing.has(def.aspect ?? 'fixture')
        && things.has(o.id.split('@')[1] ?? def.place);
    });
  }
  // Which of a place's sentences a return recalls (OR-5444: the wanderer on s0 heard "A quay of grey stone, green with
  // weed…" fifteen times in 120 turns): the first, the first time it is come back to, and after that the next that
  // stands alone, in turn, as a detail noticed again (one that leans on the sentence before it, "Its pillars…", does
  // not; nor "Offerings of salt lie before it", which had stood with no altar told of: OR-12609), by how many times the
  // company has seen the line as it came; so that every client recalls the same.
  static recalled(text: string, times: number): string {
    const alone = this.alone(text);
    return SpeechTurns.part(text, alone[Math.max(0, times - 1) % Math.max(1, alone.length)] ?? 0);
  }
  // The places in it of those sentences.
  private static alone(text: string): number[] {
    return this.sentences(text)
      .flatMap((x, i) => i === 0 || !this.leaning.test(x) && !this.beside.test(x) ? [i] : []);
  }
  // Whether each of them has been recalled already: then the place is known well, and is told from then on by its name
  // and what is new in it. The stair foot of the barrow's halls had been told by one sentence at each of five comings
  // (the repetition census, 29 December; OR-11250); and till 30 December only for that day, so that a third expedition
  // read the second's rooms over again word for word (OR-13698).
  static wellKnown(text: string, times: number): boolean { return times >= this.alone(text).length; }
  private static readonly leaning = new RegExp('^(It|Its|It’s|They|Them|Their|He|She|His|Her|This|That|These|Those|Here'
    + '|Beyond|Below|Above|Behind|Inside|Under|Over|Past|Then|And|But|Or|Each|One|Both)\\b');
  // One that says "it" or "them" in its first clause, of a thing it does not name ("The town climbs behind it";
  // "Walkways run between them a hand above the surface", come back to with no pillars told of: OR-12528); of a
  // sentence that has, or is with, a thing of its own ("a well with a bucket beside it"), it may be said.
  private static readonly beside = /^(?!.*\b(?:with|has|have|had)\b)[^,;:]*\b(?:it|its|they|them|their)\b/i;
  // In the dark, what its author wrote to be heard or felt in the dark here is told alone, not under "It is pitch
  // dark" (see sight): the place's telling as the narrator keeps it (Narrator.leaf), for every client that draws it
  // whole. A sound heard whatever the light (a deep's dwellers, heard from the next room) leaves the dark said.
  static heard<L extends { id: string }>(lines: L[], defs: Map<string, Observation>, dark: boolean): L[] {
    if (!dark || !lines.some(l => this.sensed(defs, l.id))) { return lines; }
    return lines.filter(l => l.id !== PlayerView.darkness.id);
  }
  private static sensed(defs: Map<string, Observation>, id: string): boolean {
    const def = this.def(defs, id);
    return !!def && Senses.of(def) !== 'sight' && this.benighted(def.when);
  }
  // Whether a condition holds only in the dark: benighted(…), required and not denied.
  private static benighted(p: Predicate): boolean {
    return p.kind === 'call' ? p.name === 'benighted' : p.kind === 'and' && (this.benighted(p.left) || this.benighted(p.right));
  }
  // At most two sentences and fifty words: two that run longer are one; one sentence is never cut.
  static trim(text: string): string {
    const two = SpeechTurns.part(text, 0, 2);
    return two.split(/\s+/).length <= this.words ? two : SpeechTurns.part(text, 0);
  }
  private static sentences(text: string): string[] { return Sentences.split(text); }
  // What is alive here, and with it someone who has an undertaking to give, known by their bearing before they are
  // spoken to (Givers, OR-11795): said the first time, and come back to, of one not seen before. Never beside what
  // presses: a danger, a warning, a sound that marks a way; nor of one the place's own line has just told of ("Finnan,
  // who keeps the house, points out Thea. ‘That one is looking for work.’ Finnan has a story to tell."): their row is
  // led with first all the same. As it is, and as much of it as has not been told.
  private static lively(screen: Screen, told: ReadonlySet<string>, at: Parameters<typeof GlanceLines.life>[1]):
    [life: Glance['life'], untold: Glance['life']] {
    const life = this.life(screen, at), untold = life && told.has(life.text) ? undefined : life;
    const giver = this.giver(screen, life, at);
    if (!giver) { return [life, untold]; }
    const has = `${Words.upper(giver.name.split(', ')[0]!)} ${giver.many ? 'have' : 'has'} a story to tell.`;
    const one = { ...life, text: this.curl(life ? `${life.text} ${has}` : has), subject: giver.id };
    return [one, life && !untold ? { ...one, text: this.curl(has) } : one];
  }
  private static giver(screen: Screen, life: Glance['life'], at: Parameters<typeof GlanceLines.life>[1]) {
    const giver = screen.people.find(p => p.gives);
    if (!giver || life?.danger || life?.sounds || screen.warned) { return undefined; }
    if (['return', 'resume'].includes(at.arrival) && at.recall.sawAt(giver.id)) { return undefined; }
    return life?.id && this.whom(this.def(at.defs, life.id), life.id).includes(giver.id) ? undefined : giver;
  }
  // What is alive here now, the first that holds: a danger; whoever warns the company off; someone it has a stake in;
  // someone doing something; a line that is someone's; someone with something to be asked; and the first time only,
  // the place's passing life, or an animal's. Come back to, only what is new since.
  private static life(screen: Screen, at: { defs: Map<string, Observation>; present: Set<string>; kept: Line[];
    own: Line[]; sight?: Glance['sight']; arrival: Arrival; recall: CompanyRecall; warned: ReadonlySet<string> }):
    Glance['life'] {
    const people = screen.people.filter(p => !p.companion && !p.state), first = !['return', 'resume'].includes(at.arrival);
    const threat = people.find(p => p.reckoning);
    if (threat) {
      // Its looks the first time it is met; after that it is known, and is only said to be here.
      const met = new Set(people.filter(p => at.arrival !== 'opening' && at.recall.sawAt(p.id)).map(p => p.id));
      const known = met.has(threat.id), says = threat.says?.find(l => !known || !at.recall.read(l));
      const here = this.here(threat, { warned: at.warned.has(threat.id), met: known, known });
      // And whatever else here could be fought is said to be here: the frogs of pufopude's sluice were the first row's
      // to attack, and only the eels come in after the company were told of (OR-12448).
      const besides = people.filter(p => p.reckoning && p !== threat).map(p => ({ subject: p.id,
        text: this.curl(this.here(p, { met: true, known: met.has(p.id) }).text) }));
      return { text: [this.curl(says ?? here.text), ...besides.map(b => b.text)].join(' '), subject: threat.id,
        danger: true, ...here.bare && !says ? { bare: true as const, ...besides.length ? { besides } : {} } : {} };
    }
    const warner = screen.warned && people.find(p => p.id === screen.warned!.id);
    if (warner) {
      const here = this.here(warner);
      return { text: this.curl(warner.says?.[0] ?? here.text), subject: warner.id,
        ...here.bare && !warner.says?.length ? { bare: true as const } : {} };
    }
    const fresh = this.fresh.bind(this, first, at.recall);
    // Something heard from the next room, which the way there is marked by: the barrow's whetstone had been held for a
    // look, the north recess marked heard and nothing heard in the prose (cold play 4, CL-48).
    // Every one heard, not the first alone: from s7's long gallery the ossuary's band moving about had been told, and
    // the embalmers' mummy beside it ("a sound you do not like at all") never was, and was drawn out unseen (OR-1951).
    // Those alike told in one (HeardAlike). None told already that day from another room, as on a return (OR-11250):
    // what moves in Redkeep's bailey had been told in the same words from each of four places beside it (OR-13669).
    const sounds = this.sounds(at.kept, at.defs, first ? undefined : at.recall)
      .filter(l => !at.recall.toldToday(l.text, screen.elapsed));
    const heard = sounds.length ? { id: sounds[0]!.id, sounds: true as const,
      text: HeardAlike.joined(sounds, at.defs).map(l => this.curl(l.text)).join(' ') } : undefined;
    const spoken = this.spoken(people, at, fresh);
    if (heard) { return spoken ? this.saidAndHeard(spoken, heard) : heard; }
    if (spoken && !spoken.id) { return spoken; }
    const busy = first ? people.find(p => p.kind === 'person' && p.activity) : undefined;
    if (busy) { return { text: this.curl(`${busy.name.split(', ')[0]} is ${busy.activity}.`), subject: busy.id }; }
    if (spoken) { return spoken; }
    const asked = people.find(p => p.asked && p.says?.some(fresh));
    if (asked) { return { text: this.curl(asked.says!.find(fresh)!), subject: asked.id }; }
    if (!first) { return undefined; }
    const passing = at.own.find(l => this.def(at.defs, l.id)?.aspect === 'ambience' && l.id !== at.sight?.id);
    if (passing) { return { id: passing.id, text: this.curl(FictionalTime.prose(passing.text)) }; }
    const animal = people.find(p => p.kind === 'animal' && p.says?.length);
    return animal ? { text: this.curl(animal.says![0]!), subject: animal.id } : undefined;
  }
  // What somebody here says to the company or does before it: whoever it has a stake in, and then a line that is
  // someone's.
  private static spoken(people: TargetRow[], at: { defs: Map<string, Observation>; present: Set<string>; kept: Line[];
    own: Line[] }, fresh: (text: string) => boolean): Glance['life'] {
    const stake = people.find(p => p.stake && p.says?.some(fresh));
    if (stake) { return { text: this.curl(stake.says!.find(fresh)!), subject: stake.id }; }
    const theirs = at.kept.map(l => ({ l, who: this.whose(this.def(at.defs, l.id), l.id, at.present) }))
      .find(x => x.who && !at.own.includes(x.l) && fresh(x.l.text));
    return theirs && { id: theirs.l.id, text: this.curl(theirs.l.text), subject: theirs.who! };
  }
  // A sound never puts out what somebody here says: theirs is told, and the sound after it where theirs is one
  // sentence; else it waits for a look, its way's row marked by it all the same. Feet in the old drain had been told
  // in the place of the child at the corn-store, who was about to go down the hole (OR-14271).
  private static saidAndHeard(spoken: NonNullable<Glance['life']>, heard: NonNullable<Glance['life']>): Glance['life'] {
    return SceneBudget.count(spoken.text) > 1 ? spoken
      : { ...spoken, sounds: true, text: `${spoken.text} ${heard.text}` };
  }
  // What is heard here, and come back to (recall), of it what was not heard before.
  private static sounds(kept: Line[], defs: Map<string, Observation>, recall?: CompanyRecall): Line[] {
    return kept.filter(l => this.def(defs, l.id)?.aspect === 'sound' && !recall?.read(l.text))
      .toSorted((a, b) => Number(this.faint(a.id)) - Number(this.faint(b.id)));
  }
  // The faint are told last: the steps of a band that begins nothing, and that somebody is there, of which their way's
  // own row says more (the lines of BandSounds' sounds).
  private static readonly least: ReadonlySet<string> = new Set(['heard_soft', 'heard_someone']);
  private static faint(id = ''): boolean { return this.least.has(id.split('@')[0]!); }
  // New since the company was last here: anything, the first time.
  private static fresh(first: boolean, recall: CompanyRecall, text: string): boolean {
    return first || !recall.read(text);
  }
  // Who is here with nothing else said of them: a creature by what it is, its kind as it varies (a barrow ghoul, not
  // a ghoul), where its name does not say it. "The keeper of the vault is here." had been all the vault said of what
  // killed the company (cold play 3, CL-13).
  // And what its kind looks like, once: "The snakes are here." had been all an ossuary said of what came at the
  // company, and a fight opened on their hit points (cold play 4, CL-42). One whose warning has just been told (the
  // king sitting up on his bier) is said by its looks alone, not labelled before it ("The king under the mound is
  // here: a mummy.": CL-44).
  // met: seen before, its looks known: "Each is a decaying body with vacant eyes and stiff movements." had followed
  // the mound's dead into every room they were met in.
  // known: and so what kind of thing it is: "The corpse-lights are here: wisps. The dead man is here: a zombie." had
  // been told at each of five comings to one stair foot (the repetition census, 29 December; OR-11250).
  private static here(row: TargetRow, { warned = false, met = false, known = false }:
    { warned?: boolean; met?: boolean; known?: boolean } = {}): { text: string; bare?: true } {
    const name = row.name.split(', ')[0]!, kind = row.kind === 'person' ? undefined : row.entry?.name.toLowerCase();
    // By the kind's last word, one or many of it ("the wolves" says wolf, and is not told "wolfs").
    const last = kind?.split(' ').at(-1), lower = name.toLowerCase();
    const named = known || !kind || lower.includes(last!.replace(/s$/, '')) || lower.includes(Words.plural(last!));
    const what = named ? '' : `: ${row.many ? Words.plural(kind) : `${/^[aeiou]/.test(kind) ? 'an' : 'a'} ${kind}`}`;
    const called = `${name.charAt(0).toUpperCase()}${name.slice(1)} ${row.many ? 'are' : 'is'} here`;
    // Its looks by their first clause (the owner, 29 November: "a screen shouldn't give you that much at once"; "each
    // a long-legged rough-coated hound, grey-brindled, deep in the chest, with a long jaw" had been four clauses of
    // one arrival); the rest is its card's.
    const first = !met && row.entry?.looks && Sentences.split(row.entry.looks)[0];
    const looks = first && `${this.clause(first, last).replace(/[.!?]$/, '')}.`;
    if (!looks) { return { text: `${called}${what}.`, ...what ? {} : { bare: true } }; }
    const like = `${looks.charAt(0).toLowerCase()}${looks.slice(1)}`;
    if (row.many) { return { text: named ? `${called}, each ${this.unnamed(like, last)}` : `${called}${what}. Each is ${like}` }; }
    return { text: warned ? looks : `${called}${what}. ${looks}` };
  }
  // Those just named by their kind are not called it again: "The centipedes are here, each a long, many-legged
  // centipede" says long and many-legged (OR-12611), and "each a beetle as big as a hand", as big as a hand.
  private static unnamed(like: string, kind?: string): string {
    const [, words] = new RegExp(`^an? ((?:[\\w-]+, )+[\\w-]+) ${kind}\\.$`, 'i').exec(like) ?? [];
    const [, after] = new RegExp(`^an? ${kind} ((?:as|with|like|in|of|the size) .+)$`, 'i').exec(like) ?? [];
    return words ? `${words.replace(/, ([\w-]+)$/, ' and $1')}.` : after ?? like;
  }
  // A sentence's first clause, whole: a comma between the words before its noun does not end it. "The forgotten
  // centipedes are here, each a long." had cut "A long, many-legged centipede" at its first comma, and "Each is a
  // pale." the spirits' "A pale, half-seen figure of mist": a part of one word (but its article) goes on to the next,
  // unless that word is the kind itself ("A goshawk, grey above": kind, its last word).
  static clause(sentence: string, kind?: string): string {
    // Nor is one within brackets a clause's end: "worked stuff (clay." had stood of the wood golem (OR-10882).
    const parts = sentence.split(/(?<=[,;:])(?![^(]*\))/);
    let said = parts[0]!;
    for (let i = 1; i < parts.length && said.endsWith(',') && this.lone(parts[i - 1]!, kind); i++) { said += parts[i]; }
    return said.replace(/[,;:]$/, '');
  }
  private static lone(part: string, kind?: string): boolean {
    const words = part.replace(/[,;:]$/, '').trim().replace(/^(?:an?|the|this|its) /i, '').split(/\s+/);
    return words.length === 1 && !(kind && words[0]!.toLowerCase().includes(kind.replace(/s$/, '')));
  }
  private static curl(text: string): string { return Typography.curl(FictionalTime.prose(text)); }
  private static owned(kept: Line[], defs: Map<string, Observation>,
    at: { here: string; present: Set<string> }): Line[] {
    const set = kept.filter(l => this.own(l, defs, at, false));
    return set.length ? set : kept.filter(l => this.own(l, defs, at, true));
  }
  // The place's own: its installation's (the place's id's own prefix), or any set at the place itself; set at it,
  // about nothing, no one's.
  private static own(l: Line, defs: Map<string, Observation>, at: { here: string; present: Set<string> },
    any: boolean): boolean {
    const def = this.def(defs, l.id);
    const theirs = any ? def?.place === at.here : l.id.split('__')[0] === at.here.split('__')[0];
    return !!def && theirs && (!def.anchor || def.anchor === 'at') && !def.about && !this.whose(def, l.id, at.present);
  }
  // Whose a line is, of those here: set near or beside them, about them, naming them, or holding while they are here.
  // Every id whose could give for a line, whatever is present: the set it chooses among (AttentionReads asks which of
  // these alone are in view).
  static whom(def: Observation | undefined, id: string): string[] {
    if (!def) { return []; }
    const out = [id.split('@')[1] ?? '', def.place ?? '', def.about ?? '', ...this.named(def.text)];
    ModuleWriter.conditionCalls(def.when, call => { if (call.name === 'at') { out.push(call.args[0]!); } return call; });
    return out.filter(x => x);
  }
  static whose(def: Observation | undefined, id: string, present: Set<string>): string | undefined {
    if (!def) { return undefined; }
    const subject = id.split('@')[1];
    if (def.anchor === 'near' || def.anchor === 'beside') { return [subject, def.place].find(x => x && present.has(x)); }
    if (def.about && present.has(def.about)) { return def.about; }
    const named = this.named(def.text).find(x => present.has(x));
    if (named) { return named; }
    let there: string | undefined;
    ModuleWriter.conditionCalls(def.when, call => {
      if (call.name === 'at' && present.has(call.args[0]!)) { there ??= call.args[0]; }
      return call;
    });
    return there;
  }
  // The ids a line names ({taproom}, {hoard(beasts)}).
  static named(text: string): string[] {
    const ids: string[] = [];
    ObservationText.map(text, call => { ids.push(...call.args); return ''; }, ref => { ids.push(ref); return ''; });
    return ids;
  }
  private static present(screen: Screen): Set<string> {
    return new Set([...screen.people.filter(p => !p.companion), ...screen.things].map(t => t.id));
  }
  static def(defs: Map<string, Observation>, id: string): Observation | undefined {
    return defs.get(id.split('@')[0]!);
  }
  private static readonly cached = new WeakMap<Module, Map<string, Observation>>();
  static defs(module: Module): Map<string, Observation> {
    let defs = this.cached.get(module);
    if (!defs) { defs = new Map((module.observations ?? []).map(o => [o.id, o])); this.cached.set(module, defs); }
    return defs;
  }
}
