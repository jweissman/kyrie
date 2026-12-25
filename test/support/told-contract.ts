import { ToldYou } from './told-you';
import { Delta, ModuleWriter, type World } from 'kyr-lang';
import { EventDelta } from '../../src/record/event-delta';
import type { ActConsequence } from '../../src/record/act-consequence';
import type { Toast } from '../../src/presentation/toasts';
import { ToldWitness } from '../../src/record/told-witness';
import { ToldConsequences } from '../../src/presentation/told-consequences';
import { ToldRegard } from '../../src/presentation/told-regard';
import { ConsequencePolicy } from '../../src/campaign/consequence-policy';
import type { Campaign } from '../../src/campaign/campaign';
import type { CampaignEvent } from '../../src/record/command-event';
import type { Act, Screen } from '../../src/presentation/screen-types';
import type { Glance } from '../../src/presentation/glance-types';
import { Narrator, type ExchangeLine } from '../../src/presentation/narrator';
import { Introduced } from '../../src/presentation/introduced';
import type { CombatEvent } from '../../src/model';
import { ActionFeedbackView } from '../../src/presentation/action-feedback';
import { PlayerView, type PlayerSnapshot } from '../../src/presentation/player-view';
import { FightBegun } from '../../src/presentation/fight-begun';
import { Interruption } from '../../src/campaign/interruption';
import { Typography } from '../../src/presentation/typography';
import { ToldFight } from './told-fight';
import { BodyContract } from './body-contract';
import { BlowContract } from './blow-contract';
import { ToldIdentity } from './told-identity';
import { BannerClaims } from './banner-claims';
import { ToldTimes } from './told-times';
import { CreatureDelta } from '../../src/record/creature-delta';
import { LensWay } from './lens-way';
import { GoldStops } from './gold-stops';
import { GoneContract } from './gone-contract';
import { ReckonedContract } from './reckoned-contract';
import { ToldDrawn } from './told-drawn';
import { CompanyContract } from './company-contract';
import { CaptureContract } from './capture-contract';

// What an act's telling says, held to what the act did (OR-10066; the cold runs of 24 December, careful-reader v3-1
// and v3-2, failed mostly on telling that disagreed with the act). A walked contract: each turn of a cheap walker
// (the golden walks, HonestPlayer, GoldRounds) hands it the act's event, the lines its telling drew and the page after
// it, and it answers with each breach by its kind, the act, the change and the telling. Three kinds:
// - untold: a change of note the act committed that no line drawn tells. Read by values, never by words: a change
//   the relevance policy says an authored telling covers (ConsequencePolicy's witness: the act's own words, act:<id>;
//   a rule's, rule:<id>; an observation's, observation:<id>) is told only where a line drawn was made from that
//   telling (ExchangeLine.source), its words heard lately (the event's unsaid: a declared silence) or the
//   observation on the page now; each of the act's consequences (ActConsequences) by the line that tells it, the
//   engine's (its consequences), the thing's own gain (item) or the line its witness names (ToldWitness: a cover the
//   command's result does not hold, or that no line drawn was made from, is a breach); and each change the player is
//   owed a word of has its consequence (ConsequencePolicy.unclassified).
// - false: the page says present what the world no longer has: someone or something drawn here that the world has
//   elsewhere, or standing (a member's line above nothing, a person marked neither down nor dead) whom the world has
//   dead, no body of theirs standing.
// - lie: a row's promised effect against what its act did, where it is read by value: a thing taken (its resolution:
//   acquire, purchase, transfer) not carried after, a thing given or sold (drop, realize) still carried; the purse
//   moved by other than the row's cost; a fight said to be a bout (Reckoning.bout) in which someone is killed, or
//   fought on past its first fall; and a fight forecast won (slight, fair, or "likely": hard) that the company lost
//   or fled.
// And two more untold (the careful reader's third run, careful-reader-v3-3, OR-10066): a roll the act made, not
// drawn where its fight is told on a page of its own (the fight's opening, FightBegun, and what is told after it, as
// the page tells them: "Tell Morrow he has no right · likely" had opened on his axe, no roll said); and a bargain
// struck with the company (inDebtTo, either way), kept in no aim that names the other side (Garrick's wolves, twelve
// coin, had been the talk's words alone).
// And from the fourth (careful-reader-v3-4, the lost bout and the hanging): come somewhere else, a line the arrival's
// glance holds for a look is not drawn (untold: Wenna's parting at the mill, held behind the store); a rest broken off
// never said so (lie); and an aim that leads elsewhere where no way out of here is open (false: the gold stopped in
// the pit, the bolt shot).
// And from the impatient presser's (impatient-presser-v3-1), the fight and the body by their record (ToldFight): a
// fight said won without a wound that wounded the company, an onslaught told that came to nothing, a level earned
// unsaid, and goods spent told only in the log; the banner's care against the world's, no bed or healer said unknown
// where someone here gives one (false; BannerClaims, OR-10190); and a told time kept, stayed out (lie; ToldTimes,
// OR-10192). And from the fifth (careful-reader-v3-5): an act that did nothing (inert), and an event told again as
// new (retold), each by identity (ToldIdentity).
// And a blow told against the hit points the command left (OR-10214): the last blow drawn on a fighter (a damage or a
// heal of the fight told) leaves it where the command's delta has it (CreatureDelta: its hit points before and
// after), read by values; a fall told is followed by what comes of a fall (a company spared lifted to one: Mercy),
// told as its own. And the body by the delta too (BodyContract, OR-10210): experience, mana and coin moved, each told,
// and a level earned said.
// - named: a line that is not speech, or a row of the page after it, names the one who plays, who is "you" (ToldYou,
//   OR-10936, OR-10997).
export type ToldKind = 'untold' | 'false' | 'lie' | 'inert' | 'retold' | 'named';
export interface ToldBreach { kind: ToldKind; act: string; change: string; telling: string[] }
// A fight begun under a forecast, followed to its end.
interface Fight { act: string; label: string; reckoned?: NonNullable<Act['reckoned']>; fell: boolean; after: boolean }
const won: ReadonlySet<string> = new Set(['slight', 'fair', 'hard']);
const blows: ReadonlySet<CombatEvent['type']> = new Set(['attack', 'damage']);
export class ToldContract {
  private fight?: Fight;
  private readonly times = new ToldTimes();
  // Who went with the company as the turn before ended (OR-10870).
  private readonly company = new CompanyContract();
  // And whoever held it then (OR-10876).
  private readonly capture = new CaptureContract();
  // What the page before had (OR-11382).
  private readonly gone = new GoneContract();
  private rows = new Map<string, Act>();
  // The events told so far, by their identity (ToldIdentity: inert, retold).
  readonly identity = new ToldIdentity();
  // The page after the turn: a false state counted as it begins, not again each turn it stands (standing).
  private standing = new Set<string>();
  // The changes of note (the continuity census's consequential classes): coin and what is carried, a person's place
  // or life (where they are, whom they go with, fallen or dead), and what the company can know. A module's own
  // relations are its rules' bookkeeping, held by the census's classification (every one classed, none unwitnessed).
  static readonly note: ReadonlySet<string> = new Set(['quantity', 'ownedItem', 'memberOf', 'travelsWith', 'at',
    'fallen', 'dead', 'knows', 'learned']);
  // The rows the page offered before the act, by the grounded act each carries (Act.act) and the command it sends.
  before(screen: Screen): void {
    this.rows = ToldContract.acts(screen);
    this.gone.before(screen);
  }
  // One event of the turn: its telling's lines, the page after it, and the facts come into the journal with it, each
  // told by its note (noted).
  event(c: Campaign, event: CampaignEvent, told: { lines: readonly ExchangeLine[]; screen: Screen;
    noted?: ReadonlySet<string>; toasts?: readonly Toast[] }): ToldBreach[] {
    const { lines, screen, noted = new Set<string>(), toasts = [] } = told;
    const untold = ToldContract.untold(c, event, { lines, observed: screen.observed, noted, toasts });
    return [...untold, ...ToldContract.bargains(c, event, screen), ...this.lies(c, event, lines),
      ...ToldIdentity.inert(event), ...this.identity.retold(c, event), ...ToldIdentity.unreached(c, event),
      ...ToldContract.wounds(event, lines), ...BlowContract.breaches(event)];
  }
  after(c: Campaign, screen: Screen, glance = Narrator.leaf(c, screen).glance): ToldBreach[] {
    const now = [...ToldContract.present(c, screen), ...GoldStops.breaches(c, screen, glance)], was = this.standing;
    this.standing = new Set(now.map(b => b.change));
    return now.filter(b => !was.has(b.change));
  }
  // A turn whole, as a walker plays it: the events it committed since from, each told as the narrator tells it for
  // every client (the leaf's exchange, from what the company had seen before it: snapshot), and the page after it.
  // Come somewhere else, as the page tells it (moved): what the arrival's glance holds for a look is not drawn.
  turn(c: Campaign, at: { from: number; snapshot: PlayerSnapshot; screen: Screen }): ToldBreach[] {
    const known = new Set(at.snapshot.knowledge.map(k => k.id)), screen = at.screen;
    const glance = Narrator.leaf(c, screen).glance;
    const noted = new Set(PlayerView.observe(c).knowledge.filter(k => !known.has(k.id)).map(k => k.id));
    const moved = !!at.snapshot.location && at.snapshot.location.id !== screen.place.id, all: ExchangeLine[] = [];
    return [...c.history.slice(at.from).flatMap((event, i) => {
      const feedback = ActionFeedbackView.read(c, event, at.snapshot);
      const leaf = Narrator.leaf(c, screen, { event, feedback, moved }), lines = ToldContract.glanced(leaf);
      all.push(...lines);
      const every = [...leaf.exchange?.lines ?? [], ...[...leaf.situation, ...leaf.presence, ...leaf.changed,
        ...(leaf.toasts ?? []).map(t => t.text)].map(text => ({ text }))];
      return [...ToldYou.named(c, every).map(text => ({ kind: 'named' as const, act: event.action,
        change: 'the one who plays, by name', telling: [text] })),
      ...this.event(c, event, { lines, screen, noted, toasts: leaf.toasts ?? [] }),
        ...ToldContract.rested(c, event, lines), ...ToldFight.breaches(c, event, lines),
        ...BodyContract.breaches(c, event, lines),
        ...ToldContract.unrolled(c, event, { at: at.from + i, screen, feedback, lines })];
    }), ...this.company.turn(c, all, c.history.at(-1)?.action ?? ''),
    ...this.capture.turn(c, all, c.history.at(-1)?.action ?? ''), ...this.after(c, screen, glance),
    ...this.gone.turn(c, screen, all, c.history.slice(at.from).some(e => e.combat.length > 0)),
    ...ToldContract.cared(c, glance),
    ...ToldYou.rows(c, screen).map(text => ({ kind: 'named' as const, act: c.history.at(-1)?.action ?? '',
      change: 'the one who plays, by name in a row', telling: [text] })),
    ...LensWay.breaches(c, { screen, snapshot: at.snapshot, now: ToldContract.acts(screen), moved }),
    ...this.times.kept(c, screen).map(change => ({ kind: 'lie' as const, act: 'look', change, telling: [] })),
    ...ReckonedContract.for(this).turn(c, screen), ...ToldDrawn.breaches(c, at)];
  }
  // The banner's care held to the world's (CareClaims, OR-10190): no bed or healer said unknown where one is here.
  static cared(c: Campaign, glance?: Glance): ToldBreach[] {
    const said = BannerClaims.breaches(c, glance);
    return said.map(change => ({ kind: 'false' as const, act: 'look', change, telling: [] }));
  }
  // The lines a leaf draws: its exchange's, but those its glance holds for a deliberate look (careful-reader-v3-4,
  // P105: Wenna's parting, held behind the store come to, had been counted told). A wanderer's coming, unsaid where
  // the glance names it here, is told by the glance.
  static glanced(leaf: ReturnType<typeof Narrator.leaf>): ExchangeLine[] {
    const unsaid = new Set((leaf.glanced?.unsaid ?? []).map(t => Typography.curl(t))), all = leaf.exchange?.lines ?? [];
    const here = leaf.glance?.life?.danger ? leaf.glance.life.subject : undefined;
    return all.filter(l => !unsaid.has(Typography.curl(l.text)) || (!!here && Introduced.coming(l, here)));
  }
  // A rest broken off says so (Interruption.unrested), for what it did not mend (careful-reader-v3-4, P104: broken by
  // the hanging, a rest had left one hit point, and no word why).
  static rested(c: Campaign, event: CampaignEvent, lines: readonly ExchangeLine[]): ToldBreach[] {
    if (!event.cut || c.operator(event.action)?.resolve?.name !== 'recover') { return []; }
    const telling = lines.map(l => l.text);
    return telling.some(t => t.includes(Interruption.unrested)) ? [] : [{ kind: 'lie', act: event.action,
      change: 'a rest broken off, said as no rest', telling }];
  }
  // Each roll the act made before a fight of its own, drawn: where the fight is told on its own page, in what it opens
  // on (FightBegun, read as the fight began: the story to the event before it) or in what is told after it (the
  // telling fought, as the page tells it); else in the act's own telling.
  static unrolled(c: Campaign, event: CampaignEvent, at: { at: number; screen: Screen;
    feedback: ReturnType<typeof ActionFeedbackView.read>; lines: readonly ExchangeLine[] }): ToldBreach[] {
    const rolls = FightBegun.rolls(c, event.prelude ? { ...event, combat: event.combat.slice(0, event.prelude.fought) }
      : event);
    if (!rolls.length) { return []; }
    let telling = at.lines.map(l => l.text);
    if (event.combat.some(e => e.type === 'initiative')) {
      const before = { history: c.history.slice(0, at.at), readout: c.readout, module: c.module } as unknown as
        Campaign;
      const opened = FightBegun.lines(before, Math.max(0, at.at - 1));
      const feedback = ActionFeedbackView.fought(at.feedback, [], [], opened);
      const after = Narrator.leaf(c, at.screen, { event, feedback, moved: false }).exchange?.lines ?? [];
      telling = [...opened, ...after.map(l => l.text)];
    }
    // As the page sets it: "thieves’ tools" is "thieves' tools" with its mark curled.
    return rolls.filter(r => !telling.some(t => Typography.curl(t).includes(Typography.curl(r))))
      .map(r => ({ kind: 'untold' as const, act: event.action, change: `a roll made, not drawn: ${r}`, telling }));
  }
  // Each fighter's last blow told in this part of the command (after the fights told before it: its prelude's), against
  // the hit points the command's delta has it at after.
  static wounds(event: CampaignEvent, lines: readonly ExchangeLine[] = []): ToldBreach[] {
    const hp = CreatureDelta.hp(EventDelta.of(event)), told = new Map<string, number>();
    if (!hp.size) { return []; }
    const from = event.prelude?.onsets?.at(-1)?.fought ?? event.prelude?.fought ?? 0;
    for (const e of event.combat.slice(from)) {
      if (e.type === 'damage' || e.type === 'heal') { told.set(e.target, e.hp); }
    }
    const telling = lines.map(l => l.text);
    return [...told].flatMap(([id, left]) => {
      const after = hp.get(id)?.after;
      // Left otherwise by what came after it, told: the engine's word of it, or the level that gave more.
      const c = event.consequences?.find(o => o.kind === 'health' && o.who === id), known = c && (c.handled === 'told'
        || c.witness === `fight:hp:${id}:${left}`);
      return after === undefined || left === 0 || after === left || known ? [] : [{ kind: 'lie' as const, act: event.action,
        change: `a blow told left ${id} at ${left} hp; the command left them at ${after}`, telling }];
    });
  }
  // A bargain struck with the company, either way (inDebtTo), is kept in an aim that names the other side.
  static bargains(c: Campaign, event: CampaignEvent, screen: Screen): ToldBreach[] {
    const company = c.playerActor ?? '', ours = new Set([company, ...this.with(c.world, company)]);
    const aims = (screen.aims ?? []).map(a => a.text).join(' ');
    return Delta.facts(EventDelta.of(event), 'inDebtTo').flatMap(([a, b]) => {
      const other = ours.has(a!) ? b : ours.has(b!) ? a : undefined;
      const name = other && c.module.entities.find(e => e.id === other)?.name.split(', ')[0];
      return name && !aims.includes(name) ? [{ kind: 'untold' as const, act: event.action,
        change: `a bargain struck with ${other}, kept in no aim`, telling: [aims] }] : [];
    });
  }
  // A breach as a walker's log says it: the act, the change, and the telling.
  static said(b: ToldBreach): string {
    return `${b.kind}: ${b.act}: ${b.change} | told: ${b.telling.join(' / ').slice(0, 300)}`;
  }

  // A change covered by an authored telling is told where a line drawn was made from it, its words were heard lately
  // (unsaid), the observation is on the page now, or it is a naming, which teaches a word and says nothing (Narrator
  // .naming: a declared silence); a fact come into the journal, by its note.
  static untold(c: Campaign, event: CampaignEvent, told: { lines: readonly ExchangeLine[];
    observed: Screen['observed']; noted: ReadonlySet<string>; toasts?: readonly Toast[] }): ToldBreach[] {
    const { lines, noted, toasts = [] } = told, consequences = event.consequences ?? [], company = c.playerActor ?? '';
    const drawn = this.drawn(event, told), telling = lines.map(l => l.text), out: string[] = [];
    const authored = ConsequencePolicy.authored(c.module, event);
    for (const change of EventDelta.of(event).changes) {
      if (!this.note.has(change.name) || (change.name === 'knows' && noted.has(change.args[1] ?? ''))) { continue; }
      const line = Delta.line(change), w = ConsequencePolicy.witnessed(line, consequences, company, authored);
      if (w?.class === 'covered' && /^(act|rule|observation):/.test(w.witness) && !drawn.has(w.witness)) {
        out.push(`${line}: covered by ${w.witness}, not drawn`);
      }
    }
    out.push(...this.consequences(event, lines, { drawn, toasts }), ...this.unclassified(c, event));
    return out.map(change => ({ kind: 'untold' as const, act: event.action, change, telling }));
  }
  // What the lines drawn were made from (ExchangeLine.source), with what is told already or by declaration.
  private static drawn(event: CampaignEvent, told: { lines: readonly ExchangeLine[]; observed: Screen['observed'] }):
    Set<string> {
    const drawn = new Set(told.lines.flatMap(l => l.source ? [l.source] : []));
    for (const id of event.unsaid ?? []) { drawn.add(`rule:${id.split('@')[0]!}`); }
    for (const o of told.observed) { drawn.add(`observation:${o.id.split('@')[0]!}`); }
    for (const p of event.perceptions ?? []) {
      if (Narrator.naming.test(p.id)) { drawn.add(`observation:${p.id.split('@')[0]!}`); }
    }
    return drawn;
  }
  // Each of the command's consequences (its last part's, and those of the parts before it told with it) by the line
  // that tells it, which carries it (ExchangeLine.consequences): one told, by the engine's, or by the thing's own gain
  // (item); one covered, by the line its witness names (ToldWitness), which the closed result holds. A fight's own page
  // tells what its record holds before its end. One who joins or leaves the company by the world's words (a rule's) is
  // told only where those are drawn, not held for a look behind a place come to (careful-reader-v3-4, P105: Wenna's
  // parting at the mill).
  // An update (the log's) tells nothing the player reads: what it carries is told by a toast drawn (Toasts, OR-9681),
  // as experience and mana are, which no line of the flow tells.
  private static consequences(event: CampaignEvent, lines: readonly ExchangeLine[],
    { drawn, toasts }: { drawn: ReadonlySet<string>; toasts: readonly Toast[] }): string[] {
    const all = [...event.prelude?.consequences ?? [], ...event.consequences ?? []];
    const carried = new Set([...lines.filter(l => !l.update).flatMap(l => l.consequences ?? []),
      ...toasts.flatMap(t => t.of)].map(o => JSON.stringify(o)));
    const items = new Set(lines.flatMap(l => this.item(l))), owed = new Set(ToldConsequences.owed(event));
    const page = new Set(event.combat.slice(0, event.combat.findLastIndex(e => e.type === 'end') + 1)
      .flatMap(e => ToldWitness.fight(e)));
    // Regard risen and fallen alike is as it was: the log's alone (Toasts.regard).
    const even = new Set(ToldRegard.of(all).filter(r => r.way === 'even').flatMap(r => r.of));
    return all.flatMap(o => {
      const said = carried.has(JSON.stringify(o)) || ('item' in o && items.has(o.item)) || even.has(o as never);
      if (o.handled === 'told') { return said ? [] : [`${this.named(o)}: the engine's to tell, no line drawn telling it`]; }
      if (!ToldWitness.holds(event, o.witness)) { return [`${this.named(o)}: covered by ${o.witness}, not in the result`]; }
      const other = o.kind === 'experience' || o.kind === 'mana' ? false
        : !owed.has(o) || page.has(o.witness) || drawn.has(ToldWitness.source(o.witness));
      return said || other ? [] : [`${this.named(o)}: covered by ${o.witness}, not drawn`];
    });
  }
  // What the command changed that the player is owed a word of, and nothing typed (ConsequencePolicy.unclassified; the
  // body's measures by BodyContract).
  private static unclassified(c: Campaign, event: CampaignEvent): string[] {
    const company = c.playerActor ?? '', of = { company: new Set([company, ...this.with(c.world, company)]),
      bodies: new Set(c.readout.partyIds) };
    return ConsequencePolicy.unclassified(EventDelta.of(event).changes, event.consequences ?? [], of)
      .filter(x => !['creatureXp', 'creatureMana', 'creatureHp'].includes(x.name))
      .map(x => `${Delta.line(x)}: unclassified, no consequence of the command`);
  }
  // The thing a line was made from a gain of (FeedbackLine's item), carried on the line as it is told.
  private static item(l: ExchangeLine): string[] {
    const item = (l as ExchangeLine & { item?: string }).item;
    return item ? [item] : [];
  }
  private static named(o: ActConsequence): string {
    return 'item' in o ? `${o.kind} ${o.item}` : 'who' in o ? `${o.kind} ${o.who}` : o.kind;
  }

  // Who and what the page draws here, against the world after the act: where the world has them, and whether it has
  // them dead.
  static present(c: Campaign, screen: Screen): ToldBreach[] {
    const w = c.world, here = screen.place.id, company = c.playerActor ?? '', out: [string, string][] = [];
    const ours = new Set([company, ...this.with(w, company)]);
    for (const p of [...screen.people, ...screen.things]) {
      const at = w.relates('at') ? w.one('at', p.id) : undefined;
      if (at && at !== here && !ours.has(p.id) && !this.within(w, at, here) && !this.guards(w, p.id, here)) {
        out.push([`${p.id} said here at ${here}; the world has it at ${at}`, p.name]);
      }
      // Dead in the world is no body of theirs standing: drawn dead or down, never standing.
      if (p.kind === 'person' && !p.state && this.dead(w, p.id)) {
        out.push([`${p.id} drawn standing; the world has no body of theirs standing (dead)`, p.name]);
      }
    }
    for (const m of screen.party) {
      const who = [m.id, m.ref].find(x => !!x && this.dead(w, x));
      if (who && m.hp > 0) { out.push([`${who} of the company at ${m.hp} hp; the world has them dead`, m.line || m.name]); }
    }
    const act = c.history.at(-1)?.action ?? '';
    return out.map(([change, telling]) => ({ kind: 'false' as const, act, change, telling: [telling] }));
  }
  private static dead(w: World, id: string): boolean {
    return w.relates('dead') && w.test(ModuleWriter.call('dead', id));
  }
  // Whoever travels with the company, and its members.
  private static with(w: World, company: string): string[] {
    return ['travelsWith', 'memberOf'].flatMap(r => w.relates(r)
      ? w.related(r).filter(f => f.args[1] === company).map(f => f.args[0]!) : []);
  }
  // A thing within something here (a chest's, a shelf's), or anywhere within the place (the place's own parts).
  private static within(w: World, at: string, here: string): boolean {
    for (let x: string | undefined = at, n = 0; x && n < 8; n++) {
      if (x === here) { return true; }
      x = w.relates('at') ? w.one('at', x) : undefined;
    }
    return false;
  }

  // Whoever holds a way is met from either end of it, wherever the world has them (Presence.guarding).
  private static guards(w: World, id: string, here: string): boolean {
    return w.relates('guards') && w.relates('connects') && w.related('guards', id)
      .some(g => w.related('connects', g.args[1]!).some(r => r.args[1] === here));
  }

  // What the row taken promised, against what its act did: its thing, its cost, and the fight it began.
  private lies(c: Campaign, event: CampaignEvent, lines: readonly ExchangeLine[]): ToldBreach[] {
    const row = this.rows.get(event.action), out: string[] = [], label = row?.label ?? event.action;
    if (event.result === 'success') {
      out.push(...ToldContract.resolved(c, event).map(change => `${label}: ${change}`));
      const moved = ToldContract.purse(c, event);
      // (A rule of the world that spoke in the same moment may have moved it too: Hobday's ten coins gone at sunset,
      // the elk's own price. The count told is held to the purse by BodyContract.)
      const besides = event.perceptions?.some(p => p.kind === 'event');
      if (row?.costs && -moved !== row.costs && !besides) {
        out.push(`${label}: said to cost ${row.costs}, the purse moved ${moved}`);
      }
    }
    if (event.combat.some(e => e.type === 'initiative') && !this.fight) {
      this.fight = { act: event.action, label, ...row?.reckoned ? { reckoned: row.reckoned } : {}, fell: false,
        after: false };
    }
    out.push(...this.fought(event));
    const telling = lines.map(l => l.text);
    return out.map(change => ({ kind: 'lie' as const, act: event.action, change, telling }));
  }
  // A fight begun under a forecast, as this event goes on with it: a bout's no one killed and its first fall, and
  // whether a fight forecast won was lost.
  private fought(event: CampaignEvent): string[] {
    const f = this.fight, out: string[] = [];
    if (!f) { return out; }
    if (f.reckoned?.bout) {
      out.push(...Delta.facts(EventDelta.of(event), 'dead').map(d => `${f.label}: a bout, no one killed; ${d[0]} dead`));
    }
    for (const e of event.combat) {
      if (e.type === 'death') { f.fell = true; } else if (f.fell && blows.has(e.type) && f.reckoned?.bout && !f.after) {
        f.after = true;
        out.push(`${f.label}: a bout, to the first fall; fought on after a fall`);
      }
      if (e.type !== 'end') { continue; }
      const r = f.reckoned;
      if (r && !r.failed && won.has(r.danger) && e.outcome !== 'fighters') {
        out.push(`${f.label}: forecast ${r.danger} ("${r.text}"); the fight ended ${e.outcome}, ${e.reason}`);
      }
      this.fight = undefined;
      break;
    }
    return out;
  }
  // How far the company's purse moved, by the delta (its members' and its own coin: a measure come, gone or changed,
  // gone to nothing among them).
  static purse(c: Campaign, event: CampaignEvent): number {
    const company = c.playerActor ?? '', ours = new Set([company, ...this.with(c.world, company)]);
    return Delta.named(EventDelta.of(event), 'quantity').filter(ch => ours.has(ch.args[0]!) && ch.args[1] === 'gold')
      .reduce((n, ch) => n + (ch.sign === '+' ? 1 : -1) * (ch.value ?? 0), 0);
  }
  // A thing's resolution against the world after it: taken and not carried, given or sold and carried still.
  static resolved(c: Campaign, event: CampaignEvent): string[] {
    const call = c.operator(event.action)?.resolve, w = c.world;
    if (!call || !w.relates('ownedItem')) { return []; }
    const [a, b, d] = call.args;
    switch (call.name) {
      case 'acquire': case 'purchase': case 'transfer_item': return this.owns(w, a, d) ? [] : [`${a} not carried by ${d}`];
      case 'drop': case 'realize': return this.owns(w, a, b) ? [`${a} still carried by ${b}`] : [];
      default: return [];
    }
  }
  private static owns(w: World, item?: string, by?: string): boolean {
    return !!item && !!by && w.test(ModuleWriter.call('ownedItem', item, by));
  }
  // Every act a page offers, by its grounded act and its command, wherever it lies in the page (a group's children,
  // a person's, the camp's).
  static acts(screen: Screen): Map<string, Act> {
    const out = new Map<string, Act>();
    this.gather(screen, out, new Set());
    return out;
  }
  private static gather(x: unknown, out: Map<string, Act>, seen: Set<object>): void {
    if (!x || typeof x !== 'object' || seen.has(x)) { return; }
    seen.add(x);
    const a = x as Partial<Act>;
    if (!Array.isArray(x) && typeof a.key === 'string' && typeof a.label === 'string') {
      for (const k of [a.act, a.command]) { if (k && !out.has(k)) { out.set(k, a as Act); } }
    }
    for (const v of Array.isArray(x) ? x : Object.values(x)) { this.gather(v, out, seen); }
  }
}
