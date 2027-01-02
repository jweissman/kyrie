import { PresenterNode } from './presenter-graph';
import { RegionIds } from '../region-ids';
import { HexBoundary } from '../hex-boundary';
import type { ItemCatalog } from '../item-catalog';
import { Burden } from '../rules/burden';
import { ItemKnown } from './item-known';
import { Beliefs } from '../narrative/beliefs';
import { Valuable } from '../narrative/valuable';
import { Demands, Processes } from '../process';
import type { CampaignView } from '../campaign-view';
import { DeclaredReads, Guards, type Predicate, type Call, type Operator, ModuleWriter, ObservationText, PutQuestions,
  WorldReceipts, type World } from 'kyr-lang';
import { Outcome } from './outcome';
import { Telling, type Moved, type Since } from './telling';
import { PlayerView, type PlayerSnapshot } from './player-view';
import { PlayerRevision } from './player-revision';

// The knowledge boundary's one door (OR-527; platform-separation.md, the trust thread, point 3, adopted by the owner on
// 25 November): what the company knows and perceives, derived from the authoritative state here and nowhere else in
// the player layer, for one player revision. The presentation, the screen's model and the clients ask it, never the
// world, and scripts/knowledge-door.ts counts each read of the world they still make outside it (its manifest names
// this door's parts: PlayerView's perception, CompanyKnowledge, CompanyMap, the Outcome). It tells apart
// - what is perceived now: the place the company stands in and its nesting, whoever and whatever is in view there,
//   the company's own members and what they carry (inView);
// - what was perceived before and is remembered: the places gone to (visited);
// - what was learnt: the facts the company knows (knows);
// - what is mechanically available but not narratively known: an act the rules allow whose teaching turns on what the
//   company cannot see, which is no lesson to it (teaches: the chest's letter, foreseen only by one who could see in).
// Legality stays the runtime's: the rows are the acts the rules offer (PlayerFrame), and this warrants only their
// wording and facets. A second projection for a revision is the one kept.
export class Knowing {
  private readonly sights: { inView?: ReadonlySet<string>; present?: ReadonlySet<string>;
    visited?: ReadonlySet<string> } = {};
  private constructor(readonly campaign: CampaignView, readonly world: CampaignView['world'],
    readonly perceived: PlayerSnapshot) {}
  // The projection of the campaign's player revision, kept with it.
  static of(campaign: CampaignView): Knowing {
    return PlayerRevision.of(campaign).reading('knowing', () =>
      new Knowing(campaign, campaign.world, PlayerView.observe(campaign)));
  }
  get actor(): string { return this.perceived.actor; }
  // Where the company stands (the place itself, whatever kind of place): asked of the campaign as well, by what works
  // its own rows out (which the projection of the revision is built from) and by any reader of where it is.
  get here(): string | undefined { return Knowing.here(this.campaign); }
  // How whole one of the company is: their hit points as they stand (who goes first at a hazard: Leaders, OR-1873).
  whole(member: string): number {
    const id = this.campaign.module.entities.find(e => e.id === member)?.creatureId ?? member;
    return this.campaign.readout.creatures.find(c => c.id === id)?.state.hp ?? 0;
  }
  // How something stands that is seen from where the company is, by the name of the state (SeenAbroad).
  static stands(campaign: CampaignView, id: string): string | undefined {
    const state = campaign.world.one('state', id);
    return state && RegionIds.bare(state);
  }
  static here(campaign: CampaignView): string | undefined {
    return campaign.playerActor ? campaign.world.one('at', campaign.playerActor) : undefined;
  }
  // What the company itself has changed, by the world's record of who changed what (changedBy).
  static changed(campaign: CampaignView): Set<string> {
    const w = campaign.world, ours = new Set(['party', campaign.playerActor ?? '']);
    return new Set(w.related('changedBy').filter(r => ours.has(r.args[1]!)).map(r => r.args[0]!));
  }
  // The kind of a thing the company is offered or sees (a ware on a counter: Streamvillage's iron spikes,
  // AimMeans.kit).
  static kind(campaign: CampaignView, id: string): string | undefined { return this.kindIn(campaign.world, id); }
  // A thing already seen, lying in this room. A book opens on the drawing when its own state changes.
  static floorKind(w: World, here: string, id: string): string | undefined {
    if (w.one('at', id) !== here) { return undefined; }
    if (Knowing.looseCoin(w, id)) { return 'looseCoin'; }
    const prefix = id.includes('__') ? id.slice(0, id.indexOf('__') + 2) : '';
    if (this.so(w, `${prefix}fieldNotebook`, id)) {
      return RegionIds.bare(w.one('state', id) ?? '') === 'read' ? 'openNotebook' : 'fieldNotebook';
    }
    const kind = this.kindIn(w, id);
    return ['foldedPaper', 'tallyBoard', 'sealedJar', 'writingSlate'].find(r => this.so(w, prefix + r, id))
      ?? (kind && RegionIds.bare(kind));
  }
  private static kindIn(w: World, id: string): string | undefined {
    return w.relates('itemKind') ? w.one('itemKind', id) : undefined;
  }
  static standingWith(campaign: CampaignView, company: string) {
    const world = campaign.world;
    return world.measures('standingWith')
      ? world.measured('standingWith').filter(m => m.call.args[1] === company && m.value > 0) : [];
  }
  static grades(campaign: CampaignView, id: string): Partial<Record<string, number>> {
    const world = campaign.world;
    return world.measures('grade') ? Object.fromEntries(world.measured('grade')
      .filter(m => m.call.args[0] === id && m.value > 0)
      .map(m => [/feature_(\w+)$/.exec(m.call.args[1] ?? '')?.[1] ?? '', m.value])) : {};
  }
  static coin(campaign: CampaignView, id: string): number | undefined {
    const world = campaign.world;
    return world.measures('quantity') ? world.number(ModuleWriter.call('quantity', id, 'gold')) : undefined;
  }
  // Whoever and whatever is in view where the company stands (PlayerView.present), by id: someone there unseen is not.
  get present(): ReadonlySet<string> { return this.sights.present ??= new Set(this.perceived.present.map(e => e.id)); }
  // The marvels among what is in view (`Marvel.`: marvel(thing)), by id: the Atlas's uncanny, of what the company sees
  // (the screen's people and things, for the glance, which has them without asking the perception again).
  static marvels(campaign: CampaignView, inView: Iterable<string>): ReadonlySet<string> {
    const w = campaign.world;
    return new Set(w.relates('marvel') ? [...inView].filter(id => w.test(ModuleWriter.call('marvel', id))) : []);
  }
  // The room the company stands in, where it keeps it (the rules' keepsRoom: see Home), with the things standing in it
  // and those of the company left waiting there (waitsHere), of the people and things in view; and whether the company
  // woke in its own bed within the last six hours (the rules' sleep_own_room, whose night is over six hours after).
  static kept(campaign: CampaignView, at: { here: string; people: string[]; things: string[] }):
    { fixtures: Set<string>; waiting: Set<string>; slept?: true } | undefined {
    const w = campaign.world, company = campaign.playerActor ?? 'party';
    if (!w.relates('keepsRoom') || !w.test(ModuleWriter.call('keepsRoom', company, at.here))) { return undefined; }
    const waits = w.relates('waitsHere');
    return { fixtures: new Set(at.things.filter(id => w.one('at', id) === at.here)),
      waiting: new Set(at.people.filter(id => waits && w.test(ModuleWriter.call('waitsHere', id, company)))),
      ...Knowing.much(w, 'lastSlept', company) > Knowing.much(w, 'watch', 'clock') ? { slept: true as const } : {} };
  }
  // Perceived now, by id: the place and the places it is within, those in view there, the company, its members and
  // what they carry.
  get inView(): ReadonlySet<string> {
    const p = this.perceived;
    return this.sights.inView ??= new Set([p.actor, ...p.location ? [p.location.id] : [],
      ...(p.spatial?.ancestry ?? []).map(a => a.id), ...p.present.map(e => e.id), ...p.party.map(m => m.id),
      ...(p.items ?? []).map(i => i.id)]);
  }
  // Perceived before and remembered: the places the company has been.
  get visited(): ReadonlySet<string> {
    return this.sights.visited ??= new Set(this.perceived.map.places.filter(p => p.visited).map(p => p.id));
  }
  // What an act would teach the company is carried from one world to the next while what it was asked it could
  // foresee is answered as it was (see Outcome.carried).
  readonly carried = true;
  // Learnt: whether the company knows a fact (or has heard of a thing).
  knows(fact: string): boolean { return this.world.test(ModuleWriter.call('knows', this.actor, fact)); }
  // A teller of distant news teaches one fact locating a march-stone or a province gate (RegionChart).
  // A lead that also opens a track or starts an undertaking stays a question in its own right.
  // Knowing a different fact about the same destination, such as a notice, gives grounds for naming it.
  news(rows: readonly { action: Operator; choice: { id: string } }[]) {
    const lands = new Map<string, boolean>();
    for (const { action, choice } of rows) {
      if (!action.speaker) { continue; }
      const changes = action.success ?? [];
      const learnt = changes.find(c => c.kind === 'assert' && c.call.name === 'knows');
      if (!learnt || learnt.kind !== 'assert' || learnt.when || learnt.call.args[0] !== this.actor
        || changes.some(c => c !== learnt
          && (c.kind !== 'assert' || !['acquainted', 'toldBy'].includes(c.call.name)))) { continue; }
      const roads = this.world.related('leadsTo', learnt.call.args[1]!);
      if (roads.length !== 1) { continue; }
      const place = roads[0]!.args[1]!;
      const charts = Object.values(this.world.module.charts ?? {});
      if (charts.some(chart => ['gate', 'stone'].includes(chart.signs?.[place] ?? ''))) {
        lands.set(choice.id, this.world.relatedTo('leadsTo', place).some(r => this.knows(r.args[0]!)));
      }
    }
    return { lands, hearsay: this.hearsay.bind(this), placed: this.placed.bind(this) };
  }
  private hearsay(topic: string): boolean { return !!this.world.related('hearsay', topic).length; }
  // Hearsay of a place that something else the company knows leads to: grounds for asking after it by name.
  private placed(topic: string): boolean {
    const w = this.world;
    return this.hearsay(topic) && w.relates('leadsTo') && w.related('reveals', topic).some(({ args: [, fact] }) =>
      !this.knows(fact!) && w.related('leadsTo', fact!).some(({ args: [, place] }) =>
        w.relatedTo('leadsTo', place!).some(r => r.args[0] !== fact && this.knows(r.args[0]!))));
  }
  // These relations run from the speaker to this company. A campaign may install
  // only some of them, in which case the others give no grounds for a question.
  private toCompany(relation: 'toldMatter' | 'asks' | 'acquainted' | 'willing' | 'addressed', speaker: string):
    boolean {
    return this.world.relates(relation) && this.world.test(ModuleWriter.call(relation, speaker, this.actor));
  }
  // Heard: whether someone has told the company what the matter is where they are (toldMatter), the testimony that
  // opens their particular troubles to asking (data/rules/discovery.kyr).
  told(speaker: string): boolean {
    return this.toCompany('toldMatter', speaker);
  }
  // Asked: whether someone has put a question to the company that waits on its answer (asks), which its answers are
  // grounded on (a woodwright's "What brings you up to the old woods?").
  asks(speaker: string): boolean {
    return this.toCompany('asks', speaker);
  }
  // Met and named: whether the company is acquainted with someone; and whether someone would come with it, as the world
  // holds (willing), which the company has from them only where it is acquainted with them (see Grounds).
  acquainted(who: string): boolean {
    return this.toCompany('acquainted', who);
  }
  willing(who: string): boolean {
    return this.toCompany('willing', who);
  }
  // Whether the company could tell that a fact holds or does not, by what it perceives, remembers or knows: a fact of
  // the company itself, of what is in view, of a place it has been, or of what it knows of. One of something unseen
  // (a letter inside a shut chest) it cannot.
  foresees(call: Call): boolean {
    // A one-shot event checks its own receipt. Its key is a rule identity, not an unseen object.
    // The place and all the other conditions of its teaching still have to be in reach.
    if (WorldReceipts.is(call) && call.ofRule !== undefined) { return true; }
    const of = call.args[0];
    return of === undefined || of.startsWith('?') || this.inView.has(of) || this.visited.has(of) || this.knows(of);
  }
  // What an offered act would teach the company that it could foresee (an Atlas row's "to learn"): what its success
  // tells outright, and what the world would then show, where what else that turns on is the company's to tell.
  taught(action: Operator): readonly string[] {
    return Outcome.foreseen(this.world, action, this);
  }
  teaches(action: Operator): boolean { return this.taught(action).length > 0; }
  // What a telling would move whoever hears it to do, as the company could foresee it (see Telling: CL-31).
  moved(action: Operator): Moved | undefined { return Telling.moved(this.world, action, this); }
  sways(action: Operator): boolean { return !!this.moved(action); }
  // Whether what holds now did not before what has changed since the company last spoke with someone (Telling.newly).
  newly(when: Predicate, since: Since): boolean { return Knowing.newly(this.campaign, when, since); }
  // The same of the campaign as it stands, with no projection made for it: a lead is worked out, and whoever has
  // something to ask looked for, while a fight stands on the page (screen-once).
  static newly(campaign: CampaignView, when: Predicate, since: Since): boolean {
    return Telling.newly(campaign.world, when, since);
  }
  // Whether somebody would put a question of their own to the company were they spoken to now (PutQuestions); and, with
  // since, one they could not have put before what has changed since.
  static puts(campaign: CampaignView, who: string, since?: Since): boolean {
    const { playerActor: actor, module, world } = campaign, here = this.here(campaign);
    const theirs = PutQuestions.by(module.rules).get(who);
    if (!theirs || !actor || !here) { return false; }
    const spoken = world.apply(PutQuestions.greeting(who, actor)), is: Record<string, string> = { '?c': actor, '?s': here };
    return theirs.map(r => ModuleWriter.conditionCalls(r.when, c => ({ ...c, args: c.args.map(a => is[a] ?? a) })))
      .some(when => spoken.test(when) && (!since || Telling.newly(spoken, when, since)));
  }
  // And that they would be greeted: a talk that has only been turned from is turned to again with no greeting, and
  // nothing is put (OR-14094).
  static greeted(campaign: CampaignView, who: string): boolean {
    return this.puts(campaign, who) && !this.of(campaign).toCompany('addressed', who);
  }
  // News an act brings whoever it is said to: something the company knows, that they are told and have not heard.
  brings(action: Operator): boolean { return Beliefs.news(this.world, action).some(f => this.knows(f)); }
  // Both, as the screen's grouping reads them (ChoiceGrouping: Choice.teaches, Choice.sways).
  get foresight(): { teaches: (a: Operator) => boolean; sways: (a: Operator) => boolean } {
    return { teaches: this.teaches.bind(this), sways: this.sways.bind(this) };
  }
  // Whether one who could be fought here lets the company be, as it shows, or would go back from what it brings
  // (Demands.cows): read of the world as it stands, without working out what is perceived (so a leg's reading costs no
  // perception).
  static tolerates(campaign: CampaignView, group: string): boolean {
    return Demands.tolerated(campaign, group) || Demands.cows(campaign, group);
  }
  // Whether one here warns the company off (warned: data/rules/inhabitants.kyr; how long they wait is Patience's).
  static warns(campaign: CampaignView, group: string): boolean {
    const w = campaign.world, actor = campaign.playerActor ?? 'party';
    return w.relates('warned') && w.test(ModuleWriter.call('warned', group, actor));
  }
  // Who gives care where the company stands, able, and what (services.kyr's offers: a healer's dressing, a host's bed):
  // the one answer to whether it can be healed or rest here, which the banner, the gold and the talk's rows agree with
  // (CareClaims, OR-10190).
  static caring(campaign: CampaignView): { who: string; service: string; kind: 'healing' | 'lodging' }[] {
    const w = campaign.world, call = ModuleWriter.call, at = Knowing.here(campaign);
    if (!at || !w.relates('offers') || !w.relates('serviceOf')) { return []; }
    return w.related('offers').flatMap(f => {
      const [who, service] = f.args as [string, string];
      const kind = (['healing', 'lodging'] as const).find(k => w.test(call('serviceOf', service, k)));
      return kind && w.one('at', who) === at && w.test(call('able', who)) ? [{ who, service, kind }] : [];
    });
  }
  // Where rations are sold that the company can pay for, by someone who will deal with it (CompanyLodging.needs).
  static provisions(campaign: CampaignView): Set<string> {
    const w = campaign.world, company = campaign.playerActor ?? 'party', call = ModuleWriter.call.bind(ModuleWriter);
    if (!w.relates('sells')) { return new Set(); }
    const purse = w.number(call('quantity', company, 'gold'));
    return new Set(w.related('sells').filter(({ args: [who, goods] }) => goods === 'rations'
      && w.number(call('quantity', who!, goods)) >= 1 && w.number(call('goodsPrice', who!, goods)) <= purse
      && !(w.relates('refusesService') && w.test(call('refusesService', who!, company))))
      .flatMap(r => w.one('at', r.args[0]!) ?? []));
  }
  // What brings a trader's prices down for the asking, of what can be said to them: an act whose rule has them ask less
  // once it is done (haggledDown), and that is not a try (Haggle is one, and is a row of the trade). Read from the
  // act's changes as they would be made in this world, never from its name. A reader had told Cedric of the bad hides
  // after buying from him, and been thanked with prices he had no more use for (careful-reader-v3-16, P105; OR-13427).
  static cheaper<C extends { command?: string | undefined; does?: string | undefined }>(campaign: CampaignView
    | undefined, who: string, said: readonly C[]): C[] {
    if (!campaign || this.so(campaign.world, this.less, who)) { return []; }
    const able = new Set(campaign.schemaList.filter(a => !a.resolve && this.lowers(a)).map(a => a.id));
    return said.filter(c => {
      const act = c.command && able.has(c.does ?? '') ? campaign.operator(PlayerView.resolve(campaign, c.command)) : undefined;
      return !!act && this.lowers(Guards.settled(campaign.world, act), who);
    });
  }
  private static readonly less = 'haggledDown';
  private static lowers(a: Operator, who?: string): boolean {
    return a.success.some(c => c.kind === 'assert' && c.call.name === this.less && (!who || c.call.args[0] === who));
  }
  // Whether the company is one that eats (needs.kyr's eats).
  static eats(campaign: CampaignView): boolean {
    return this.so(campaign.world, 'eats', campaign.playerActor ?? 'party');
  }
  // What the company carries, its own, on nobody and in nobody's hand, that someone awake to deal would buy with the
  // coin they have, by the rules' own terms (belongings.kyr's sell and sell_valuable: Deals.schemas): for the price
  // they have named for such a thing (named), else, of a treasure, a dealer in valuables' half of its worth.
  // cold: of those who will not deal with the company for what it is, and can be brought round (roles.kyr's soured).
  static sales(campaign: CampaignView, cold = false):
    { item: string; kind: string; buyer: string; coin: number; named: boolean }[] {
    const w = campaign.world, company = campaign.playerActor ?? 'party';
    if (!w.relates('ownedItem') || !w.relates('buysValuables') || !w.measures('pays')) { return []; }
    const packed = w.relatedTo('memberOf', company).filter(m => this.so(w, 'awake', m.args[0]!))
      .flatMap(m => w.relatedTo('ownedItem', m.args[0]!)).map(r => r.args[0]!).filter(i => !this.worn(campaign, i)
        && !this.theirs(w, i, company))
      .flatMap(item => { const kind = this.kindIn(w, item); return kind ? [{ item, kind }] : []; });
    if (!packed.length) { return []; }
    const dealers = new Set(w.related('buysValuables').map(r => r.args[0]!)), kinds = new Set(packed.map(p => p.kind));
    const named = w.measured('pays').filter(m => m.value >= 1 && kinds.has(m.call.args[1]!)).map(m => m.call.args[0]!);
    const buyers = [...new Set([...dealers, ...named])].filter(who => this.so(w, 'able', who)
      && this.so(w, 'refusesService', who, company) === cold && (!cold || this.so(w, 'soured', who, company)));
    return packed.flatMap(({ item, kind }) => buyers.flatMap(buyer => {
      const price = this.much(w, 'pays', buyer, kind), coin = price >= 1 ? price
        : dealers.has(buyer) && this.so(w, 'valuable', kind) ? this.much(w, 'dealerPays', kind) : 0;
      return coin >= 1 && this.much(w, 'quantity', buyer, 'gold') >= coin && !this.so(w, 'wontBuy', buyer, item)
        ? [{ item, kind, buyer, coin, named: price >= 1 }] : [];
    }));
  }
  // Whether someone of the company carries more than they can (the rules' laden); whether nobody would without these.
  static laden(campaign: CampaignView): boolean {
    const w = campaign.world;
    return w.module.queries.some(q => q.name === 'laden')
      && w.test(ModuleWriter.call('laden', campaign.playerActor ?? 'party'));
  }
  static eased(campaign: CampaignView, without: ReadonlySet<string>): boolean {
    const w = campaign.world, company = campaign.playerActor ?? 'party';
    return w.relatedTo('memberOf', company).map(m => m.args[0]!).every(m => w.relatedTo('ownedItem', m)
        .map(r => r.args[0]!).filter(i => without.has(i)).reduce((n, i) => n - this.much(w, 'mass', this.kindIn(w, i)!),
          this.much(w, 'carried', m)) <= this.much(w, 'capacity', m));
  }
  // Whether an act would leave whoever takes something up by it carrying more than they can, in a company that goes at
  // its own pace till then: what the rules tell once it is so (laden_felt), known before the press (ChoiceWording's
  // follows). A pack or a mule taken up carries for itself, one of a kind counted (Burden.capacity).
  static slows(campaign: CampaignView, { resolve }: Pick<Operator, 'resolve'>): boolean {
    const w = campaign.world, by = resolve?.args[this.takers[resolve.name] ?? -1];
    if (!by || !w.measures('capacity') || this.laden(campaign)) { return false; }
    const items = resolve!.name === 'gather_pile' ? w.relatedTo('at', resolve!.args[2]!).map(r => r.args[0]!)
      .filter(i => this.loose(campaign, i)) : [resolve!.args[0]!];
    const kinds = items.flatMap(i => this.kindIn(w, i) ?? []), has = new Set(w.relatedTo('ownedItem', by)
      .map(r => this.kindIn(w, r.args[0]!)));
    const most = [...new Set(kinds)].filter(k => !has.has(k))
      .reduce((n, k) => n + Burden.carries(campaign.catalog, k), this.much(w, 'capacity', by));
    return kinds.reduce((n, k) => n + this.much(w, 'mass', k), this.much(w, 'carried', by)) > most;
  }
  // Where each act that hands somebody a thing names them (runtime-capabilities).
  private static readonly takers: Record<string, number> = { acquire: 2, purchase: 2, transfer_item: 2,
    gather_pile: 1 };
  // Whether somebody goes along to be taken home (Processes.homes).
  static escorts(campaign: CampaignView): boolean {
    return Processes.homes(campaign.world, campaign.playerActor ?? 'party').length > 0;
  }
  private static so(w: World, relation: string, ...args: string[]): boolean {
    return w.relates(relation) && w.test(ModuleWriter.call(relation, ...args));
  }
  private static much(w: World, name: string, ...args: string[]): number {
    return w.measures(name) ? w.number(ModuleWriter.call(name, ...args)) : 0;
  }
  // Whether a thing lies loose where the company stands, to be gathered up with the rest of what lies there (the
  // rules' loose: seen, no one's, not for sale, not in an unfriendly keeper's lair; OR-1870's pile).
  static loose(campaign: CampaignView, item: string): boolean {
    const w = campaign.world, actor = campaign.playerActor ?? 'party', here = Knowing.here(campaign);
    return !!here && w.module.queries.some(q => q.name === 'loose')
      && w.test(ModuleWriter.call('loose', item, actor, here));
  }
  // Whether somebody else keeps a thing shut (the rules' keptShut): to force it is a wrong done them, found among the
  // things here and never led with as the place's own offer (OR-12680).
  static keptShut(campaign: CampaignView, thing: string | undefined): boolean {
    const w = campaign.world;
    return !!thing && w.module.queries.some(q => q.name === 'keptShut')
      && w.test(ModuleWriter.call('keptShut', thing));
  }
  // Whether one of the company is wearing it, or has it in hand.
  static worn(campaign: CampaignView, item: string): boolean {
    const w = campaign.world;
    return w.relates('wearing') && !!w.one('wearing', item);
  }
  // Whether things of a kind are worn, by whoever has them.
  static wearable(campaign: CampaignView, form: string): boolean {
    const w = campaign.world;
    return w.relates('wearable') && w.related('wearable').some(r => r.args[0] === form);
  }
  // Whether a kind of thing is used up by whoever has a use for it: a draught, a candle, a day's food.
  static consumed(campaign: CampaignView, kind: string): boolean { return this.so(campaign.world, 'consumable', kind); }
  // Whether a thing lying here is spoils to the company: a find (Valuable.find) or loose coin, and no one else's.
  static spoils(campaign: CampaignView, item: string): boolean {
    const w = campaign.world;
    return (Knowing.find(w, item) || Knowing.looseCoin(w, item))
      && !Knowing.theirs(w, item, campaign.playerActor ?? 'party');
  }
  // What lies loose as coin anywhere, for the schemas that gather it (AttentionReads): never said to the player.
  static coinLying(campaign: CampaignView): string[] {
    const w = campaign.world;
    return w.relates('looseCoin') ? w.related('looseCoin').map(r => r.args[0]!) : [];
  }
  // Whether something is a treasure (its kind valuable, by the catalog: see Overlays.declareWorth). An engine reading,
  // read through this door by the screen too (ui/treasure).
  static valuable(w: World, id: string): boolean { return Valuable.is(w, id); }
  // Whether it is a treasure or a wonder, where it lies (OR-11202).
  static find(w: World, id: string): boolean { return Valuable.find(w, id); }
  // Whether it is coin lying loose, to be gathered where it lies (belongings.kyr's looseCoin): a burst coffer's.
  static looseCoin(w: World, id: string): boolean {
    return w.relates('looseCoin') && w.test(ModuleWriter.call('looseCoin', id));
  }
  // Whose a thing is, when it is someone's other than the company's: theirs, not spoils to be led to (the page led with
  // the hobs' rings in their own store after "Don't touch nothing", and brought the raiders down on a lone newcomer:
  // register M19-233).
  // Not once they have been routed from it: the Gaffer gone out of the back way from the bell, his chest is plunder.
  // A thing seen in a place: its kind's use (ItemKnown), else, where the world counts it a valuable, that it is
  // treasure (OR-7709).
  static use(catalog: ItemCatalog, w: World, id: string): string | undefined {
    const kind = this.kindIn(w, id);
    if (!kind) { return undefined; }
    return ItemKnown.use(catalog, kind) ?? (this.valuable(w, id) ? 'treasure, for selling' : undefined);
  }
  static theirs(w: World, id: string, company: string): string | undefined {
    const owner = w.relates('owns') ? w.related('owns').find(r => r.args[1] === id && r.args[0] !== company)?.args[0]
      : undefined;
    const routed = !!owner && w.relates('routed') && w.test(ModuleWriter.call('routed', owner));
    return owner && !routed ? ObservationText.label(w, owner) : undefined;
  }
  // Where the company was told somebody is to be found, by a fact it knows and that still holds (tellsWhere): Thea "at
  // the inn at Streamhold, looking for work", known from a life's first page, and nothing had led to her (OR-11544).
  static toldAt(campaign: CampaignView, who: string): string | undefined {
    return this.tellings.of(campaign.world, campaign.playerActor ?? 'party').get(who);
  }
  // Every fact that says where somebody is to be found, known or not yet.
  static tells(campaign: CampaignView): { fact: string; who: string; place: string }[] {
    return DeclaredReads.optional(campaign.world, 'tellsWhere')
      .map(({ args: [fact, who, place] }) => ({ fact: fact!, who: who!, place: place! }));
  }
  private static readonly tellings = new PresenterNode<string, Map<string, string>>('told where',
    { read: Knowing.tellsWhere });
  // Or by somebody it asked (services.kyr's toldWhere: "Ask Hob Ware after a healer"; DR-528): where it was told, never
  // where they stand now (OR-880).
  private static tellsWhere(this: void, w: World, actor: string): Map<string, string> {
    const asked = DeclaredReads.optional(w, 'toldWhere').filter(r => r.args[0] === actor)
      .map(r => [r.args[1]!, r.args[2]!] as const);
    return new Map([...asked, ...DeclaredReads.optional(w, 'tellsWhere').filter(({ args: [fact] }) =>
      w.test(ModuleWriter.call('knows', actor, fact!)) && !w.test(ModuleWriter.call('stale', fact!)))
      .map(r => [r.args[1]!, r.args[2]!] as const)]);
  }
  static postedLeads(campaign: CampaignView): readonly string[] {
    return this.posts.of(campaign.world, campaign.playerActor ?? 'party');
  }
  // Keep the declared posts while the same facts name their givers. The company's
  // recollection of a post changes independently as it travels.
  private static readonly posts = new PresenterNode<string, string[]>('posted leads', { read: Knowing.signs });
  private static signs(this: void, world: World, actor: string): string[] {
    const leads = new Set(DeclaredReads.optional(world, 'askedOf').map(r => r.args[0]!));
    if (!leads.size) { return []; }
    return (world.module.observations ?? []).flatMap(o => o.aspect === 'sign' && o.about
      && Knowing.posted(o.when, leads, actor) ? [o.about] : []);
  }
  // The sign is up until the company knows the lead that names whom to ask.
  private static posted(p: Predicate, leads: Set<string>, actor: string): boolean {
    if (p.kind === 'and') { return this.posted(p.left, leads, actor) || this.posted(p.right, leads, actor); }
    return p.kind === 'not' && p.value.kind === 'call' && p.value.name === 'knows'
      && p.value.args[0] === actor && leads.has(p.value.args[1]!);
  }
  // Striking out and following water cross the uncharted part of a wilderness directly.
  // Casting about can leave it only through the rule the act enables. A rest there is still a rest.
  offTrail(action: Operator): boolean {
    const actor = action.bindings?.actor;
    const module = this.world.module;
    if (!actor || !module.charts) { return false; }
    for (const change of action.success) {
      const { name, args } = change.call;
      if (name === 'at' && args[0] === actor && args[1] && HexBoundary.offTrail(module, args[1])) { return true; }
    }
    const here = Knowing.place(action.requires, actor);
    if (!here || !HexBoundary.offTrail(module, here)) { return false; }
    return action.success.some(c => c.kind === 'assert' && c.call.args[0] === actor && module.rules?.some(r =>
      Knowing.needs(r.when, c.call) && r.effects.some(e => e.kind === 'retract' && e.call.name === 'at'
        && e.call.args[0] === actor && e.call.args[1] === here)));
  }
  private static place(p: Predicate, actor: string): string | undefined {
    if (p.kind === 'and') { return Knowing.place(p.left, actor) ?? Knowing.place(p.right, actor); }
    return p.kind === 'call' && p.name === 'at' && p.args[0] === actor ? p.args[1] : undefined;
  }
  private static needs(p: Predicate, signal: Call): boolean {
    if (p.kind === 'and') { return Knowing.needs(p.left, signal) || Knowing.needs(p.right, signal); }
    return p.kind === 'call' && p.name === signal.name && p.args.length === signal.args.length
      && p.args.every((a, i) => a === signal.args[i]);
  }
}
