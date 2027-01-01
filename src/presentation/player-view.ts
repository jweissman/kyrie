import { Alternatives } from './alternatives';
import { CommandRefused } from '../campaign/command-refused'; import { Cast } from '../campaign/cast';
import type { Names } from './known-names';
import { PresentedNames } from './presented-names';
import { ReadoutReads } from '../campaign/readout-reads';
import { Crossing } from '../campaign/crossing';
import { SpellActs } from '../record';
import { Ways } from '../process';
import { OwnWords } from './own-words';
import { type Operator, Spatial, type Call, type Entity, type MovementMode, ModuleWriter, World, ObservationText,
  EntityIndex, KyrObservations, WorldReads, Delta, type Objective } from 'kyr-lang';
import type { Creature } from '../creature';
import type { CampaignView } from '../campaign-view';
import { ActionPresentation, type PublicChoice } from './action-presentation';
import { PlayCensus } from './play-census';
import { AimWords } from './aim-words';
import { Agency } from '../campaign/agency';
import { ActionTime } from '../time';
import { ChoiceWording } from './choice-wording';
import { Masked, type Unnamed } from './masked'; import { RowPerson } from './row-person';
import { ActIndex } from './act-index'; import { CampaignReading } from './campaign-reading';
import { Frozen } from '../frozen'; import { Costs } from '../costs'; import { Chronicle } from './chronicle';
import { CompanyKnowledge } from './company-knowledge';
import { CompanyMap } from './company-map'; import { Undertakings } from './undertakings';
import { ChoiceIds } from './choice-ids';
import { PlayerFrame, type FrameRows } from './player-frame';
import { PlayerRevision, type SessionHolder } from './player-revision';
import { Presence } from './presence';
import { PerceivedParts } from './perceived-parts';

export interface SpatialScene {
  ancestry: { id: string; name: string; kind: string }[];
  exits: { id: string; destination: string; name: string; mode: MovementMode; available: boolean;
    reason?: string; command?: string; barrier?: string }[];
  enteredFrom?: { id: string; name: string; mode: MovementMode };
}
// What kind of place it is (a room, a settlement, wild country); and the zone it is in, which no module now says.
export interface SceneMetadata { kind?: string; zone?: string }
export type ChoiceRows = ReadonlyArray<Readonly<ReturnType<typeof ActionPresentation.choices>[number]>>;
export interface PartyMember {
  // holds: the level they hold, where the dead have taken from it, and level is the one they stand at (LevelDrain).
  id: string; name: string; raceId: string; classId?: string; level: number; holds?: number; hp: number; maxHp: number;
  mana: number; maxMana: number; slots?: number[]; maxSlots?: number[]; gold: number; experience: number;
  prepared?: string[][]; ready?: string[][];
  conditions: string[];
  // Watches left on conditions that run on the world's clock (a torch burning down).
  lasting?: Record<string, number>;
  abilities?: string[]; attributes?: Record<string, number>; backgroundId?: string;
}
export interface PresentEntity {
  // role: who they are, where their name says it with them (Entity.role).
  id: string; name: string; type: string; role?: string;
  members?: { name: string; raceId: string; classId?: string; level: number; hp: number; maxHp: number;
    backgroundId?: string; professionId?: string; variations?: readonly string[] }[];
  state?: 'dead' | 'incapacitated'; intact?: boolean; activity?: string; condition?: string;
  // The container it is seen in, and whether it lies on it (a shelf, a surface) rather than in it.
  within?: string; on?: true;
}
export interface PlayerSnapshot {
  spatial?: SpatialScene;
  actor: string; title: string; situations: { name: string; description: string }[];
  elapsed: number; running: boolean; location?: { id: string; name: string } & SceneMetadata;
  // Minutes past the watch (fewer than ten).
  minutes?: number;
  // about: whom or what it is of; sign: written as a sign of it (`as sign`).
  observations: { id: string; text: string; sure?: true; about?: string; sign?: true }[];
  present: PresentEntity[]; party: PartyMember[];
  resources?: { id: string; name: string; amount: number }[];
  items?: { id: string; name: string; description: string; owner: string;
    equipped: boolean; slot?: string; effects: string[] }[];
  holdings: { text: string; value: number }[]; facts: string[];
  // What the company knows, and how: seen with its own eyes, done by it, found in a source, or heard from someone; and
  // when.
  knowledge: { id: string; text: string; source?: 'seen' | 'did' | 'found' | 'heard' | 'read'; from?: string; at?: number;
    // Where the company was, for what was seen there, or overheard, and given it by nobody.
    where?: string;
    // Heard from someone, and since seen or found for itself: a report borne out.
    confirmed?: true;
    // Heard from someone or read, and told against by something else it knows.
    mistaken?: true;
    // Taught by a sight of the view (its observation's view sight): it says itself where the place lies and how far.
    placed?: true }[];
  assumptions: { id: string; text: string }[];
  deadlines: { situation: string; pressure: string; at: number; passed: boolean }[];
  capabilities?: { name: string; providers: string[] }[];
  choices: PublicChoice[];
  // The aims held, and the one followed (see Undertakings), by its id.
  objectives?: { id: string; text: string }[]; followed?: string | undefined;
  map: {
    places: ({ id: string; name: string; visited: boolean } & SceneMetadata)[];
    links: { from: string; to: string; status?: string }[];
  };
}
export interface ChronicleEntry { at: number; kind: 'player' | 'npc' | 'world' | 'observation' | 'discovery' | 'event'; text: string; detail: string[] }
// What the company perceives of one world, kept with what it was worked out of (see PlayerView.observe).
interface Observed { snapshot?: PlayerSnapshot }

// Player-safe projection of an omniscient campaign. Kyr has no declared observability, so this applies one
// conservative, documented locality policy: the player actor's own facts, its location, co-located entities,
// legal commands, its own declared effects and combats, NPC actions at its location, and public deadlines.
export class PlayerView {
  private static readonly ownHidden = ['at', 'distinct', 'within', 'knows', 'assumesFalse', 'mayExamine', 'operates', 'able', 'unladen', 'capable'];
  static readonly darkness = Presence.darkness;
  static supported(campaign: CampaignView): boolean { return campaign.persistent && !!campaign.playerActor; }
  private static actor(campaign: CampaignView): string {
    if (!this.supported(campaign)) { throw new Error('No player view for this campaign'); }
    return campaign.playerActor!;
  }
  private static labels(campaign: CampaignView): Names {
    return new PresentedNames(ObservationText.presented(campaign.world));
  }
  private static test(world: World, name: string, ...args: string[]): boolean {
    return world.relates(name) && world.test(ModuleWriter.call(name, ...args));
  }
  // Rows reuse their WorldReads only while those reads hold; readout-dependent rows stay within a player revision.
  static choices(campaign: CampaignView): ReturnType<typeof PlayerView.list> {
    return Costs.time('rows asked', () => this.frameRows(campaign)
      .map(row => ({ ...row, choice: { ...row.choice } })));
  }
  // The session whose view of a campaign its player's revision reads (PlayerRevision.attend), registered by the session
  // through the projection it reads already.
  static attend(campaign: CampaignView, holder: SessionHolder): void { PlayerRevision.attend(campaign, holder); }
  // Those of a campaign read as if another aim were followed are its own: what is on offer turns on no aim (OR-13587).
  static frameRows(campaign: CampaignView): ChoiceRows {
    const under = Undertakings.under(campaign);
    if (under) { return this.frameRows(under); }
    const revision = PlayerRevision.of(campaign);
    return revision.reading('frameRows', () => campaign.within(() => campaign.readWorld(revision.offered, () => {
      const rows = Costs.time('rows', () => this.list(campaign, revision.offered));
      for (const row of rows) { Object.freeze(row.choice); Object.freeze(row); }
      return Object.freeze(rows);
    }, { keep: PlayerRevision.keeping, scope: campaign }) as ChoiceRows));
  }
  // Actions as the page offers them: what the company sees, named as it would name them, worded, alike ones as one
  // (also what the company could do with more coin: CoinReading).
  static offer(campaign: CampaignView, offered: readonly Operator[]) { return this.list(campaign, offered); }
  // The rows of these schemas alone, as the frame holds them, the rest of what is on offer not grounded nor worded:
  // a journey's leg wants only its way, and whether anyone here would fight (test/small/rows-of-schemas holds them to
  // the frame's). Not an ask: whether one is asked turns on everyone else on offer (OwnWords.unasked).
  static only(campaign: CampaignView, schemas: ReadonlySet<string>): ReturnType<typeof PlayerView.list> {
    if (schemas.has('ask')) { throw new Error('An ask is worded by all that is on offer'); }
    if (!campaign.running) { return []; }
    const world = campaign.world, actor = campaign.playerActor;
    const at = { module: campaign.module, world, ...actor ? { playerActor: actor } : {} };
    return campaign.within(() => this.list(campaign, campaign.operators.applicable(world, actor, new Set(schemas))
      .filter(action => !Crossing.carried(at, action))));
  }
  // The rows of these schemas alone, as the frame holds them, grounded through the line the frame's are
  // (Campaign.offeredOf), so that the frame asked after shares their grounding (OR-5412). An ask only with every act
  // its informants speak, which word it (OwnWords.unasked: AttentionReads.worded).
  static some(campaign: CampaignView, schemas: ReadonlySet<string>): ReturnType<typeof PlayerView.list> {
    if (!campaign.running) { return []; }
    return campaign.within(() => this.list(campaign, campaign.offeredOf(schemas) ?? []));
  }
  static list(campaign: CampaignView, offered: readonly Operator[]) {
    const world = campaign.world, unnamed = Masked.unnamed(world), actor = campaign.playerActor ?? '';
    const here = ChoiceWording.here(campaign), who = CampaignReading.player(campaign);
    // Nothing can be done to someone the company does not see.
    const once = SpellActs.once(offered);
    const seen = world.module.seen ? once.filter(a => this.sees(world, actor, a)) : once;
    const visible = OwnWords.unasked(world.module, this.awaited(world, actor, seen));
    // A row whose wording throws is dropped and counted, the rest drawn (the soft prune: PlayCensus.row).
    const rows = ActionPresentation.choices(visible, campaign.schemaList).flatMap(row => PlayCensus.row(() => {
      row.choice.time = ActionTime.of(row.action, world);
      // A measure its label says ("Ask {healer} for {service}, {fee(service)} coin") is said by what it is bound to.
      // Choices are grounded with every name; a place the company has not learned is said as it is seen, someone known
      // as something while that holds as that (the Book of Faces' BOF-01: "Talk to Tibb" beside "an old man").
      const yours = who && this.yours(campaign, row.action, who), at = { unnamed, ...here ? { here } : {} };
      row.choice.name = PlayerView.worded(campaign, row.action, row.choice.name, at);
      if (yours !== undefined) {
        row.choice.keyed = row.choice.name;
        row.choice.name = PlayerView.worded(campaign, row.action, yours, at);
      }
      // No row reaches a client with a slot unfilled (OR-9895): one that would is pruned, and counted (PlayCensus.row).
      if (PlayerView.slot.test(row.choice.name)) { throw new Error(`Unfilled slot in a row: ${row.choice.name}`); }
      const fee = ChoiceWording.costs(world, row.action, campaign.playerActor);
      if (fee > 0) { row.choice.fee = fee; }
      if (ChoiceWording.closes(world, campaign.module, row.action)) { row.choice.final = true; }
      const spends = ChoiceWording.spends(world, row.action, fee > 0);
      if (spends) { row.choice.spends = spends; }
      const follows = ChoiceWording.follows(campaign, row.action);
      if (follows) { row.choice.follows = follows; }
      const odds = ChoiceWording.odds(campaign, row.action);
      if (odds) { row.choice.looks = odds; }
      const hand = odds && ChoiceWording.hand(campaign, row.action);
      if (hand) { row.choice.hand = hand; }
      return [row];
    }, 'word', row.action.id) ?? []);
    const deciding = Alternatives.said(rows);
    for (const r of rows) { if (deciding.has(r.choice.id)) { r.choice.decides = true; } }
    // The same thing done with either of two things alike (one torch of three, a candle of the two on the shelf), or by
    // either of two members, is one choice; done to two different things worded alike (a granary plate and a song
    // plate, each drawn with a stylus: The Patient Star's P4, the audit's F7) it is two. Nor is one person asked two
    // things in the same words (two watchtowers on one country's heights, and Tolman to be asked about "the towers on
    // the heights" twice over): the second is there to ask once the first is.
    const said = new Set<string>();
    return rows.filter(row => [this.alike(world, row), ...row.action.speaker && !row.action.resolve
      ? [`${row.action.speaker}|${row.choice.name}`] : []].every(key => !said.has(key) && !!said.add(key)));
  }
  // A row's words where the one who plays stands in it (OR-10997), its other places filled as every row's are; and an
  // act's told of once it is done (Toasts), which had said them by name ("… not the lord's (Joan): missed").
  static yours(campaign: CampaignView, action: Operator, who: { you: string; lone: boolean }) {
    const schema = ActIndex.of(campaign.schemaList).get(action.schema);
    const said = schema && RowPerson.said(schema, action, who);
    return said === undefined ? undefined : campaign.operators.reworded(schema!, said, action.bindings!, who.you);
  }
  private static worded(campaign: CampaignView, action: Operator, name: string,
    { unnamed, here }: { unnamed: readonly Unnamed[]; here?: string }): string {
    const { world } = campaign, known = this.measured(world, name, action.bindings);
    return ChoiceWording.word(campaign, action, { name: Masked.choice(world, known, action.bindings, unnamed),
      ...here ? { here } : {} });
  }
  // A measure an act's words say ("Ask {healer} for {service}, {fee(service)} coin"), said by what it is bound to: the
  // one way every row and every telling of an act names it (OR-9895: the story's entry for a healing taken twice had
  // kept "{fee(service)} coin", named by the act's own words where its row was no longer offered).
  static readonly slot = /\{[A-Za-z_][\w.]*(?:\([^)]*\))?\}/;
  static measured(world: World, name: string, bindings: Record<string, string> | undefined): string {
    return /\{[^}]*\(/.test(name) ? ObservationText.render(name, world, false, bindings ?? {}) : name;
  }
  private static alike(world: World, row: { action: Operator; choice: { name: string; keyed?: string } }): string {
    const types = EntityIndex.of(world.module.entities).byId;
    const what = Object.entries(row.action.bindings ?? {}).filter(([, v]) => types.get(v)?.type !== 'member')
      .map(([k, v]) => `${k}=${world.one('itemKind', v) ?? v}`);
    return `${row.action.schema}|${row.choice.keyed ?? row.choice.name}|${what.join(',')}`;
  }
  // Nor is the dark waited for by whoever stands in it already (a lightless cellar at noon: "The light goes. It is
  // dark."). The page alone had left that row out, and the terminal and the runner offered it (OR-11685).
  private static awaited(world: World, actor: string, offered: readonly Operator[]): readonly Operator[] {
    const dusk = offered.some(a => a.schema === 'wait_for_dark') && Ways.dark(world, actor);
    return dusk ? offered.filter(a => a.schema !== 'wait_for_dark') : offered;
  }
  private static sees(world: World, actor: string, action: Operator): boolean {
    const seen = world.module.seen ?? {};
    return [...Object.values(action.bindings ?? {}), ...action.speaker ? [action.speaker] : []]
      .every(id => !seen[id] || KyrObservations.noticed(world, id, actor));
  }
  // The places whose names the company has not learned, by name, with what they are called until it does.
  // Something said in the words the company had for things before it learned what they are called: what it knew
  // then (the facts it knew, by id) decides, not what it knows now.
  static aliased(world: CampaignView['world'], text: string, knew: Set<string>): string {
    return EntityIndex.of(world.module.entities).aliased.filter(e => !knew.has(e.alias!.until))
      .reduce((t, e) => Masked.said(t, e.name, e.alias!.name), text);
  }
  // A choice the page offers, or any action the rules offer now by its id: the page groups and words what it shows, and
  // an action it folded into another (the same done with either of two alike things) is no less legal for that (the
  // architecture review's H2: a legal action the page folded away could not be done, and a game kept by one build's
  // wording could fail to play again by another's).
  static resolve(campaign: CampaignView, command: string): string {
    // A row's id begins with its schema's: found among that schema's rows, it is found without the rest worded (a
    // journey's leg, its way). Any other is looked for among all the rows, as before.
    const schema = /^([a-z0-9_]+)(?:\(|$)/.exec(command)?.[1];
    const own = schema && schema !== 'ask' && campaign.module.actions.some(a => a.id === schema)
      ? this.only(campaign, new Set([schema])).find(c => c.choice.id === command) : undefined;
    if (own) { return own.action.id; }
    const rows = PlayerFrame.of(campaign).rows;
    // By its id, or by the id an older build kept it by, its place among its siblings in it (ChoiceIds).
    const id = ChoiceIds.resolve(command, rows.map(c => c.choice.id));
    const match = id === undefined ? undefined : rows.find(c => c.choice.id === id);
    if (match) { return match.action.id; }
    if (PlayerRevision.of(campaign).offered.some(a => a.id === command)) { return command; }
    throw Crossing.withheld(campaign, command) ?? CommandRefused.of(campaign, command, 'command');
  }
  private static lasting(statuses: { id: string; remaining: number; waits?: boolean; clock?: string }[]):
    { lasting?: Record<string, number> } {
    const timed = statuses.filter(s => s.clock === 'world-time' && s.remaining > 0);
    return timed.length ? { lasting: Object.fromEntries(timed.map(s => [s.id, s.remaining + Number(!!s.waits)])) } : {};
  }
  // What the company perceives turns on the player's revision (PlayerRevision: the world and, beside it, the
  // campaign's clock, creatures, log and the aim followed). A page asks it of one revision several times (before a
  // command, after it, in the command's feedback, for its screen), so it is worked out once for each, and given frozen:
  // no reader may change what the next is given. And what has happened, as the company has it (see chronicle), turns
  // on no more, and is kept with it: read again from the whole log, by the command's feedback and again for the page,
  // every act (OR-91).
  static observe(campaign: CampaignView): PlayerSnapshot {
    return this.kept(campaign).snapshot ??= Costs.time('observe', () => {
      // Read as if another aim were followed, it is what the campaign's own is but for which that is: held to what
      // is perceived worked out whole by test/as-if-followed.
      const under = Undertakings.under(campaign);
      if (under) { return Frozen.deep({ ...this.observe(under),
        followed: Undertakings.told(campaign, Presence.stand(campaign, this.actor(campaign)).perceiving) }); }
      const parts = this.perceive(campaign);
      if (PerceivedParts.oracle) { PerceivedParts.whole(parts, () => this.perceive(campaign)); }
      return Frozen.deep(parts);
    });
  }
  // Kept by what it is read from (the world, the log, the installation, the creatures and who the company is), not by
  // the revision, which asks for every act on offer: a journey's leg reads it for what it saw on the way, and builds no
  // frame (OR-1361).
  static chronicle(campaign: CampaignView): readonly ChronicleEntry[] {
    const actor = this.actor(campaign), log = campaign.history, { creatureStore: creatures } = campaign;
    const key = [log.length, log.at(-1), campaign.installations.length, creatures, creatures.version, actor];
    const kept = PlayerRevision.keeping ? this.chronicled.get(campaign) : undefined;
    // Used again inside a reading under way, read there as everything is (see CampaignReading).
    if (kept && kept.world.deref() === campaign.world && kept.key.every((x, i) => x === key[i])) {
      WorldReads.all(); return kept.entries;
    }
    const entries = Frozen.deep(Chronicle.of(campaign, actor, this.labels(campaign)));
    this.chronicled.set(campaign, { world: new WeakRef(campaign.world), key, entries });
    return entries;
  }
  // Kept by the world it was read of held weakly: a placement taken up joins the world to a new module, and the world
  // before it, held here, had kept its whole module until the next chronicle was read (OR-9569: 20 MB on the golden
  // walk, a turn after each take-up).
  private static readonly chronicled = new WeakMap<CampaignView,
    { world: WeakRef<World>; key: unknown[]; entries: readonly ChronicleEntry[] }>();
  // What the company perceives as a journey's leg is told by its receipt (OR-1361; LegTold): its rows only the ways
  // (as Travel reads them), and who is here not read (what they are about is a planner's reading), so that neither the
  // whole frame nor the revision it is kept by (PlayerRevision, which asks for every act on offer) is worked out for a
  // leg the page tells without its frame. A leg's feedback reads no more of it (ActionFeedbackView.read: the act's own
  // row, and the rest of the rows only where the company stayed, where a journey stops and its frame is built whole).
  // Not kept, and so not frozen against a later reader: it is the leg's alone.
  static glimpse(campaign: CampaignView): PlayerSnapshot {
    return Costs.time('observe', () => this.perceive(campaign, this.only(campaign, this.ways)));
  }
  private static readonly ways: ReadonlySet<string> = new Set(['go', 'lie_still']);
  // What is perceived, for a journey's leg (glimpse) or anything else (observe).
  static seen(campaign: CampaignView, leg = false): PlayerSnapshot {
    return leg ? this.glimpse(campaign) : this.observe(campaign);
  }
  private static kept(campaign: CampaignView): Observed { return PlayerRevision.of(campaign).reading('observed', () => ({})); }
  private static perceive(campaign: CampaignView, narrow?: ReturnType<typeof PlayerView.only>): PlayerSnapshot {
    const actor = this.actor(campaign), world = campaign.world, labels = this.labels(campaign);
    // The clock and who the company is read by themselves, and its members' records by theirs (ReadoutReads), each
    // part kept by what it read (PerceivedParts, OR-8596): readout read everything.
    const elapsed = campaign.elapsed, minutes = campaign.minutes, ids = campaign.partyIds;
    const party = ReadoutReads.creatures(campaign).filter(c => ids.includes(c.id)), entities = campaign.module.entities;
    const from = PerceivedParts.records(campaign.catalog, campaign.installations.length, ids, party);
    const standing = Presence.stand(campaign, actor), { location, perceiving, dark } = standing;
    // Not an adventure whose head alone is here (AdventureHeads): it is not come to, and is not said to be.
    const situations = campaign.installations.length ?
      campaign.installations.filter(m => !m.head).map(m => ({ name: m.name, description: m.description ?? '' })) :
      [{ name: campaign.module.name, description: campaign.module.description }];
    // The frame's rows, the one row set of this revision (PlayerFrame), not a copy of its own.
    const publicChoices = narrow ?? PlayerFrame.of(campaign).rows;
    return { actor, title: campaign.module.name, situations, elapsed, running: campaign.running,
      ...minutes ? { minutes } : {},
      ...(location ? { location: { id: location.id, name: ObservationText.label(world, location.id),
        ...(location.space ? { kind: location.space.kind } : {}) } } : {}),
      ...(location?.space ? { spatial: this.spatial(campaign, actor, location, publicChoices) } : {}),
      observations: PerceivedParts.sensed(standing),
      // Whoever could be here, in the module's order: not every entity there is.
      present: perceiving && location && !narrow ? this.present(campaign, actor, location.id, dark) : [],
      party: PerceivedParts.members(world, from, () => this.members(campaign, party)),
      ...PerceivedParts.carried(world, { actor, entities, catalog: campaign.catalog, from }, party),
      ...this.owned(campaign, actor, labels),
      knowledge: CompanyKnowledge.of(campaign, actor, labels),
      deadlines: campaign.installations.filter(m => m.deadline !== undefined).flatMap(m => m.pressures.map(id => ({
        situation: m.name, pressure: labels.get(id) ?? id, at: m.deadline!, passed: elapsed >= m.deadline! }))),
      choices: publicChoices.map(c => c.choice), followed: Undertakings.told(campaign, perceiving),
      // The aims held by the one test every client counts by (Undertakings.held), each in its words.
      ...Undertakings.listed(campaign, perceiving, o => this.aim(campaign, o)),
      map: CompanyMap.of(campaign, actor, publicChoices.filter(c => c.choice.category === 'travel').map(c => c.action)) };
  }
  // What the company holds and is, by the world's measures and facts of it, each said by the names it labels by. Not
  // kept: it changes nearly every turn (where it arrived and lingered, the clock's measures, the ways it took: read so
  // over the golden walk, 19 December).
  private static owned(campaign: CampaignView, actor: string, labels: Names):
    Pick<PlayerSnapshot, 'resources' | 'holdings' | 'facts' | 'assumptions'> {
    const world = campaign.world;
    return {
      resources: world.measured('quantity').filter(m => m.call.args[0] === actor)
        .map(m => ({ id: m.call.args[1]!, name: labels.get(m.call.args[1]!) ?? m.call.args[1]!, amount: m.value })),
      holdings: world.measuresOf(actor).map(m => ({
        text: m.call.args.length > 1 ? `${m.call.name}: ${this.rest(m.call, labels)}` : m.call.name, value: m.value })),
      facts: world.of(actor).filter(r => !this.ownHidden.includes(r.name))
        .map(r => r.args.length > 1 ? `${r.name}: ${this.rest(r, labels)}` : r.name).sort(),
      assumptions: PerceivedParts.about(world, 'assumesFalse', actor, campaign.module.entities)
        .map(e => ({ id: e.id, text: ObservationText.render(e.name, world) })) };
  }
  private static rest(call: Call, labels: Names): string {
    return call.args.slice(1).map(id => labels.get(id) ?? id).join(', ');
  }
  // An aim in its words, for the list of those held and for the session, which tells the one just taken up.
  static aim(campaign: CampaignView, o: Objective): string { return AimWords.render(campaign.world, o); }
  private static holds(level: number, c?: Creature): { holds?: number } {
    return c && c.base.level > level ? { holds: c.base.level } : {};
  }
  // The company as the page shows it: each member's standing, spells, conditions, abilities and qualities.
  private static members(campaign: CampaignView, creatures: readonly Creature[]): PlayerSnapshot['party'] {
    const by = new Map(creatures.map(c => [c.id, c]));
    return campaign.fighters.map(f => ({ id: f.id, name: f.name, raceId: f.raceId, classId: f.classId, level: f.level,
      ...this.holds(f.level, by.get(f.id)),
      backgroundId: by.get(f.id)?.backgroundId,
      hp: f.hp, maxHp: f.maxHp, mana: f.mana, maxMana: f.maxMana, gold: f.gold, experience: f.experience,
      ...(f.maxSlots ? { slots: [...f.slots ?? []], maxSlots: [...f.maxSlots] } : {}),
      ...(f.prepared ? { prepared: structuredClone(f.prepared), ready: structuredClone(f.ready ?? []) } : {}),
      conditions: f.statuses.map(s => s.id), ...PlayerView.lasting(f.statuses), abilities: [...f.abilities],
      attributes: { strength: f.strength, dexterity: f.dexterity, constitution: f.constitution,
        intelligence: f.intelligence, wisdom: f.wisdom, charisma: f.charisma } }));
  }
  // Whoever and whatever is here to be looked at more closely, in the module's order: not every entity there is. Kept
  // while nothing it read of the world, nor of the creatures, the groups' members and the planners' waiting, has
  // changed (ReadoutReads: the readout had read everything, and nothing that asked it could be kept).
  private static present(campaign: CampaignView, actor: string, here: string, dark: boolean): PresentEntity[] {
    // Someone whose role turns on what holds is who they are now (see ObservationText.presented).
    return ReadoutReads.memo(campaign, `present\u0000${actor}\u0000${here}\u0000${dark}\u0000${campaign.playerActor}`, () => {
      const world = campaign.world, now = ObservationText.presented(world);
      return Presence.here(campaign, actor, here, dark)
        .map(e => this.entity(campaign, world, e.roles ? now.get(e.id) ?? e : e));
    });
  }
  private static spatial(campaign: CampaignView, actor: string, location: Entity,
    choices: FrameRows): SpatialScene {
    const world = campaign.world, entities = ObservationText.presented(world);
    const ancestry = Spatial.ancestry(entities, location.id).reverse()
      .map(e => ({ id: e.id, name: e.name, kind: e.space!.kind }));
    const exits = EntityIndex.of(campaign.module.entities).exitsFrom(location.id)
      .filter(e => Spatial.visible(world, actor, e)).map(e => {
      const exit = e.exit!, selected = choices.find(c => c.action.movement?.passage === e.id);
      const barrier = exit.door ? entities.get(exit.door)?.name ?? exit.door : undefined;
      const reason = selected ? undefined : exit.door && this.test(world, 'lockedDoor', exit.door) ? `${barrier} is locked` :
        exit.door && !this.test(world, 'openedDoor', exit.door) ? `${barrier} is closed` :
        this.test(world, 'closed', exit.destination) ? 'The destination is closed' : 'Access is unavailable';
      return { id: e.id, destination: exit.destination, name: e.name, mode: exit.mode, available: !!selected,
        ...(selected ? { command: selected.choice.id } : {}), ...(barrier ? { barrier } : {}),
        ...(reason ? { reason } : {}) };
    });
    const lastMove = [...campaign.history].reverse()
      .find(event => Delta.has(campaign.changed(event), '+', 'at', [actor, location.id]));
    const action = lastMove ? campaign.operator(lastMove.action) : undefined;
    const movement = action?.movement;
    return { ancestry, exits, ...(movement ? { enteredFrom: { id: movement.origin,
      name: entities.get(movement.origin)?.name ?? movement.origin, mode: movement.mode } } : {}) };
  }
  private static entity(campaign: CampaignView, world: World, e: Entity): PresentEntity {
    if (e.type === 'group') {
      const ids = ReadoutReads.inhabitants(campaign, e.id) ?? [], activity = this.activity(campaign, world, e.id);
      const condition = this.condition(world, e.id, campaign.playerActor);
      return { id: e.id, name: e.name, type: e.type, ...e.role ? { role: e.role } : {},
        ...(activity ? { activity } : {}),
        ...(condition ? { condition } : {}),
        members: ids.map(id => ReadoutReads.creature(campaign, id)!).map(c => ({ name: c.name, raceId: c.raceId,
          classId: c.classId, level: c.base.level, hp: c.state.hp, maxHp: c.base.maxHp,
          ...c.backgroundId ? { backgroundId: c.backgroundId } : {},
          ...c.variations?.length ? { variations: c.variations } : {},
          ...c.professionId ? { professionId: c.professionId } : {} })),
        ...(this.test(world, 'dead', e.id) ? { state: 'dead' as const } :
          !this.test(world, 'able', e.id) ? { state: 'incapacitated' as const } : {}) };
    }
    const condition = this.condition(world, e.id);
    const box = world.one('inside', e.id);
    return { id: e.id, name: e.name, type: e.type, ...(condition ? { condition } : {}),
      ...(box ? { within: ObservationText.label(world, box), ...this.test(world, 'surface', box) ? { on: true as const } : {} }
        : {}),
      ...(e.type === 'source' ? { intact: this.test(world, 'intact', e.id) } : {}) };
  }
  private static condition(world: World, id: string, company?: string): string | undefined {
    if (this.test(world, 'routed', id)) { return 'routed'; }
    // Faced down or talked round, a band that lets the company by says so (a warn-off that succeeded changed nothing
    // to be seen: the play-structure investigation's PT-32).
    if (company && !this.test(world, 'peaceable', id) && this.test(world, 'tolerates', id, company)) {
      return 'letting you by';
    }
    const state = world.one('state', id);
    // A state is named by its id ("wound_up"); the page says it as words ("wound up"). One the thing tells in its own
    // words ("The steward wears a big iron key on his belt") is told by them, not again by its id beside the thing's
    // name ("worn", which the M16 free play read under the key: PRE-07).
    const name = state ? ObservationText.entity(world, state)?.name : undefined;
    if (name && this.described(world).has(`${id}__${name}`)) { return undefined; }
    // Nor one that no words were given to, which goes by the thing's own id: "s1 ud porch stair head dwellers holding"
    // had stood beside the door-spider's name (OR-14242).
    if (name && `_${id}`.endsWith(`_${name.slice(0, name.lastIndexOf('_'))}`)) { return undefined; }
    return name && /^[a-z0-9_]+$/.test(name) ? name.replace(/_/g, ' ') : name;
  }
  private static readonly descriptions = new WeakMap<object, Set<string>>();
  private static described(world: World): Set<string> {
    let ids = this.descriptions.get(world.module);
    if (!ids) {
      ids = new Set((world.module.observations ?? []).map(o => o.id));
      this.descriptions.set(world.module, ids);
    }
    return ids;
  }
  // What a person in view is evidently trying to do: the label of the goal their next choice would serve.
  private static activity(campaign: CampaignView, world: World, id: string): string | undefined {
    const actor = campaign.actors.find(a => a.id === id && !a.player);
    if (!actor || !world.module.relations.some(r => r.name === 'at') || !this.test(world, 'able', id)) { return undefined; }
    const explained = Agency.explain(world, actor, campaign.operators, ReadoutReads.waiting(campaign));
    const pursuing = explained.selected ?? explained.goals.find(g => g.applicable && !g.satisfied)?.id;
    const goal = campaign.module.pursuits?.find(p => p.actor === id && p.id === pursuing);
    if (!goal?.label) { return undefined; }
    const text = ObservationText.render(goal.label, world, false);
    // What they are evidently doing; and, from one who speaks and is here to say it, that they can find no way to it.
    // A creature with no way open is doing nothing to be seen: that is the planner's knowledge of the whole world,
    // not the company's (the review's A20).
    if (explained.selected) { return text; }
    // Nor is one who is away from their trade, and has no way to it, to be seen at it: the innkeeper out on Linger's
    // green for the Assembly was told as "keeping the inn, but no way is open to them".
    return this.test(world, 'talks', id) && !Cast.trade(goal) ? `${text}, but no way is open to them` : undefined;
  }
}
