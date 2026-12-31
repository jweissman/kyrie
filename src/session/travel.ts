import type { Campaign } from '../campaign/campaign';
import type { CampaignEvent } from '../record';
import { EntityIndex, LineIndex, ModuleWriter, ObservationText, PutQuestions, type EventLine, type WorldRule }
  from 'kyr-lang';
import { FictionalTime } from '../time';
import { PlayerFrame } from '../presentation/player-frame';
import type { Leg } from '../presentation/itinerary';
import { JourneyLaid } from '../presentation/journey-laid';
import { KnownWays } from '../presentation/known-ways';
import { Lights, Processes, Ways } from '../process';
import { Overland } from '../presentation/overland';
import { RuleWords } from '../narrative/rule-words';
import { ArrivalAttention, type Attention, type AttentionReason } from '../presentation/arrival-attention';
import { ActionFeedbackView } from '../presentation/action-feedback';
import { LightOnTheWay } from './light-on-the-way';
import { SeenPerceptions } from './seen-perceptions';
import { StoryBegun } from './story-begun';
import { ToldConsequences } from '../presentation/told-consequences';
import { TaughtInPassing } from '../presentation/taught-in-passing';

// A journey made: each leg as it was done (its command and what came of it), and why it stopped where it did.
// passed: what came on a leg that asked nothing of the player and so did not stop it, in the words a stop would
// have said. told: what the leg brought, one line each, in order (a light run out, words said in passing, water gone
// round); own, where the leg's own telling tells it.
// to: where it was bound, come to or not. by: the rule whose words stopped it on that leg (Attention.by).
export interface Journeyed {
  to: string;
  legs: { command: string; said: string; event: CampaignEvent; passed?: string; told?: Brought[];
    by?: string }[];
  arrived: boolean; stopped?: string;
}
// at: where on the way the world's words were said, for a telling of a leg passed (GR-07).
// kept: what the leg did to the company (a light burnt out, a ration eaten), said whatever the room.
// taught: what words that taught the company something were made from, said whatever the room (TaughtInPassing).
// consequences: what of the leg's the line tells, so that no toast says it again (Toasts).
export interface Brought { text: string; own?: true; at?: string; kept?: true; taught?: string;
  consequences?: CampaignEvent['consequences'] }
// How the company stands before a leg and after it: its hurts, and whether it is weary, hungry or out at night.
// unlit: under the ground with no light to see by (benighted), where what lies in wait is not seen. asked: who of
// those who go with it has asked something of it (Processes.askers); again: who has asked it again, and will not wait
// much longer (Processes.insisting).
export interface Condition { hp: number; weary: boolean; hungry: boolean; dark: boolean; unlit: boolean;
  asked: readonly string[]; again: readonly string[] }
// What a journey does to the campaign: one ordinary command at a time, as the page would do it.
export interface Traveller {
  // id: the act the way's row is of, as the row it was chosen from has it, so that it is not looked for again; to:
  // where the leg goes, the one hex it may come into (Given.movement).
  campaign: Campaign; perform(command: string, said: string, id: string, to: string): Promise<CampaignEvent>;
}

// Travel along known ways: going somewhere the company knows how to reach without choosing every leg of it. The way
// is planned over the ways the company knows (those it has walked from, been told of, or, with wayfinding, knows of
// the country itself), and made one leg at a time, each leg the ordinary command the page offers for it, so time,
// weather, hazards and what is met on the way all happen as they would. It stops for anything that wants a decision:
// a fight, something dangerous where it arrives, a way that will not let it by, a hurt, nightfall, weariness or
// hunger, or something staged where it comes; and when it has arrived.
export class Travel {
  // Makes the journey, leg by leg, and stops where something wants the player.
  // The way laid when it sets out is the way it goes, as the map drew it: laid again only where its legs run out short
  // of the place (toward one only heard of, to the edge of its country), and where what lies ahead is seen to be
  // otherwise than it was reckoned (water where open country was reckoned: see Overland), which stops it, saying so.
  // Laid again at every leg, the way had wandered between ways as quick, other than the way drawn (OR-35).
  // The campaigns on a journey now, leg by leg (what is due is not taken up within one: PlaySession.dueFirst).
  private static readonly going = new WeakSet<object>();
  static journeying(campaign: object): boolean { return this.going.has(campaign); }
  static async go(t: Traveller, destination: string): Promise<Journeyed> {
    this.going.add(t.campaign);
    try { return await this.went(t, destination); } finally { this.going.delete(t.campaign); }
  }
  private static async went(t: Traveller, destination: string): Promise<Journeyed> {
    const done: Journeyed = { to: destination, legs: [], arrived: false };
    let legs: Leg[] = [];
    for (let guard = 0; guard < 120; guard++) {
      const plan = legs.length ? undefined : JourneyLaid.of(t, destination);
      if (!legs.length && !plan?.legs.length) {
        done.arrived = this.at(t.campaign, destination);
        // Toward a place whose way is not known, as far as the edge of the country it is said to lie in.
        const name = this.named(t.campaign, destination);
        if (!done.arrived) { done.stopped = `You know no way ${name ? `on to ${name}` : 'there'}`; }
        break;
      }
      if (plan) { legs = [...plan.legs]; }
      const lit = Lights.burning(t.campaign), leg = legs.shift()!;
      let why = await this.step(t, { ...leg, inward: this.under(t.campaign, destination) }, done);
      if (lit && !this.at(t.campaign, destination, 'comeTo')) { why = await this.relit(t, leg.to, { why, done }); }
      if (this.at(t.campaign, destination, 'comeTo')) { done.arrived = true; break; }
      if (why) { done.stopped = why; break; }
      // Water seen across the way ahead: where a way round is known, it is taken, said in passing on the leg; only
      // where none is known does the journey stop (the owner's trust contracts, G: six of seven stops left on 6–8 hex
      // journeys were the way going round water, nothing for the player to decide).
      if (legs.some(l => Overland.found(t.campaign, l))) {
        const round = JourneyLaid.of(t, destination)?.legs.length;
        if (!round) { done.stopped = this.unforeseen; break; }
        const last = done.legs.at(-1);
        if (last) {
          last.passed = 'Water lies across the way ahead: the way on goes round it';
          last.told = [...last.told ?? [], { text: 'Water lies across the way ahead. The way goes round it.' }];
        }
        legs = [];
      }
    }
    return done;
  }
  // The light it went by gone out on the leg, somewhere dark, the next is lit from what it carries and the journey goes
  // on (LightOnTheWay): told as the leg's, unless something else has stopped it there, or comes of the lighting.
  private static async relit(t: Traveller, here: string, { why, done }: { why: string | undefined; done: Journeyed }):
    Promise<string | undefined> {
    if (why && why !== this.lightless || Lights.burning(t.campaign) || !this.unlit(t.campaign)) {
      return why;
    }
    const next = LightOnTheWay.next(t.campaign);
    if (!next) { return why; }
    const before = this.condition(t.campaign), { command, said } = next;
    const event = await t.perform(command, said, next.act, here);
    const made = { command, said, event, told: LightOnTheWay.told(event) };
    done.legs.push(made);
    return this.interrupted(t.campaign, event, before, { leg: { to: here, way: '' }, made });
  }
  private static readonly lightless = 'It is dark here, and no light burns';
  // One leg, as the page would take it: why the journey stops there, if it does.
  // Its way, and whether the company is held where it lies, are all a leg asks of what is on offer: those two alone are
  // grounded and worded, not the whole frame (which had been built on every leg only to find the way in it).
  private static readonly ways: ReadonlySet<string> = new Set(['go', 'lie_still']);
  // inward: the journey goes down under the ground (see unlit).
  private static async step(t: Traveller, leg: Leg & { inward: boolean }, done: Journeyed):
    Promise<string | undefined> {
    const offered = PlayerFrame.only(t.campaign, this.ways);
    const choice = offered.find(({ action }) => action.schema === 'go' && action.bindings?.way === leg.passage
      && action.bindings.destination === leg.to);
    // A company held where it lies (asleep, stunned) goes nowhere until it can: the map had set out from beside a
    // trap and come back to where the company lay, saying that the way would not let it by (the owner, 11 November).
    if (offered.some(c => c.choice.id === 'lie_still')) { return 'You cannot move until what holds you passes'; }
    if (!choice) { return this.barred(t.campaign, leg); }
    // A way that goes one way only is the player's to take, asked about, not the journey's (PT-17).
    if (Ways.single(t.campaign.world, leg)) { return `There is no coming back by ${leg.way}`; }
    // So is a way whose mouth shows that something lies in wait in there, as the page marks it (Ways.lurking):
    // the careful walks had died on a deep site's second level by a journey walked past the sign into an ambush
    // (SI-01). The ambush is kept: the way taken by hand still leads into it.
    if (this.lurks(t.campaign, leg)) {
      return `Something lies in wait beyond ${leg.way}`;
    }
    const before = this.condition(t.campaign);
    // The leg is the journey's: it may cross into the next hex, as no command of the page's may (Campaign.bounded).
    const event = await t.campaign.crossing.travelling(leg.to, () => t.perform(choice.choice.id, choice.choice.name,
      choice.action.id, leg.to), done.legs.length > 0);
    const made: Journeyed['legs'][number] = { command: choice.choice.id, said: choice.choice.name, event,
      ...this.brought(t.campaign, event, leg.to) };
    done.legs.push(made);
    return this.interrupted(t.campaign, event, before, { leg, made });
  }
  // What a journey's legs brought, for a telling of its last leg alone (the runner's, the terminal's): every leg's,
  // but what the last one's own telling tells. A Light run out on the second of three legs had been told nowhere
  // (cold play 5's 19, CL-38), nor the pedlar seen far off on a fourth (TR-01).
  // What the world said on a leg passed is said with where it was said: Gatesend's thanks, told as the journey ended on
  // the Reedbridge road, had read as if said there (GR-07, S3-0's warrior step 50).
  static way(done: Journeyed): NonNullable<CampaignEvent['way']> {
    return done.legs.flatMap((l, i) => i < done.legs.length - 1 ? this.said(l.told ?? [])
      : this.found(l).map(text => ({ text })));
  }
  // Of it, what a leg taught, for the page, which keeps the rest with each leg (Frame.travel).
  static taught(campaign: Campaign, event: CampaignEvent, to: string): NonNullable<CampaignEvent['way']> {
    const at = this.named(campaign, to);
    return this.said(TaughtInPassing.of(campaign, event)
      .map(l => ({ text: l.text, taught: l.source, ...at ? { at } : {} })));
  }
  private static said(told: readonly Brought[]): NonNullable<CampaignEvent['way']> {
    return told.map((b, n) => ({ text: b.at && b.at !== told[n - 1]?.at ? this.placed(b.at, b.text) : b.text,
      ...b.kept ? { kept: true as const } : {}, ...b.taught ? { taught: b.taught } : {},
      ...b.consequences ? { consequences: b.consequences } : {} }));
  }
  // Why a journey stopped, for the line that says it (Glance.came), with the rule whose words those were.
  static why(done: Journeyed): { stopped?: string; by?: string } {
    const by = done.legs.at(-1)?.by;
    return { ...done.stopped ? { stopped: done.stopped } : {}, ...by ? { by } : {} };
  }
  // What a leg brought that its own telling does not tell (water gone round): for a telling of every leg's own.
  static found(leg: Journeyed['legs'][number]): string[] { return (leg.told ?? []).filter(b => !b.own).map(b => b.text); }
  // Where, and what, as one sentence, and where once for all that was said there: "At the landing: Caelynn calls you
  // over. At the landing: ‘…’" had been a log read aloud (OR-11198). Words that name the place say it themselves.
  private static placed(at: string, text: string): string {
    if (text.toLowerCase().includes(at.toLowerCase())) { return text; }
    return `At ${at}, ${/^(?:An?|The|You|Your|It|There|In|On) /.test(text) ? text.charAt(0).toLowerCase() + text.slice(1) : text}`;
  }
  // What a leg's own telling tells that it brought: what ran out on it, then the world's words said on it, then what
  // the engine tells of it (a ration eaten, hunger or weariness come on, a condition gone: ToldConsequences and its
  // lasting), never an update of the log's. A journey told by its last leg alone had eaten two rations of three
  // without a word.
  private static brought(campaign: Campaign, event: CampaignEvent, to: string): { told?: Brought[] } {
    const at = this.named(campaign, to), where = { own: true as const, ...at ? { at } : {} };
    const lessons = TaughtInPassing.of(campaign, event), taught = new Set(lessons.map(l => l.source));
    const words = RuleWords.said(event).map(p => ({ p, source: `rule:${p.id.split('@')[0]!}` }))
      .map(({ p, source }) => ({ text: p.text, ...where, ...taught.has(source) ? { taught: source } : {} }));
    const ended = ToldConsequences.owed(event).filter(c => c.kind === 'condition' && !c.gained);
    const told = [...ActionFeedbackView.lapses(campaign, event)
      .map(text => ({ text, own: true as const, kept: true as const, consequences: ended })),
      ...words, ...lessons.filter(l => !l.source.startsWith('rule:'))
        .map(l => ({ text: l.text, ...where, taught: l.source })),
      ...[...ToldConsequences.of(campaign, event), ...ToldConsequences.lasting(campaign, event)]
        .filter(l => !('update' in l && l.update))
        .map(l => ({ text: l.text, own: true as const, kept: true as const,
          consequences: 'told' in l ? l.told : l.consequences ?? [] }))];
    return told.length ? { told } : {};
  }
  // Water seen across the way ahead, where open country had been reckoned, and no way round it known.
  private static readonly unforeseen = 'Water lies across the way ahead, and you know no way round it';
  // Why a leg cannot simply be taken, in the words of what stands in the way: the river in spate, a rope wanted, a
  // watcher. Before, a ford in spate was said only to "not let you by" (mere, in a newcomer's night).
  private static barred(campaign: Campaign, leg: Leg): string {
    const entities = EntityIndex.of(campaign.module.entities).byId;
    const way = new Ways(campaign.world, campaign.playerActor!, entities).ways(leg.from)
      .find(w => w.passage === leg.passage && w.to === leg.to);
    return way?.reason ? way.reason.replace(/\.$/, '') : `${leg.way} will not let you by from here`;
  }
  // A place set out for, as the company knows it; nothing, where it is no place of the world (the map's sea had been
  // "region__t177": the navigation review).
  static named(campaign: Campaign, destination: string): string | undefined {
    return EntityIndex.of(campaign.module.entities).byId.has(destination)
      ? ObservationText.label(campaign.world, destination) : undefined;
  }
  // by: as a journey ends (KnownWays.comeTo), or, where no way goes further in, anywhere within it.
  private static at(campaign: Campaign, destination: string, by: 'comeTo' | 'within' = 'within'): boolean {
    const here = campaign.world.one('at', campaign.playerActor!);
    return !!here && KnownWays[by](EntityIndex.of(campaign.module.entities).byId, here, destination);
  }
  // How the company stands before a leg: its hurts, and whether it is weary, hungry or out at night.
  static condition(campaign: Campaign): Condition {
    const actor = campaign.playerActor!, world = campaign.world, ids = campaign.readout.partyIds;
    return { hp: campaign.readout.creatures.filter(c => ids.includes(c.id)).reduce((s, c) => s + c.state.hp, 0),
      weary: world.relates('weary') && world.test(ModuleWriter.call('weary', actor)),
      hungry: world.relates('hungry') && world.test(ModuleWriter.call('hungry', actor)),
      dark: this.dark(campaign), unlit: this.unlit(campaign),
      asked: Processes.askers(campaign), again: Processes.insisting(campaign) };
  }
  // Whether the company is under the ground with nothing to see by: a journey down a way made sure (Descents) had
  // walked on from the daylit forecourt into the dark of the passage-grave, past what a light would have shown.
  private static unlit(campaign: Campaign): boolean {
    const world = campaign.world, here = world.one('at', campaign.playerActor!);
    return !!here && this.under(campaign, here) && world.declares('benighted') && world.test(ModuleWriter.call('benighted', campaign.playerActor!));
  }
  private static under(campaign: Campaign, place: string): boolean {
    return EntityIndex.of(campaign.module.entities).byId.get(place)?.space?.shelter === 'underground';
  }
  // Whether it is night, as the world has it (its dark, at the hours the campaign keeps), else by the world's clock:
  // a journey had stopped for night at eight while the world stayed light until nine, and walked on into A Winter in
  // Carth's dark from five (the navigation review).
  static dark(campaign: Campaign): boolean {
    const world = campaign.world;
    return world.relates('dark') ? world.test(ModuleWriter.call('dark')) : FictionalTime.dark(campaign.readout.elapsed);
  }
  // Danger is someone here who could be fought and does not tolerate the company: hobs parleyed with stopped every
  // journey past them (the play-structure investigation's PT-16). Not a beast at home with no temper to meet a company
  // with, or one only to slip away from it (temper_wary, temper_tame), or one of the wild that comes on only where the
  // company stays (temper_defensive: "will let you pass, but no nearer", which had stopped the journey it let by, a
  // lantern-neck in open fields): the country's animals "let the company be"
  // (data/generation/wild/animals.kyrt), and a monkey, a fox, a hedgehog, a curlew and an otter had each stopped a
  // journey as "There is danger here", nothing to be done but go on (the owner's trust contracts, G).
  // Those who could be fought here: the attack rows alone, not the whole frame.
  private static readonly fights: ReadonlySet<string> = new Set(['attack']);
  private static groups(campaign: Campaign): string[] {
    return PlayerFrame.only(campaign, this.fights).filter(c => c.action.schema === 'attack')
      .map(c => c.action.bindings?.opponent ?? '');
  }
  private static hostile(campaign: Campaign, g: string): boolean {
    const world = campaign.world, tolerates = world.relates('tolerates');
    return !(tolerates && world.test(ModuleWriter.call('tolerates', g, campaign.playerActor!))) && !this.lets(world, g);
  }
  private static readonly passing: ReadonlySet<string> = new Set(['temper_wary', 'temper_tame', 'temper_defensive']);
  private static lets(world: Campaign['world'], group: string): boolean {
    return world.relates('lair') && world.related('lair', group).length > 0 && world.relates('temperament')
      && world.related('temperament', group).every(r => this.passing.has(r.args[1]!));
  }
  // Whether the company saw something here it had not seen before: a drover's cattle at a ford stopped one journey four
  // times, the last after the cattle had gone.
  // Seen in another event of the log: counted as the log grows (SeenPerceptions), the leg's own among them (OR-1361:
  // every event of the log had been read again on every leg; OWN-27: its own counted as another's, nothing staged ever
  // stopped a journey).
  private static fresh(campaign: Campaign, event: CampaignEvent): boolean {
    const seen = SeenPerceptions.of(campaign);
    return (event.perceptions ?? []).some(p => p.kind !== 'discovery' && (seen.get(p.id) ?? 0) < 2);
  }
  // Whether something said is said by those who go with the company (speakers), or is a trouble somebody
  // brings up as the company goes by (bonds.kyr's bringingUp, OR-11113): told on the leg and kept in the Notes, to be
  // taken up at the journey's end. Finnan's journey to the waterside had stopped on the green to be called to.
  private static aside(campaign: Campaign, said: { id: string; lines?: readonly EventLine[] }): boolean {
    // Words said by whoever the rule's condition found (?who) are kept by the rule and them: "mill_said@tulan".
    const rule = LineIndex.of(campaign.module.rules).get(said.id.split('@')[0]!);
    if (rule && this.bringsUp(rule)) { return true; }
    const by = this.speakers(rule, said.lines), world = campaign.world, company = campaign.playerActor!;
    return by.length > 0 && by.every(who => !!who && ['travelsWith', 'following']
      .some(n => world.relates(n) && world.test(ModuleWriter.call(n, who, company))));
  }
  // Whose words they are: the one the rule is an Event near, else whoever says each part (said by), a part told and
  // said by no one its own. "'Take me to Aiden's,' says Godwin Sallow", led home by the company, had stopped it on the
  // green a step from Aiden's door (OR-13389). Of one that puts a question to the player, nobody: it is answered.
  private static speakers(rule: WorldRule | undefined, lines: readonly EventLine[] = []): (string | undefined)[] {
    return rule?.anchor === 'near' ? [rule.place]
      : rule?.effects.some(e => e.call.name === PutQuestions.relation) ? [] : lines.map(l => l.by);
  }
  private static bringsUp(rule: WorldRule): boolean {
    let reads = false;
    ModuleWriter.conditionCalls(rule.when, c => { reads ||= c.name === 'bringingUp'; return c; });
    return reads || rule.effects.some(e => e.call.name === 'bringingUp');
  }
  // What was said, as the stop says it: the words spoken where it begins with them, else its first sentence.
  private static gist(said: string): string {
    return /^['‘](.+?)[,.!?]?['’](?:\s|$)/.exec(said)?.[1] ?? /^[^.!?]*/.exec(said)![0];
  }
  // Whether the way a leg takes is marked as the page marks it, something lying in wait where it leads (ExitRow lurks,
  // by the same reading: Ways.lurking), read from the world, never from a page built for it.
  private static lurks(campaign: Campaign, leg: Leg): boolean {
    return Ways.lurking(campaign.world, campaign.playerActor!, leg.from, leg.to);
  }
  // Why a journey stops after a leg, if it does: in the words the page will show under where it stopped; and what came
  // on the leg and asked nothing, kept as passed on it and told with it.
  private static interrupted(campaign: Campaign, event: CampaignEvent, before: Condition,
    { leg, made }: { leg: Pick<Leg, 'to' | 'way'> & { inward?: boolean }; made: Journeyed['legs'][number] }): string | undefined {
    const attention = this.attention(campaign, event, before, leg);
    if (attention.passed) { made.passed = attention.passed; }
    if (attention.by) { made.by = attention.by; }
    return attention.requiresDecision ? attention.stop : undefined;
  }
  // The engine's account of attention where a leg comes (see ArrivalAttention): why the player is needed there, if
  // they are, read from the leg's event, the company's condition and the frame's rows, never from a page built for it.
  // What is said or going on where a leg comes stops it only where something there asks of the player
  // (ArrivalAttention.asks); else it is passed, and the journey goes on (the owner's trust contracts, G: a pedlar's
  // wave and a hayward's word had stopped journeys every few legs, nothing to be done but go on). Until 25 November a
  // leg with something said built the whole screen and the narrator's leaf to ask its glance (Travel.weighty).
  static attention(campaign: Campaign, event: CampaignEvent, before: Condition,
    leg: Pick<Leg, 'to' | 'way'> & { inward?: boolean }): Attention {
    const now = this.condition(campaign), here = campaign.world.one('at', campaign.playerActor!);
    // Set upon is a fight fought, not anything in the fight's log (a light going out stopped a journey for nothing).
    if (event.prelude || event.combat.some(e => e.type === 'end')) { return this.stops('set-upon', 'You were set upon on the way'); }
    if (event.result === 'failure' || here !== leg.to) { return this.stops('barred', `You did not get by ${leg.way}`); }
    if (now.hp < before.hp) { return this.stops('hurt', 'Someone was hurt on the way'); }
    // Somebody of the company asking something of it on the leg: Giles had asked for an hour in the bone-house, on the
    // way out, and the journey went on to the church without a word of it (OR-13341).
    const asking = this.asking(campaign, now, before);
    if (asking) { return this.stops('answer', asking); }
    // A story begun to its face is taken up or gone by on a page, never by the journey (OR-13852).
    const story = StoryBegun.among(campaign, event, RuleWords.said(event).filter(p => !this.aside(campaign, p)));
    if (story) {
      return { requiresDecision: true, reasons: ['said', 'story'], stop: this.gist(story.text), by: `rule:${story.id.split('@')[0]!}` };
    }
    const heard = this.heard(campaign, event, here), asks = heard.why ? ArrivalAttention.asks(campaign) : [];
    const groups = this.groups(campaign), hostile = groups.some(g => this.hostile(campaign, g));
    const reasons: AttentionReason[] = [...heard.reasons, ...asks,
      ...hostile ? ['hostile' as const] : groups.length ? ['tolerated' as const] : []];
    if (heard.why && asks.length) {
      return { requiresDecision: true, reasons, stop: heard.why, ...heard.by ? { by: heard.by } : {} };
    }
    if (hostile) { return { requiresDecision: true, reasons, stop: 'There is danger here' }; }
    const passed = heard.why ? { passed: heard.why } : {}, after = this.after(now, before, !!leg.inward);
    return after ? { requiresDecision: true, reasons: [...reasons, after.reason], stop: after.stop, ...passed }
      : { requiresDecision: false, reasons, ...passed };
  }
  private static asking(campaign: Campaign, now: Condition, before: Condition): string | undefined {
    const again = now.again.find(w => !before.again.includes(w));
    const who = again ?? now.asked.find(w => !before.asked.includes(w));
    return who && `${this.named(campaign, who) ?? 'Somebody with you'} ${again ? 'asks you again' : 'asks something of you'}`;
  }
  private static stops(reason: AttentionReason, stop: string): Attention {
    return { requiresDecision: true, reasons: [reason], stop };
  }
  // Night, weariness or hunger come on with the leg.
  // And, on a journey going down, the dark with no light burning (see unlit); a way out walked on in the dark is not
  // stopped by it.
  private static after(now: Condition, before: Condition, inward: boolean):
    { reason: AttentionReason; stop: string } | undefined {
    if (now.dark && !before.dark) { return { reason: 'dark', stop: 'Night has come on' }; }
    if (inward && now.unlit && !before.unlit) { return { reason: 'dark', stop: this.lightless }; }
    if (now.weary && !before.weary) { return { reason: 'weary', stop: 'You are weary' }; }
    if (now.hungry && !before.hungry) { return { reason: 'hungry', stop: 'You are hungry' }; }
    return undefined;
  }
  // Something said to the company where it comes, by what is going on there: a toll asked at a bar across the road
  // (mere's newcomer walked on past it, and so ran the lord's toll, having been told only "There is danger here").
  // A word from whoever goes with the company (a fellow's remark on coming to a fold) does not stop it: play 11's
  // journey stopped at a shieling for "'Summer huts,' says Taklinn", and said so as "Summer huts,’ says Taklinn".
  // Not what the world says that was held back as told lately (see RuleWords).
  private static heard(campaign: Campaign, event: CampaignEvent, here: string | undefined):
    { why?: string; by?: string; reasons: AttentionReason[] } {
    const all = RuleWords.said(event), first = all.find(p => !this.aside(campaign, p)), said = first?.text;
    const at = campaign.world.relates('staged') && campaign.world.related('staged').some(r => r.args[0] === here);
    const staged = at && this.fresh(campaign, event);
    const reasons: AttentionReason[] = [...said ? ['said' as const] : [],
      ...all.some(p => this.aside(campaign, p)) ? ['aside' as const] : [],
      ...staged ? ['staged' as const] : at ? ['seen' as const] : []];
    const why = said ? this.gist(said) || 'Something is said to you here'
      : staged ? 'Something is going on here' : undefined;
    return { ...why ? { why } : {}, ...said ? { by: `rule:${first!.id.split('@')[0]!}` } : {}, reasons };
  }
  // Whether where a leg has come asks anything of the player (ArrivalAttention.asks).
  static weighty(campaign: Campaign): boolean { return ArrivalAttention.asks(campaign).length > 0; }
}
