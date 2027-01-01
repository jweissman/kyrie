import { Marks } from './marks';
import type { Screen } from './screen-types';
import type { Continuance } from './aim-answer';
import { AimBesides } from './aim-besides';
import { AimSaid } from './aim-said';
import { Engaged } from './engaged';
import type { Glance, Promoted } from './glance-types';
import { Guarded } from './guarded';
import { PerkAsked } from './perk-asked';
import { Promotion, type Candidate } from './promotion';

// A row that may be a way: its command, its exit, its choice, and the aim it is drawn for.
type Way = { choice: string; command?: string; exit?: string; aim?: string };
// What an aim is about: the place its own, and every aim held about it.
interface About { places: ReadonlySet<string>; aims: ReadonlySet<string> }
// Where the company is shut in: here (the place, who and what is in it), and where its barred ways go.
interface Confined { here: ReadonlySet<string>; beyond: ReadonlySet<string> }
// Where the company stands, and the places it has a map of.
export interface Herein { map?: readonly { id: string; name: string }[]; place: { id: string } }
// The journey held by the host (see EngineHost.bound), and whether the game was just taken up again.
export interface Host { bound?: { id: string; name: string; minutes: number }; resumed?: boolean; elapsed?: number }

// What the glance leads with, the aim to take up, and, where that aim comes after the place's own leads, the reasons of
// the acts it still comes before: one of elsewhere than the adventure the company is in (HeldActs.bare), or one beside
// an aim followed that waits (HeldActs.idle; HeldLead.fold). And whether whoever is spoken to is heard out before it;
// or whether it stands next to the way on that the aim followed is led by (HeldLead.besides).
export interface Held { acts: Promoted[]; pull?: Promoted; before?: ReadonlySet<string>; heard?: true;
  next?: true; continuance?: Continuance }

// The acts the host leads the glance with: the journey set out on, and the aim to follow.
export class HeldActs {
  static of(host: Host): { bound?: Promoted } {
    const bound = host.bound && { choice: `travel:${host.bound.id}`, command: `travel:${host.bound.id}`,
      label: `Go on to ${host.bound.name}`, why: 'bound' as const, facets: ['here' as const, 'aimed' as const],
      tier: 1 as const, aspects: ['undertaking' as const], note: 'where you set out for',
      marks: Marks.late(host.elapsed ?? 0, host.bound.minutes) };
    return { bound };
  }
  // The aim to follow is one more act beside the world's, never in place of one (the terminal leads with them).
  // Never beside a way it leads by (OR-6901): the way led for that aim, or into the place it is about, is the aim's
  // gold once it is taken up, and two rows of the four had led to the fallen stones on the lost sister's first page
  // ("Your sister went into the fallen stones", "To the fallen stones under the beeches"). The way is still the
  // place's, among its ways.
  static with({ acts, pull, before, heard, next, continuance }: Held, screen?: Pick<Screen, 'aims'>): Promoted[] {
    if (!pull) { return acts; }
    const beside = this.beside({ acts, continuance }, pull, screen), kept = acts.filter(a => !beside.has(a.choice));
    if (next) {
      const on = kept.findIndex(a => a.continues) + 1;
      return [...kept.slice(0, on), pull, ...kept.slice(on)];
    }
    // After what is urgent (tier 0: a danger, an answer), never before it.
    // After what the place itself leads with, before its ways back and out and last of the four at most, an aim of
    // elsewhere in an adventure or at its way in, or one beside an aim that waits (OR-8125): at the way into the vale
    // of the Wray the barrow's rescue had come first, and a life the town had just sent there went back down the
    // barrow; and a commoner who had chosen the tower had been drawn off it, first of all, at every place it waited.
    // And before the ways it leads by itself, where they are all there is (beside), and any other at a risk (OR-13097).
    const only = !!before && this.leading(kept, pull, screen);
    // Nor before what the page says will not wait, in gold, or what else answers it: a man bitten had asked for his
    // hand to be seen to, and "To the moor", an errand's, was led over the seeing to it.
    const need = continuance?.need && kept.find(a => a.continues)?.why;
    const at = kept.findIndex(a => only || !before ? a.tier > 0 && a.why !== need
      : before.has(a.why) || AimBesides.risks(a));
    const i = at < 0 ? kept.length : at;
    // Nor, one that leads out of here, before what is next to ask whoever is spoken to (HeldLead.fold).
    const said = heard ? Math.max(i, kept.findLastIndex(a => a.why === 'talking') + 1) : i;
    const n = before || heard ? Math.min(said, Promotion.all - 1) : i;
    return this.risked([...kept.slice(0, n), pull, ...kept.slice(n)], continuance);
  }
  // The row for other work stood beside the gold with a plain act after it, a marked one that had no room comes in the
  // plain one's place, no way among them (DR-054, as MarkedFirst has it): the cousin talked with already had stood on,
  // and the surveyor's son, who had something to teach, was gone from the page.
  static marked(acts: Promoted[], { pull, next }: Partial<Held>, cands: readonly Candidate[]): Promoted[] {
    const four = acts.slice(0, Promotion.all), led = new Set(acts.map(a => a.choice));
    const plain = !pull || !next || four.length < Promotion.all ? undefined : four.findLast(a => !a.aspects.length
      && !a.weighs && !a.continues && !this.owed.has(a.why));
    const come = plain && cands.filter(c => c.whys.length && !c.exit && !c.barred && !c.passed && !c.held
      && !led.has(c.choice)).map(c => Promotion.ledFor(c, c.whys[0]!, c.whys)).find(a => a.aspects.length);
    return come ? acts.map(a => a === plain ? come : a) : acts;
  }
  // What somebody waits for, and a bed at night: led for that, though no mark is drawn on it.
  private static readonly owed: ReadonlySet<string> = new Set(['answer', 'favour', 'night']);
  // The row of the way that the page says is the aim's, at a risk (AimLed.inward), where it says so; none while the
  // four ask a perk, which the way out would else have put off the page to keep it (OR-12531). So any row it says the
  // aim is led by: at the back-stone the counterweight, "at a risk", was put off the page by the way out (OR-13095).
  static risk({ acts = [], continuance, offer }: Partial<Pick<Glance, 'acts' | 'continuance' | 'offer'>>):
    Promoted | undefined {
    return PerkAsked.asking(offer?.primary) ? undefined
      : continuance?.kind === 'led' ? acts.find(a => this.named(a, continuance)) : this.atRisk(acts, continuance);
  }
  private static atRisk(acts: readonly Promoted[], continuance?: Continuance): Promoted | undefined {
    return continuance?.kind === 'frontier' ? acts.find(a => this.named(a, continuance)) : undefined;
  }
  // The way the page says is at a risk is the last of the four, after what is there with none (AimAside.led): in the
  // cross-chamber, first of them, it had been taken before the hematite on the floor, and a warrior went on by it to
  // his end.
  private static risked(acts: Promoted[], continuance?: Continuance): Promoted[] {
    const row = this.atRisk(acts, continuance);
    if (!row) { return acts; }
    const rest = acts.filter(a => a !== row);
    return [...rest.slice(0, Promotion.all - 1), row, ...rest.slice(Promotion.all - 1)];
  }
  static readonly bare: ReadonlySet<string> = new Set(['out', 'way', 'present', 'keeper']);
  // And a way led for no more than not having been taken, or as the way on to what has not been, which an aim with a
  // step to take comes before: led first, the way on from the fallen stones had sent a company back to the edge of the
  // woods, whose gold led to the stones, over and over (tazegoze).
  static readonly idle: ReadonlySet<string> = new Set([...HeldActs.bare, 'unvisited', 'onward']);
  // In an adventure, or at its way in, a way toward an aim of elsewhere is after the place's own leads, as the aim is
  // (with): at seven ways in one after another the way to the store, where the town's next word was to be asked for,
  // had led over the way on, and a commoner the town had sent to each turned back at its door (OR-8125).
  // its: whether a place is the adventure's own.
  static within(acts: Promoted[], its: (place: string) => boolean): Promoted[] {
    const away = this.led(acts).filter(a => !its(HeldActs.to(a)!));
    if (!away.length) { return acts; }
    const own = acts.filter(a => !away.includes(a)), at = own.findIndex(a => this.bare.has(a.why));
    return at < 0 ? [...own, ...away] : [...own.slice(0, at), ...away, ...own.slice(at)];
  }
  // The ways led for an aim held.
  static led(acts: Promoted[]): Promoted[] { return acts.filter(a => a.why === 'held' && !!HeldActs.to(a)); }
  // Of the acts led, the ways the aim to take up leads by (by choice): left out of the four, and never filled back in
  // (Offers.scene), the way led for the aim known only here (Promoted.aim; a candidate has none).
  static beside({ acts, continuance }: Pick<Held, 'acts' | 'continuance'>, pull?: Promoted, screen?: Pick<Screen, 'aims'>):
    ReadonlySet<string> {
    if (!pull) { return new Set(); }
    // Only beside the row that takes the aim up as a decision: folded into an act (HeldLead.fold), the aim is that act
    // (asking Owain), and a way the aim also leads by (the customs-house) is another act, not the same one twice.
    if (!pull.choice.startsWith('follow:')) { return new Set(); }
    // Nor every lead there is, where the aim is offered beside one followed that waits: whoever keeps to theirs had
    // been left with nothing but the offer (at the fallen stones, the way back to the landing, for the ring tower).
    if (screen?.aims?.some(a => a.followed) && this.leading(acts, pull, screen)) { return new Set(); }
    const about = HeldActs.own(screen, pull.aim);
    return new Set(acts.filter(a => HeldActs.leadsBy(a, pull, about) && !a.continues && !this.named(a, continuance))
      .map(a => a.choice));
  }
  // Whether it is the row the page names for the aim followed: its step, or its way said to be at a risk
  // (AimLed.inward). "To the back-stone: your aim's way, at a risk" had no row beside another errand that goes by it;
  // nor had the setting out for the barrow, the gold itself, where the keeper had just asked for the delver lost there
  // (OR-12370).
  static named(a: Promoted, continuance?: Continuance): boolean {
    return !!continuance && ('witness' in continuance ? a.choice === continuance.witness
      : Guarded.risky(a.label, true) === (continuance.was ?? continuance.said));
  }
  // Whether every act led is a way the aim to take up leads by.
  private static leading(acts: readonly Promoted[], pull: Promoted, screen?: Pick<Screen, 'aims'>): boolean {
    const about = HeldActs.own(screen, pull.aim);
    return pull.choice.startsWith('follow:') && acts.every(a => HeldActs.leadsBy(a, pull, about));
  }
  // The place the aim is about itself, its most particular (Undertakings.places: what its words or condition name
  // first): never what it lies in or passes by, the town round it or a site's outside, which other ways go into. And
  // every aim held about that same place, itself among them: the way into the woods, led for what was told of the
  // stair under the stones, stood beside the wager to go down it (OR-13284).
  static own(screen: Pick<Screen, 'aims'> | undefined, aim?: string): About {
    const first = screen?.aims?.find(a => a.id === aim)?.places?.[0];
    return { places: new Set(first ? [first] : []), aims: new Set([...aim ? [aim] : [],
      ...first ? (screen!.aims ?? []).filter(a => a.places?.[0] === first).map(a => a.id) : []]) };
  }
  // Those acts themselves, for the offer's rest (Offers.scene).
  static aside(at: Pick<Held, 'acts' | 'continuance'>, pull?: Promoted, screen?: Pick<Screen, 'aims'>): Promoted[] {
    const beside = this.beside(at, pull, screen);
    return at.acts.filter(a => beside.has(a.choice));
  }
  // A way (a journey or a way out of here) led for the aim, or into the place it is about.
  static leadsBy(a: Way, pull: Pick<Promoted, 'choice'>, about: About): boolean {
    const to = HeldActs.to(a);
    if (!to || a.choice === pull.choice) { return false; }
    return (!!a.aim && about.aims.has(a.aim)) || about.places.has(to);
  }
  // Where a row goes, where it is a way: a journey's end (travel:<place>), or a way out's (exit:<place>).
  static to(a: Way): string | undefined {
    if (a.command?.startsWith('travel:')) { return a.command.slice('travel:'.length); }
    return [a.exit, a.choice].find(x => x?.startsWith('exit:'))?.slice('exit:'.length);
  }
  // The places the aim to take up (the follow row among these) is about, and its row: what no way beside it may go to.
  static taken(rows: readonly { choice: string }[], screen?: Pick<Screen, 'aims'>)
    : { pull: Pick<Promoted, 'aim' | 'choice'>; about: About } | undefined {
    const row = rows.find(r => r.choice.startsWith('follow:'));
    if (!row) { return undefined; }
    const aim = row.choice.slice('follow:'.length);
    return { pull: { choice: row.choice, aim }, about: HeldActs.own(screen, aim) };
  }
  // Which aim is offered to be followed: a small story's the company has come to, or has just been told of in the town
  // it is in (near: Troubles), its own errand, else the first held (as the Notes list them).
  // Shut in (every way from here barred), the aim about here first (its places here, or among who and what is here, or
  // where the barred ways go): under the shrine, its trapdoor pinned, the undercroft's own aim had been offered after
  // the brothers' errand, which has no step there (OR-2321).
  static pull<A extends { own?: true; near?: 'here' | 'told'; places?: string[] }>(aims: A[], confined?: Confined): A | undefined {
    const out = confined && (this.about(aims, confined.here) ?? this.about(aims, confined.beyond));
    return out ?? aims.find(a => a.near === 'here') ?? aims.find(a => a.near) ?? aims.find(a => a.own) ?? aims[0];
  }
  private static about<A extends { places?: string[] }>(aims: A[], at: ReadonlySet<string>): A | undefined {
    return aims.find(a => a.places?.some(p => at.has(p)));
  }
  // Where every way from here is barred: here, with who and what is here; and the places the ways lead to. A place
  // with no way out to be seen is shut in too: at the foot of the ravine, its ladder not yet found, the drove's errand
  // had been offered before the ravine's own aim (OR-2310).
  static confined(screen: Pick<Screen, 'exits' | 'place' | 'people' | 'things'>): Confined | undefined {
    const ways = screen.exits ?? [];
    if (!ways.every(e => e.blocked)) { return undefined; }
    return { here: new Set([screen.place.id, ...(screen.people ?? []).map(p => p.id),
      ...(screen.things ?? []).map(t => t.id)]), beyond: new Set(ways.map(e => e.destination.id)) };
  }
  // An aim held and none followed, offered to be followed, as any act is (the owner, 15 November: one action grammar,
  // no stray buttons): the glance's own act, so that every client is offered it and does it the same way (the
  // session's `follow:<aim>`).
  // None while the company is engaged, by a threat or an occasion: it resolves what is in front of it first (OR-163:
  // Engaged; OR-177: stopped for the old woman's riddle, the drove's aim to take up had led the page's menu, above
  // her answers, where the engine's frame and the runner held only the riddle and the ways off).
  // Nor in the pitch dark: a life begun in the dark is first the senses and a light (the owner, 28 November: "you begin
  // in the dark"); the undercroft's first frame had offered the brothers' errand beside the light and the wall felt
  // for, four acts where the dark keeps three (OR-2321). Its aims are still held, and in the Notes.
  static follow(screen: Pick<Screen, 'aims' | 'warned' | 'engaged' | 'dark' | 'exits' | 'place' | 'people' | 'things' | 'map'>): Promoted | undefined {
    const aims = screen.aims ?? [], pull = this.pull(aims, this.confined(screen));
    if (!pull || aims.some(a => a.followed) || Engaged.holds(screen) || screen.dark) { return undefined; }
    const choice = `follow:${pull.id}`;
    // Said as the decision it is, by the aim's own words where they say what to do: "Resolve to ask Owain how many head
    // came down" (OR-8003: said as "Ask Owain how many head came down", the row had read as asking him, who was not
    // there, and its note "take it up as your aim" was dropped at 390 wide where the words left it no room: RowAside).
    // No prefix (OR-72: "Follow: Look along the road between Mistshaw" read as following a road). An aim that says only
    // how things stand is said by whom or what it is about, its words beside it (OR-6900: "Your sister went into the
    // fallen stones" had been a row; OR-12065: "Take up this aim", five pages' lit first row, had not said which).
    const act = HeldActs.said(screen, pull), about = HeldActs.subject(screen, pull);
    const label = act ?? (about && `see about ${about}`);
    return { choice, command: choice, label: label ? HeldActs.resolving(label) : HeldActs.taking, why: 'held', aim: pull.id,
      facets: ['here'], tier: 1, aspects: [], note: act ? HeldActs.resolves : AimSaid.short(pull.text), marks: [] };
  }
  static readonly taking = 'Take up this aim';
  static readonly resolves = 'take it up as your aim';
  // Of the rows led that take up an aim, each says beside it which it puts off: the one followed, or, with none
  // followed, the one set aside that still waits (SetAsideWaits). "Resolve to pick the wild thyme", first and lit, had
  // taken the place of the search for a sister, and "Resolve to ask Alarion what work is chalked on the board", in gold
  // under her own aim, did it again (OR-12477; impatient-presser-v3-12, P147 and P153). Pressed, it says that one is
  // kept (made).
  static puttingOff(acts: Promoted[], { aims = [], map }: Pick<Screen, 'aims' | 'map'>, aside?: string): Promoted[] {
    const off = aims.find(a => a.followed) ?? aims.find(a => a.id === aside);
    if (!off) { return acts; }
    const said = `putting off ${this.aimNamed({ map }, off)}`;
    return acts.map(a => a.aim !== off.id && (a.takes || a.choice.startsWith('follow:'))
      ? { ...a, note: a.note && a.note !== HeldActs.resolves ? `${a.note}, ${said}` : said, off: true } : a);
  }
  // The row that takes up an aim said by what it bids: a decision, never the deed; or, where it goes there too
  // (HeldWay), the setting out.
  static resolving(act: string): string { return `Resolve to ${act.charAt(0).toLowerCase()}${act.slice(1)}`; }
  static settingOut(act: string): string {
    const going = /^Go (?:out )?(.+)/.exec(act)?.[1];
    return `Set out ${going ?? `to ${act.charAt(0).toLowerCase()}${act.slice(1)}`}`;
  }
  // The same of an aim whose words bid nothing (a wager's), by where it leads; no name known for that, the way itself,
  // the aim's words beside it as they were.
  static settingOn(screen: Pick<Screen, 'map'>, aim: { places?: string[] }, way: string): { label: string; note?: string } {
    const there = this.there(screen, aim);
    return there ? { label: `Set out for ${there}`, note: way } : { label: way };
  }
  // Its telling when pressed (PlaySession.follow): that an aim is taken up, never the deed done ("You set your mind to
  // it" had read as doing it, OR-8003), and which: "You make it your aim." had left the player to ask what (the owner,
  // 28 December: "make _what_ your aim? How would I confirm that"), the row that said it gone from the page by then.
  // Its "your aim" is a link of the page's own (Told.Link, OR-11131), which opens the aside at it; any other client
  // says the words alone, as it does of every link.
  // before: the aim followed until then, where it is held still: that it is kept is said with it. "Resolve to ask
  // Aiden" had taken the tuning-stone's place with no word of it, and was thought to have lost it (OR-13387).
  static made(aim: string, before?: string): string {
    const act = AimSaid.act(aim), was = before && AimSaid.act(before);
    const told = act ? `You make it [[your aim|${AimSaid.link}]] to ${this.lower(act)}.`
      : `You take up [[an aim|${AimSaid.link}]]: ${AimSaid.told(aim)}`;
    return before ? `${told} The one before it${was ? `, to ${this.lower(was)},` : ''} is kept among your aims.` : told;
  }
  private static lower(act: string): string { return `${act.charAt(0).toLowerCase()}${act.slice(1)}`; }
  // An aim as a row that follows it names it, among others held: by what it bids, else by whom or what its words
  // are about, else by them. "Follow Twelve coin says you will not go down…" and "Follow Go down the stair" had been
  // rows (careful-reader-v3-13, P76; OR-12764).
  static aimNamed(screen: Pick<Screen, 'map'>, aim: { text: string; who?: string[]; places?: string[] }): string {
    const act = HeldActs.said(screen, aim), about = HeldActs.subject(screen, aim);
    return act ? `your aim to ${act.charAt(0).toLowerCase()}${act.slice(1)}`
      : about && aim.text.includes(about) ? `your aim about ${about}` : `your aim: ${AimSaid.short(aim.text)}`;
  }
  // The aim by id, among the screen's, as its row says it (said).
  static saidOf(screen: Pick<Screen, 'aims' | 'map'>, aim?: string): string | undefined {
    const held = aim ? screen.aims?.find(a => a.id === aim) : undefined;
    return held && HeldActs.said(screen, held);
  }
  // The aim to follow as its row says it, where its words say what to do (AimSaid.act), its "there" the place it is
  // about, by the name the company knows it by.
  static said(screen: { map?: readonly { id: string; name: string }[] }, aim: { text: string; places?: string[] })
    : string | undefined {
    return AimSaid.act(aim.text, this.there(screen, aim));
  }
  // Whether its row could say no more than to see about the place the company stands in, which is never offered
  // (OR-14233).
  static herein(screen: Herein, aim: { text: string; who?: string[]; places?: string[] }): boolean {
    const here = screen.map?.find(p => p.id === screen.place.id)?.name;
    return !!here && this.there(screen, aim) === here && !this.said(screen, aim)
      && this.subject(screen, aim) === here.split(', ')[0];
  }
  private static there(screen: { map?: readonly { id: string; name: string }[] }, aim: { places?: string[] }) {
    return aim.places?.map(id => screen.map?.find(p => p.id === id)?.name).find(n => !!n);
  }
  // Whom or what an aim is about: of whoever it turns on and the place it leads to, the first its words name.
  private static subject(screen: Pick<Herein, 'map'>, aim: { text: string; who?: string[]; places?: string[] }) {
    const there = this.there(screen, aim), all = [...there ? [there] : [], ...aim.who ?? []]
      .map(name => ({ name, at: (aim.text.indexOf(name) + 1) || Infinity }));
    return all.toSorted((a, b) => a.at - b.at)[0]?.name.split(', ')[0];
  }
}
