import '../src/boot/preload';
import { Membership } from '../src/campaign/membership';
import { Engaged } from '../src/presentation/engaged';
import { readFileSync, writeFileSync } from 'node:fs';
import { PlayTool } from '../src/cli/play-tool';
import { Runner, type Said } from '../src/cli/runner';
import type { PlaySession } from '../src/session/play-session';
import { Attest } from '../src/presentation/attest';
import { SceneModel } from '../src/presentation/scene';
import { Attending } from '../src/presentation/attending';
import { ScreenModel } from '../src/ui/screen-model';
import type { Choice } from '../src/presentation/choice-list';
import { Glanced } from '../test/support/glanced';
import { AsMeant } from '../test/support/as-meant';
import { HonestPlayer } from '../test/support/honest-player';
import { GoldenWalk } from '../test/support/golden-walk';
import { DrawerTruth } from '../test/support/drawer-truth';
import { TalkTruth } from '../test/support/talk-truth';
import { Outcome } from '../src/presentation/outcome';
import { EntityIndex, type Module } from 'kyr-lang';
import { PlayerView } from '../src/presentation/player-view';
import { RunnerOffer } from '../src/cli/runner-offer';
import { QuestionMenu } from '../src/frame/question-menu';
import type { Screen } from '../src/presentation/screen-types';
import { EngagedRows } from '../test/support/engaged-rows';
import { ConsequencesRead } from '../src/record/consequences-read';
import type { ActConsequence } from '../src/record/act-consequence';
import type { CombatEvent } from '../src/model';
import { ConsequencePolicy } from '../src/campaign/consequence-policy';
import { ActionFeedbackView } from '../src/presentation/action-feedback';
import { Narrator } from '../src/presentation/narrator';
import type { PlayerSnapshot } from '../src/presentation/player-view';
import { ToldContract } from '../test/support/told-contract';
import type { Life } from '../test/support/gold-rounds';

// The three continuity invariants of the alpha acceptance record (mission-22/alpha-acceptance.md), counted over every
// turn of the golden walks as shipped, before beta changes anything (mission-22/beta/preparation-report.md, Sprint 0).
// A measure, not a gate: each breach is named with its turn, so that beta's Sprint 1 and 2 can be judged by the count.
// - opportunity: a reply of someone here is blue (its witness says knowledge) exactly when asking it teaches: each
//   reply asked, what the company knows compared, and the act undone (Campaign.undo); and each person's likeness
//   agrees with the talk drawer the page renders for them, both ways (DrawerTruth: it replaced two checks that read
//   the drawer by a parallel list of its own, TalkFocus over the replies, which had been both stale and blind).
// - undertaking: when the followed aim is done and others are still held, the next turn follows one of them, or its
//   page offers one to be taken up (HeldLead): one never chosen is not followed for the player (Pursuit.after).
// - focus: in a frame engaged, by a threat or an occasion (a riddle, a hand of cards), and not yet fought, the runner
//   offers nothing that does not answer it (no journey, no map, no aim taken up, no wait but standing one's ground
//   before a threat), leaving stays possible (a way off, or standing one's ground), and the page's menu draws nothing
//   the runner does not offer (OR-177). How the page lays them out is the browser's. And every turn, each talk drawer
//   as the page renders it, every page of it: leaving drawn on each, nothing drawn not theirs, every topic within reach
//   (TalkTruth, OR-212). And no row of the place's question, on any page, does nothing when taken; an occasion's moves
//   are the four (EngagedRows, OR-6160); and a way out taken while engaged leaves the occasion, landing where it said.
// - company: the company never over its limit, the one who plays and three companions, at any step (OR-8095).
//   bun scripts/continuity-census.ts [out.json]
// lines: the walk's own lines; none, and the walk follows the page's lead (the gold) as HonestPlayer plays it.
// world: the world walked, where it is not the golden walks' (GoldenWalk.args).
interface Walk { name: string; as: string; lines?: string; steps?: number; world?: string }
interface Breach { walk: string; turn: number; invariant: string; what: string }
// Where a reply is tried: the walk, the turn, and whose it is.
interface At { walk: string; turn: number; who: string }
const walks: Walk[] = [
  { name: 'warrior', as: 'human/warrior/Wenna', lines: 'doc/architecture/mission-22/golden/warrior-walk.txt' },
  { name: 'mage', as: 'elf/mage/Ilse/scholar', lines: 'doc/architecture/mission-22/cold/cold-5-lines.txt' },
  { name: 'gold', as: 'human/warrior/Wenna', steps: 80 }];
// And the occasions, not threats, engaged in for the focus invariant (the golden walks hold none): the riddle, and Fog
// at Morwen Ashlock's table in the inn of a1's first town (OR-6160). Each is engaged in, or it measures nothing: the
// table's had walked a village with no inn, and never sat down (OR-13490, test/continuity-occasions).
const occasions: Walk[] = [{ name: 'riddle', as: 'human/warrior/Wenna',
  lines: 'doc/architecture/mission-22/golden/riddle-walk.txt' },
{ name: 'table', as: 'human/warrior/Wenna', world: 'a1', lines: 'doc/architecture/mission-22/golden/table-walk.txt' }];
// And lives begun as creation begins them, followed by the gold (GoldRounds), for the telling's contract alone
// (ToldContract, OR-10066): the cold runs' world and opening (talirawe, the oubliette: careful-reader v3), and two of
// the gold's lives on s0 (a thief whose companion falls; a prince's mage), eighty moves each.
const lives: Life[] = [{ seed: 'talirawe', standing: 'hero', calling: 'ranger', opening: 'oubliette' },
  { seed: 's0', standing: 'hero', calling: 'thief' }, { seed: 's0', standing: 'prince', calling: 'mage' }];
export class ContinuityCensus {
  static readonly walks = walks;
  static readonly occasions = occasions;
  static readonly lives = lives;
  // The telling's contract's breaches over the walks walked so far (each walk's told), for the experience gate.
  static readonly contracted: Breach[] = [];
  static lines(path: string): string[] {
    return readFileSync(path, 'utf8').split('\n').filter(l => l.trim() && !l.startsWith('#'));
  }
  // Each act on someone or something here, their questions among them (a question is offered at the place; opening a
  // talk is the page's): blue by its witness, and whether doing it teaches (done, then undone).
  static opportunity(s: PlaySession, walk: string, turn: number): Breach[] {
    // And each person's likeness against the talk drawer the page renders for them, both ways (DrawerTruth, OR-201).
    const out: Breach[] = DrawerTruth.of(Glanced.of(s).frame())
      .map(what => ({ walk, turn, invariant: 'opportunity', what: `likeness and drawer disagree: ${what}` }));
    for (const sub of this.subjects(s)) {
      const replies = this.replies(sub);
      const at: At = { walk, turn, who: sub.name };
      out.push(...this.tried(s, replies, at));
    }
    return out;
  }
  private static subjects(s: PlaySession) {
    return Attending.place(SceneModel.build(ScreenModel.build(s.campaign))).subjects;
  }
  private static replies(sub: { choices?: Choice[] }): Choice[] {
    return Attending.all(sub.choices ?? []).filter((c: Choice) => c.command && !/^(buy|sell)_/.test(c.command));
  }
  // Whether each act teaches, as its blue says (Attest.reply, of the Outcome: OR-206): tried and undone, by what the
  // company knows after it beyond what an hour idle would have brought it (the town's dogs heard while the riddle was
  // listened to are the hour's) and beyond the record of what it has itself done (Outcome.made: PL-03); and the
  // Outcome's prediction against what was learned, where the act came off (an act with a check is read on its success:
  // a failure teaching nothing is that contingency, not a breach).
  private static tried(s: PlaySession, replies: Choice[], at: At): Breach[] {
    const g = Glanced.of(s).glance, out: Breach[] = [], c = s.campaign, idle = this.idle(s);
    for (const r of replies.filter(x => !/^talk_to\(/.test(x.command ?? ''))) {
      const blue = Attest.reply(g, r).some(w => w.aspects.includes('knowledge')), before = this.facts(s);
      const op = this.operator(s, r.command!), predicted = op ? Outcome.taught(c.module, c.world, op, 'party') : [];
      const made = Outcome.made(op?.success ?? []);
      let result: string;
      try { result = c.execute(r.command!).result; } catch { continue; }
      const learned = [...this.facts(s)].filter(f => !before.has(f) && !idle.has(f) && !made.has(f));
      c.undo();
      const taught = learned.length > 0, contingent = result === 'failure' && blue && predicted.length > 0;
      if (blue !== taught && !contingent) {
        out.push({ walk: at.walk, turn: at.turn, invariant: 'opportunity',
          what: `${blue ? 'blue, teaches nothing' : 'teaches, not blue'}: ${at.who}: ${r.label}` });
      }
      const missed = learned.filter(f => !predicted.includes(f)), wrong = predicted.filter(f => !learned.includes(f));
      if (result === 'success' && (missed.length || wrong.length)) {
        out.push({ walk: at.walk, turn: at.turn, invariant: 'opportunity', what: `predicted is not observed: ${at.who}: `
          + `${r.label}: predicted [${predicted.join(', ')}], learned [${learned.join(', ')}]` });
      }
    }
    return out;
  }
  // What the company knows by name now (the facts its notes could tell), and what an hour idle here would add to it.
  private static facts(s: PlaySession): Set<string> {
    const c = s.campaign, byId = EntityIndex.of(c.module.entities).byId;
    return new Set(c.world.related('knows', c.playerActor ?? 'party').map(r => r.args[1]!).filter(f => !!byId.get(f)?.name));
  }
  private static idle(s: PlaySession): Set<string> {
    const c = s.campaign, offered = c.offered();
    const wait = offered.find(o => /^wait_hour\(/.test(o.id)) ?? offered.find(o => /^wait\(/.test(o.id));
    if (!wait) { return new Set(); }
    const before = this.facts(s);
    try { c.execute(wait.id); } catch { return new Set(); }
    const after = this.facts(s);
    c.undo();
    return new Set([...after].filter(f => !before.has(f)));
  }
  private static operator(s: PlaySession, command: string) {
    try {
      const id = PlayerView.resolve(s.campaign, command);
      return s.campaign.offered().find(o => o.id === id);
    } catch { return undefined; }
  }
  // The talk drawer's first page as the page draws it (web/reader/stage/talk-stage.tsx): TalkFocus over their replies,
  // led and marked by what the glance found in their opener, an answer owed and the salient three.
  static aims(s: PlaySession): { followed?: string; held: string[] } {
    const aims = ScreenModel.build(s.campaign).aims ?? [];
    return { followed: aims.find(a => a.followed)?.id, held: aims.map(a => a.id) };
  }
  // told: the telling's contract's breaches (ToldContract, OR-10066), apart from the census's own, which hold at none:
  // its own ratchet in the experience gate (Quality's told).
  static async walk(w: Walk): Promise<{ breaches: Breach[]; turns: number; engaged: number; told: Breach[];
    audited: number; wordsOnly: number }> {
    const { journey } = await PlayTool.start(PlayTool.parse(w.world ? ['--world', w.world, '--as', w.as]
      : GoldenWalk.args(w.as, w.lines ?? GoldenWalk.file)));
    const s = journey.session, r = new Runner(s), breaches: Breach[] = [];
    const firstReceipt = s.receipts.length;
    const lines = w.lines ? this.lines(w.lines) : Array.from({ length: w.steps ?? 0 }, () => ''), honest = new HonestPlayer(s);
    let engaged = 0, played = 0, before = this.aims(s), held = ScreenModel.build(s.campaign);
    let told = s.campaign.history.length, snapshot = PlayerView.observe(s.campaign);
    const contract = new ToldContract(), contracted: Breach[] = [];
    for (const [turn, line] of lines.entries()) {
      breaches.push(...this.opportunity(s, w.name, turn));
      contract.before(held);
      let asked: Said | { error: string } | undefined;
      if (w.lines) { asked = await AsMeant.ask(r, line); } else if (!await honest.step()) { break; }
      played++;
      const after = this.aims(s), screen = ScreenModel.build(s.campaign);
      if (screen.engaged || screen.warned) {
        engaged++;
        breaches.push(...this.focus(s, asked ?? r.said(), screen, { walk: w.name, turn }));
      }
      breaches.push(...this.left(held, screen, line, { walk: w.name, turn }));
      held = screen;
      breaches.push(...this.talks(s, asked, { walk: w.name, turn }));
      breaches.push(...this.undertaking(before, after, { walk: w.name, turn }, () => this.offered(s)));
      breaches.push(...this.company(s, { walk: w.name, turn }));
      breaches.push(...this.told(s, { from: told, snapshot, screen }, { walk: w.name, turn }));
      contracted.push(...contract.turn(s.campaign, { from: told, snapshot, screen })
        .map(b => ({ walk: w.name, turn, invariant: b.kind, what: ToldContract.said(b) })));
      told = s.campaign.history.length; snapshot = PlayerView.observe(s.campaign);
      before = after;
    }
    let audited = 0, wordsOnly = 0;
    for (const receipt of s.receipts.slice(firstReceipt)) {
      if (receipt.outcome === 'undone') { continue; }
      if (receipt.act) { audited++; }
      if (!receipt.wordsOnly) { continue; }
      wordsOnly++;
      const id = receipt.act ? [receipt.act.installation, receipt.act.declaration] : [receipt.id];
      const key = JSON.stringify([w.name, receipt.wordsOnly, ...id]);
      this.words.set(key, (this.words.get(key) ?? 0) + 1);
    }
    this.contracted.push(...contracted);
    return { breaches, turns: played, engaged, told: contracted, audited, wordsOnly };
  }
  // A life followed by the gold for so many moves, held to the telling's contract alone (GoldRounds.walk's told).
  static async lived(life: Life, moves = 80): Promise<Breach[]> {
    const name = `${life.seed} ${life.standing} ${life.calling}${life.opening ? ` ${life.opening}` : ''}`;
    // Taken in only here: the specs that read the census's walks begin no engine host.
    const { GoldRounds } = await import('../test/support/gold-rounds');
    const out = (await GoldRounds.walk(life, moves)).told.map(t => ({ walk: name, turn: t.move, invariant: t.kind,
      what: t.said }));
    this.contracted.push(...out);
    return out;
  }
  // What an act did to the company told (OR-8131): each act committed this turn whose writes gave or took something of
  // the company's (ActConsequences), each such write told in the act's telling as the narrator makes it for every
  // client (Narrator.leaf: a line that tells it, or an engine line of the thing taken); a fight's end covered by its
  // own line (concluded). And every change it committed classified by the relevance policy (ConsequencePolicy): told,
  // covered, merged, deferred or silent, none unclassified (the critical path review of 9 December).
  static told(s: PlaySession, at: { from: number; snapshot: PlayerSnapshot; screen: Screen },
    where: { walk: string; turn: number }): Breach[] {
    const c = s.campaign, known = new Set(at.snapshot.knowledge.map(k => k.id));
    const learned = PlayerView.observe(c).knowledge.filter(k => !known.has(k.id)).map(k => k.id);
    return c.history.slice(at.from).flatMap(event => {
      const authored = { ...ConsequencePolicy.authored(c.module, event), lines: this.drawn(event, learned, c.module) };
      const { classes, witnesses, tabled, unclassified } = ConsequencePolicy.tally(event.changes,
        event.consequences ?? [], c.playerActor ?? '', authored);
      this.add(this.classes, classes); this.add(this.witnesses, witnesses);
      this.add(this.tabled, new Map(tabled.map(n => [n, tabled.filter(x => x === n).length])));
      // A covered change no line of the telling witnesses is a breach too (OR-8131's closure: every one marked covered
      // carries the witness that told it), so that none comes back unseen.
      const out: Breach[] = [...unclassified.map(line => ({ ...where, invariant: 'classified',
        what: `unclassified: ${event.action}: ${line}` })), ...tabled.map(name => ({ ...where, invariant: 'witnessed',
        what: `covered by the kernel's table alone: ${event.action}: ${name}` }))];
      const owed = ConsequencesRead.untold(event.consequences ?? [], event.combat);
      const ended = (event.consequences ?? []).some(o => o.kind === 'fight-ended');
      if (!owed.length && !ended) { return out; }
      const feedback = ActionFeedbackView.read(c, event, at.snapshot);
      const lines = Narrator.leaf(c, at.screen, { event, feedback, moved: false }).exchange?.lines ?? [];
      const told = new Set(lines.flatMap(l => l.consequences ?? []));
      if (ended && !lines.some(l => l.concluded)) {
        out.push({ ...where, invariant: 'told', what: `a fight's end untold: ${event.action}` });
      }
      return [...out, ...owed.filter(o => ![...told].some(t => JSON.stringify(t) === JSON.stringify(o)))
        .map(o => ({ ...where, invariant: 'told', what: `untold: ${event.action}: ${JSON.stringify(o)}` }))];
    });
  }
  // How many changes of each class the walks committed, and by each kind of witness (ConsequencePolicy).
  // OR-10216. Count committed occurrences by walk and installed act, including repeat answers.
  static readonly words = new Map<string, number>();
  static readonly classes = new Map<string, number>();
  static readonly witnesses = new Map<string, number>();
  // The kernel's covered changes no line of the telling witnessed, by relation (the table's alone).
  static readonly tabled = new Map<string, number>();
  // The lines an act's telling drew, by what each tells (ConsequencePolicy's Authored.lines): a fact come into the
  // journal this turn (note:<fact>), whoever a fight's event named (fight:<type>: a fall, a death, a yielding, the
  // end), a condition come or gone (condition:<c>).
  private static drawn(event: { combat: readonly CombatEvent[]; consequences?: readonly ActConsequence[];
    perceptions?: readonly { id: string }[] }, learned: readonly string[],
  module: Pick<Module, 'observations' | 'rules'>): Map<string, string> {
    const out = new Map<string, string>();
    for (const k of learned) { out.set(`knows:${k}`, `note:${k}`); out.set(`learned:${k}`, `note:${k}`); }
    // A fact an observation or a rule's words teach, perceived with the act: told by them (teaches).
    const ids = new Set((event.perceptions ?? []).map(p => p.id.split('@')[0]!));
    for (const o of [...module.observations ?? [], ...module.rules ?? []]) {
      if (o.teaches && ids.has(o.id) && !out.has(`knows:${o.teaches}`)) { out.set(`knows:${o.teaches}`, `taught:${o.id}`); }
    }
    // A milestone achieved, told by the experience its line gives for it (gain:<milestone>).
    for (const e of event.combat) {
      const m = (e as { milestone?: string }).milestone;
      if (m) { out.set(`achieved:${m}`, `gain:${m}`); }
      // A spell or art taught, told by its lesson's line ("Wenna learns Meteor Swarm.").
      if (e.type === 'learn') { out.set(`learned:${e.detail}`, 'fight:learn'); }
    }
    for (const e of event.combat) {
      // A fighter as the fight names it (a creature's instance, adit__badger#1; its person, gate__conger_person) and
      // as the world does (gate__conger, and the member it stands for, gate__member_conger_person).
      const who = [(e as { actor?: string }).actor, (e as { target?: string }).target].filter(x => x)
        .flatMap(x => { const id = x!.split(/[#@]/)[0]!, bare = id.replace(/_person$/, '');
          return [x!, id, bare, id.replace(/^(\w+?__)/, '$1member_')]; });
      for (const x of who) {
        for (const n of ['fallen', 'dead', 'yields', 'yielded', 'routed']) { out.set(`${n}:${x}`, `fight:${e.type}`); }
      }
    }
    for (const o of event.consequences ?? []) {
      if (o.kind === 'condition') { out.set(`${o.condition}:${o.who}`, `condition:${o.condition}`); }
      // Who joins is no longer only willing: told by the engine's "joins you".
      if (o.kind === 'joined') { out.set(`willing:${o.who}`, `joined:${o.who}`); }
    }
    return out;
  }
  private static add(into: Map<string, number>, from: ReadonlyMap<string, number>): void {
    for (const [k, n] of from) { into.set(k, (into.get(k) ?? 0) + n); }
  }
  // The classes and witnesses as one report (the census's and the experience gate's log).
  static coverage(): string[] {
    return [`words only: ${this.line(this.words) || 'none'}`,
      `changes by class: ${this.line(this.classes)}`, `witnessed by: ${this.line(this.witnesses)}`,
      `covered by the kernel's table alone: ${this.line(this.tabled)}`];
  }
  private static line(m: Map<string, number>): string {
    return [...m].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', ');
  }
  // The company never over its limit, the one who plays and three companions, at any step (OR-8095).
  static company(s: PlaySession, where: { walk: string; turn: number }): Breach[] {
    const n = s.campaign.readout.partyIds.length;
    return n > Membership.most ? [{ ...where, invariant: 'company', what: `a company of ${n}` }] : [];
  }
  // The followed aim done (gone from those held), others still held, and none followed now nor offered on the page: it
  // had been a breach though the page led with "Resolve to go into Redkeep" (the reeve told of the oak, OR-11929).
  static undertaking(before: { followed?: string }, after: { followed?: string; held: string[] },
    where: { walk: string; turn: number }, offered: () => boolean): Breach[] {
    const done = before.followed && !after.held.includes(before.followed);
    return done && after.held.length && !after.followed && !offered() ? [{ ...where, invariant: 'undertaking',
      what: `"${before.followed}" done; ${after.held.length} still held, none followed` }] : [];
  }
  static offered(s: PlaySession): boolean {
    return Glanced.of(s).glance.acts.some(a => a.why === 'held' && !!a.aim);
  }
  // The frame engaged, as the runner offered it to the walk's line and the page's menu draws it (see focus above); a
  // fight once begun is its own frame, the fight's, and not read here.
  static focus(s: PlaySession, said: Said | { error: string }, screen: Screen, where: { walk: string; turn: number }):
    Breach[] {
    if ('error' in said || said.moment === 'fight' || said.end) { return []; }
    const rows = RunnerOffer.flat([...said.offer.primary, ...said.offer.rest]), threat = !!screen.warned;
    const acts = new Set(rows.map(o => RunnerOffer.act(o))), at = { ...where, invariant: 'focus' };
    const by = screen.warned?.id ?? screen.engaged?.id;
    // The way back a company warned off in open country came by is a journey of one leg, and is offered (OR-12097).
    const back = new Set(screen.exits.flatMap(e => Engaged.flight(screen, e.id)?.command ?? []));
    const others = rows.filter(o => !back.has(RunnerOffer.act(o)));
    const stray = others.filter(o => /^(travel:|view:map|follow:)/.test(RunnerOffer.act(o))
      || (/^wait/.test(RunnerOffer.act(o)) && !(threat && RunnerOffer.act(o) === 'wait')));
    const out: Breach[] = stray.map(o => ({ ...at, what: `offered beside ${by}: ${o.label}` }));
    const leaves = [...acts].some(a => /^go\(/.test(a) || (threat && a === 'wait'));
    if (!leaves) { out.push({ ...at, what: `no way to leave ${by}` }); }
    const drawn = this.flat(QuestionMenu.drawn(Glanced.of(s).frame(), 'here', []).choices).filter(c => c.command);
    out.push(...drawn.filter(c => !acts.has(c.command!) && !acts.has(c.id))
      .map(c => ({ ...at, what: `the page draws what the runner does not offer: ${c.label}` })));
    // No row of the place's question does nothing, and an occasion's moves are the four (EngagedRows, OR-6160).
    out.push(...EngagedRows.idle(Glanced.of(s).frame()).map(what => ({ ...at, what })));
    return out;
  }
  // A way out taken while engaged in an occasion: the occasion left, and the company where the way said (OR-6160: the
  // landing gone to from the table had brought the Spectrum to the character's page).
  static left(before: Screen, after: Screen, line: string, where: { walk: string; turn: number }): Breach[] {
    const by = before.warned ? undefined : before.engaged?.id, exit = /"exit:([^"]+)"/.exec(line)?.[1];
    if (!by || !exit) { return []; }
    const at = { ...where, invariant: 'focus' };
    return [...after.engaged?.id === by ? [{ ...at, what: `still engaged in ${by} once gone out` }] : [],
      ...after.place.id !== exit ? [{ ...at, what: `went out of ${by} toward ${exit}, came to ${after.place.id}` }] : []];
  }
  // Each talk drawer as the page draws it, every page of it, held to the focus contract (TalkTruth, OR-212); not
  // while a fight is fought, whose frame is the fight's.
  private static talks(s: PlaySession, asked: Said | { error: string } | undefined,
    where: { walk: string; turn: number }): Breach[] {
    if (asked && 'moment' in asked && asked.moment === 'fight') { return []; }
    return TalkTruth.of(Glanced.of(s).frame()).map(what => ({ ...where, invariant: 'focus', what: `talk: ${what}` }));
  }
  private static flat(cs: Choice[]): Choice[] { return cs.flatMap(c => [c, ...this.flat(c.children ?? [])]); }
  private static count(breaches: Breach[], invariant: string): number {
    return breaches.filter(b => b.invariant === invariant).length;
  }
  static async main(args: string[]): Promise<number> {
    const all: Breach[] = [];
    for (const w of [...walks, ...occasions]) {
      const { breaches, turns, engaged, told } = await this.walk(w);
      all.push(...breaches, ...told);
      console.log(`${w.name}: ${turns} turns, ${engaged} engaged; opportunity ${this.count(breaches, 'opportunity')}, `
        + `undertaking ${this.count(breaches, 'undertaking')}, focus ${this.count(breaches, 'focus')}, `
        + `company ${this.count(breaches, 'company')}, told ${this.count(breaches, 'told')}, `
        + `classified ${this.count(breaches, 'classified')}; the telling's contract: untold ${this.count(told, 'untold')}, `
        + `false ${this.count(told, 'false')}, lie ${this.count(told, 'lie')}`);
    }
    for (const life of lives) {
      const told = await this.lived(life);
      all.push(...told);
      console.log(`${told[0]?.walk ?? life.seed}: the telling's contract: untold ${this.count(told, 'untold')}, `
        + `false ${this.count(told, 'false')}, lie ${this.count(told, 'lie')}`);
    }
    for (const l of this.coverage()) { console.log(l); }
    for (const b of all) { console.log(`  ${b.walk} t${b.turn} ${b.invariant}: ${b.what}`); }
    if (args[0]) { writeFileSync(args[0], JSON.stringify(all, null, 1)); }
    return 0;
  }
}
if (import.meta.main) { process.exit(await ContinuityCensus.main(process.argv.slice(2))); }
