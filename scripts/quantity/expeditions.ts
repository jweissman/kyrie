import '../../src/boot/preload'; import { PlayTool } from '../../src/cli/play-tool';
import { Journey } from '../../src/session/journey';
import type { PlaySession } from '../../src/session/play-session';
import type { CampaignEvent } from '../../src/record/command-event';
import { HonestPlayer } from '../../test/support/honest-player';
import { QuantityPlaces } from './places';
import type { Battle } from '../../src/arena';
import { Tactics } from '../../src/tactics';
import { QuantityLadder, type Ladder } from './ladder';
import { QuantityDungeon } from './dungeon';
import { QuantityCaution } from './caution';
import { QuantityDescents, type Delver } from './descending'; import { QuantityCrypt, type Clearer } from './crypt';
import { QuantityStaging, type Stager } from './staging';
import { QuantityProvinces } from './provinces';
import { QuantityDays } from './days';
import { QuantityWay } from './way';
import { QuantityReturns } from './returns';
import { QuantityCare } from './care'; import { QuantityHands } from './hands'; import { QuantityWaits } from './waits';
import { QuantityTrace } from './expedition-trace'; import { QuantityPace } from './pace'; import { Played } from '../../test/support/played'; import { FavourAsked } from '../../test/support/favour-asked';

// Five expeditions on the reference seed (OR-1390, the economy review's Priority 0: doc/reviews/conflict-economy-
// boredom-stimulation.md §8, §9): a rung-3 player with an explicit policy, not a search.
// - Each expedition prepares in the town: rests at the shrine when hurt (or works for its keep), spends a level
//   gained, and buys a light, a ration, bandages and a firebomb when it can; and makes the stair below the woods
//   ready to go on from (QuantityStaging: its ledge searched, the one waiting there taken on).
// - It goes down into the dead place under the old woods (the first time by the page's gold, as a new life would).
// - It delves room by room as the delver does: whoever is there fought where its reckoning says no one would fall,
//   what lies about taken up, a room not yet been in first and deeper first, a way the page calls grave gone round,
//   a trap looked at, prodded and risked where it would not kill; else back by a way not yet taken from where it
//   stands; no deeper than one level more than the last expedition went, nor than one past the leader's level. It
//   is careful as a player reading the page is (QuantityCaution, OR-1860): never beside a band that could kill it,
//   what is heard drawn out before it is gone in on, a fight going badly broken off.
// - It turns back when anyone is below three fifths or has fallen, when what could kill it has met it twice, or after
//   so many steps; comes home, and sells what it found below.
// Every command is classed (decision, consequence, traversal, recovery, administration, exposition), and each return
// is set against the last: options newly legal where the company prepares and goes down, the world changed, facts
// learned, risk changed, what the town remembers. The review's disconfirming test is read from it: five trips whose
// preparations and approaches are the same.
export type Kind = 'decision' | 'consequence' | 'traversal' | 'recovery' | 'administration' | 'exposition';
// The answers to what is met below (OR-1392's grammars): fought, gone round, listened for, talked round, lied to,
// met by a calling's own way with its kind (OR-11383), warned off, asked, searched, a thing worked (a seal, a
// counterweight), a trap risked.
export type Answer = 'fight' | 'round' | 'listen' | 'talk' | 'lie' | 'art' | 'threaten' | 'ask' | 'search' | 'work'
  | 'risk';
// The policy's OR-1392 branches (off, the policy before it): words to a band that talks, a way listened at, a room
// searched.
export interface Policy { grammar: boolean }
export interface Trip {
  n: number; prepared: string[];
  approach: { attacks: number; traps: number; risked: number; avoided: number; deepest: number; turned: string };
  // How it met what it met below, each kind of answer once (Answer), in the order first used.
  answers: Answer[];
  // Where its routine moves (traversal and administration) were made, below or above; the watches it took; and the
  // rooms below the company has been in by its return (OR-1395: routine compressed without a fall in world time or in
  // the sense of where it is).
  routine: { below: number; above: number }; watches: number; rooms: number;
  // moves: the world's events, a journey's every leg one; presses: what was pressed, a journey one (the cold play's
  // count: the review's Wave 2, "record total presses"), and whether it went down by a way made sure (Descents).
  moves: Record<Kind, number>; presses: Record<Kind, number>; descended: boolean; coin: number; items: string[];
  invested?: number; fell: boolean;
  // The fights it began and the game minutes it took, town to town (QuantityDays: combats a game day).
  fights?: number; minutes?: number;
  changed: { options: number; world: number; learned: number; risk: number; memory: number };
}
export interface Watch { start(s: PlaySession): void; on(s: PlaySession, trips: readonly Trip[]): boolean }
export class QuantityExpeditions {
  static readonly seed = 's0';
  // The lives the ladder is read over (QuantityLadder.median): the reference seeds whose town is the reference game's.
  static readonly seeds = ['s0', 's4', 's7'];
  // And the lives its purse is read over besides (OR-10550): three were still a lottery. On 28 December s0's purse
  // after five trips read 295, 119 and 818 under changes that hardly touched a fight of the first level, and the median
  // of the three with it, where eleven lives read much the same each time (249, 217 and 140).
  static readonly wider = ['s1', 's2', 's3', 's5', 's6', 's9', 's10', 's11'];
  static readonly steps = 30;
  // Who makes them: the walks' warrior, or another of the reference game's four callings (the core's callings group).
  static as = 'human/warrior/Wenna';
  // And the origin its life begins in (QuantityEarnings begins each one creation offers).
  static origin = 'wanderer';
  // The gear the company goes down with, never sold (QuantityStaging.kept).
  static readonly kept = QuantityStaging.kept;
  static kind(id: string): Kind {
    if (/^(go\(|travel:)/.test(id)) { return 'traversal'; }
    if (/^(wait|take_lodging|work_keep|camp\(|rest|bed|.*_heal)/.test(id)) { return 'recovery'; }
    if (/^(light_item|douse|put_item|take_item|take_out|take_pile|equip_item|give_item|buy_(item|goods|lot)|haggle)/
      .test(id)) {
      return 'administration';
    }
    if (/^(sell_ware|sell_)/.test(id) || /_paid\b|_reward/.test(id)) { return 'consequence'; }
    if (/^(talk_to|look_closely|listen|read|search|study|examine|ask\()/.test(id) || !id.includes('(')) {
      return 'exposition';
    }
    return 'decision';
  }
  static policy: Policy = { grammar: true };
  // watch: a long-horizon runner's (scripts/soak), given the life as it begins and asked before each expedition
  // whether to go on (OR-7364: expeditions until the life ends or its cap).
  static async run(trips = 5, policy: Policy = { grammar: true }, seed = this.seed, watch?: Watch): Promise<Trip[]> {
    QuantityStaging.begins(seed); this.policy = policy;
    this.found = new Set();
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', seed, '--as', this.as,
      '--opening', 'none', '--origin', this.origin]));
    const s = journey.session, out: Trip[] = [], start = this.coin(s), wares = QuantityLadder.wares(s.campaign);
    watch?.start(s); QuantityPace.begin(`${seed} ${this.as}`);
    this.takes = QuantityDungeon.takes(s.campaign, 'region__s1_ud_site');
    let last = QuantityReturns.snapshot(s);
    const seen = new Map<string, Set<string>>();
    for (let n = 1; n <= trips && s.campaign.running && this.standing(s) && (watch?.on(s, out) ?? true); n++) {
      QuantityPace.trips(n); const trip = await this.trip(s, n, seen), now = QuantityReturns.snapshot(s);
      trip.changed = { ...trip.changed, ...QuantityReturns.compare(last, now) };
      out.push(trip);
      last = now;
    }
    this.ladder = QuantityLadder.of(start, wares, out); this.session = s;
    QuantityPace.end(`home, ${out.at(-1)?.approach.turned ?? 'no trip made'}`); return out;
  }
  // The town's wares and the purse at the start and each return, as the ladder reads them (OR-1125); and what each
  // level of the dungeon held to carry home before the first went down (OR-1129).
  // And the life the last run played, as it stands after its fifth return (QuantityProvinces reads on from it).
  static ladder?: Ladder; static session?: PlaySession;
  static takes: { id: string; take: number }[] = [];
  // Five expeditions in each life (the first, the seed's own, whose trips and takes are kept as read), the ladder read
  // over all of them.
  // And, after its fifth return, the authored adventures each life enters, led by the first town (QuantityProvinces).
  static async lives(seeds = this.seeds, wider: readonly string[] = []): Promise<{ trips: Trip[]; ladder: Ladder;
    takes: { id: string; take: number }[]; lives: Record<string, Trip[]>; entered: Record<string, number> }> {
    const ladders: Record<string, Ladder> = {}, lives: Record<string, Trip[]> = {};
    const entered: Record<string, number> = {};
    let first: { trips: Trip[]; takes: { id: string; take: number }[] } | undefined;
    for (const seed of seeds) {
      const trips = await this.run(5, { grammar: true }, seed);
      first ??= { trips, takes: this.takes };
      ladders[seed] = this.ladder!; lives[seed] = trips;
      QuantityPace.begin(`${seed} the provinces`); entered[seed] = await QuantityProvinces.enter(this.session!, seed); QuantityPace.end(`${entered[seed]} entered`);
    }
    for (const seed of wider) { await this.run(5, { grammar: true }, seed); ladders[seed] = this.ladder!; }
    return { ...first!, ladder: QuantityLadder.median(ladders), lives, entered };
  }
  // One expedition, from the town and back to it.
  private static async trip(s: PlaySession, n: number, seen: Map<string, Set<string>>): Promise<Trip> {
    const from = s.campaign.history.length, before = this.items(s), trip: Trip = { n, prepared: [], approach:
      { attacks: 0, traps: 0, risked: 0, avoided: 0, deepest: 0, turned: '' }, answers: [], routine: { below: 0, above: 0 }, watches: 0, rooms: 0, moves: this.zero(), presses: this.zero(), descended: false, coin: 0, items: [], fell: false,
      changed: { options: 0, world: 0, learned: 0, risk: 0, memory: 0 } };
    let options = 0;
    const began = this.watch(s), clock = QuantityDays.clock(s);
    this.tally = trip.routine; this.pressed = trip.presses; QuantityTrace.trip = n;
    if (n === 1) {
      const h = new HonestPlayer(s), at = s.campaign.history.length;
      for (let i = 0; i < 80 && s.campaign.running && this.here(s) !== 'region__s1_ud'; i++) {
        const from = s.campaign.history.length;
        if (!await h.step().catch(() => false)) { break; }
        // Whoever asks a favour is answered by the same player, or he would answer again from the page he had.
        await FavourAsked.put(s.campaign.history.slice(from), () => this.ids(s), x => h.glanced.perform(x));
      }
      for (const e of s.campaign.history.slice(at)) { trip.presses[this.kind(e.action)]++; }
      // And, come to the stair, made ready there as every later expedition is: the ledge searched, the one waiting
      // there asked and taken on (OR-2092: a lone mage of four hit points, gone straight on down, had fallen to the
      // first band she met; Lambert's fee is six coin, within a new life's purse).
      if (this.here(s) === QuantityStaging.stair) { await QuantityStaging.stage(s, this as unknown as Stager); }
    } else {
      options += this.offered(s, seen, 'region__s1_green');
      await this.prepare(s);
      options += this.offered(s, seen, 'region__s1_shop');
      // The crypt under the church cleared first, by a company told of it that has never been in its vault (OR-12263).
      await QuantityCrypt.clear(s, this as unknown as Clearer);
      // The stair below the woods made ready to go on from, where there is something there still to do (OR-1920).
      await QuantityStaging.stage(s, this as unknown as Stager);
      trip.descended = await QuantityDescents.descend(s, n - 1, this as unknown as Delver);
      if (!this.here(s).startsWith('region__s1_ud')) { await this.walk(s, 'region__s1_ud'); }
    }
    options += this.offered(s, seen, 'region__s1_ud');
    trip.prepared = this.items(s).filter(k => !before.includes(k));
    // No deeper than one level more than the last went, nor than one more than the leader's level (OR-8261: under the
    // SRD's awards s0's thief, still at the first level after four trips, took the veteran down to the deep's fourth
    // level and the company fell there to a band at full health; a careful player keeps a first-level life to the
    // first three).
    await this.delve(s, trip, Math.min(n - 1, this.leader(s) + 1));
    // Home: what was found sold to Trader 1, and the wonders among it to Trader 2, who keeps the chest.
    for (const room of ['region__s1_shop', 'region__s1_taproom']) {
      await this.walk(s, room);
      await this.sell(s);
    }
    for (const e of s.campaign.history.slice(from)) { trip.moves[this.kind(e.action)]++; }
    Object.assign(trip, QuantityDays.spent(s, from, clock));
    trip.coin = this.coin(s); trip.invested = QuantityStaging.invested.get(s) ?? 0;
    trip.watches = this.watch(s) - began;
    // The rooms under the town, past the stair: the deep's, and the crypt's under the church (DR-510).
    trip.rooms = s.campaign.world.related('been').filter(r => r.args[0] === 'party' && r.args[1] !== QuantityStaging.stair
      && QuantityPlaces.below(s.campaign, r.args[1]!)).length;
    trip.items = this.items(s);
    QuantityHands.came(s, trip);
    trip.fell = !this.standing(s); trip.changed.options = options;
    return trip;
  }
  // The town: hurt, drained or ready for a level, tended at the shrine (QuantityCare); then lights, a ration, bandages,
  // a firebomb and a draught, as the purse allows (QuantityStaging.buys).
  private static async prepare(s: PlaySession) {
    await QuantityCare.tend(s, this as unknown as Stager);
    // With no one left below to take on until first light, and the page saying so, a night slept (QuantityWaits).
    await QuantityWaits.sleep(s, this as unknown as Stager);
    await QuantityStaging.raise(s, this as unknown as Stager);
    // One more taken on where the last trip ended at what the company would not fight (QuantityHands, OR-10543).
    await QuantityHands.take(s, this as unknown as Stager);
    await QuantityStaging.buy(s, this as unknown as Stager);
  }
  // Down below, as the delver goes: until anyone is down to half, or so many steps.
  private static async delve(s: PlaySession, trip: Trip, most: number) {
    const avoided: string[] = [];
    try { await this.down(s, trip, most, avoided); } finally {
      trip.approach.avoided = avoided.length;
      if (avoided.length && !trip.answers.includes('round')) { trip.answers.push('round'); }
    }
  }
  private static async down(s: PlaySession, trip: Trip, most: number, avoided: string[]) {
    const been = new Set<string>(), tried = new Set<string>(), sought = new Set<string>(), shunned = new Set<string>();
    const place = QuantityPlaces.place(s.campaign, 'region__s1_ud'), stood = QuantityCaution.standing(s);
    const met = { n: 0 }, arrival = { room: '', bands: new Set<string>() };
    for (let i = 0; i < this.steps; i++) {
      if (!s.campaign.running || !this.standing(s)) { trip.approach.turned = 'fell'; return; }
      if (QuantityCaution.fallen(s, stood)) { trip.approach.turned = 'fallen'; return; }
      if (QuantityCare.hurt(s, 0.6) && !await QuantityCaution.mend(s, id => this.act(s, id))) { trip.approach.turned = 'hurt'; return; }
      if (QuantityCaution.blind(s, this.ids(s))) { trip.approach.turned = 'dark'; return; }
      const here = this.here(s);
      been.add(here);
      trip.approach.deepest = Math.max(trip.approach.deepest, this.depth(s, here));
      const next = this.next(s, { place, been, tried, most, avoided, sought, shunned, met, arrival });
      if (!next) { trip.approach.turned = met.n > 1 ? 'beyond' : 'nothing on'; return; }
      tried.add(next);
      if (next.startsWith('attack(')) { trip.approach.attacks++; }
      if (/^(look_closely|prod|hook)/.test(next)) { trip.approach.traps++; }
      if (next.startsWith('risk(')) { trip.approach.risked++; }
      const answer = this.answer(next);
      if (answer && !trip.answers.includes(answer)) { trip.answers.push(answer); }
      const fled = this.fled.n, into = next.startsWith('go(') ? /,([^,)]+)\)$/.exec(next)?.[1] ?? here : here;
      await this.act(s, next);
      // A room a fight was run from is kept out of on this trip, as one a band that could kill came to is (OR-2092:
      // s0's mage and Lambert, run from the gnolls in the robbers' camp, had walked straight back in, and both fell).
      if (this.fled.n > fled) { shunned.add(into); }
    }
    trip.approach.turned = 'steps';
  }
  private static next(s: PlaySession,
    at: { place?: string; been: Set<string>; tried: Set<string>; most: number; avoided: string[];
      sought: Set<string>; shunned: Set<string>; met: { n: number }; arrival: { room: string; bands: Set<string> } }) {
    // Whoever is there is fought where the company's own reckoning says it would not fall (slight, fair or hard, and
    // not mortal); one it says could end a life is gone round.
    const ids = this.ids(s), c = s.campaign, attacks = ids.filter(id => id.startsWith('attack('));
    const beyond = new Set(attacks.filter(id => QuantityCaution.mortal(s, QuantityCaution.band(id))));
    at.avoided.push(...[...beyond].filter(id => !at.avoided.includes(id)));
    const fight = attacks.find(id => !beyond.has(id));
    if (fight) { return fight; }
    // In the dark, a light lit before anything else: what lies in a dark room is not seen, and a company that lit a
    // torch only once it had nowhere else to go had walked past the halls' newcomers' things where they fell.
    const light = QuantityCaution.light(s, ids);
    if (light) { return light; }
    const words = this.policy.grammar ? this.words(Journey.of(s).choices(), at.tried, g => QuantityCaution.mortal(s, g))
      : undefined;
    if (words) { return words; }
    // One that could kill the company here, not talked round, that came or comes at it: stepped back from toward the
    // way out (met a second time, home); one that warns it off, left by any way at once (QuantityCaution.away).
    const away = QuantityCaution.away(s, [...beyond], at), back = QuantityCaution.back(s, ids, 'region__s1_ud');
    if (away === 'home' || away === 'back') { return away === 'back' ? back : undefined; }
    // What lies about taken up, and never where the company is leaving; and a lock that somebody has a hand for tried,
    // once, by a company that could take what it breathes out (OR-13003).
    const taken = away === 'leave' ? undefined
      : this.gather(s, ids, at.tried) ?? (QuantityCare.whole(s) ? this.lock(ids, at.tried) : undefined);
    if (taken) { return taken; }
    // A way the page says is grave (it could be lost, what lies in wait there) is gone round, not into.
    // So is a way into a room whose dwellers the page reckons, by the sound of them, could end a life if drawn out.
    const dread = QuantityCaution.dreaded(s, ids);
    const grave = new Set(Journey.of(s).choices().filter(x => x.grave || (x.command.startsWith('go(')
      && dread.has(/,([^,)]+)\)$/.exec(x.command)?.[1] ?? ''))).map(x => x.command));
    at.avoided.push(...ids.filter(id => grave.has(id) && id.startsWith('go(') && !at.avoided.includes(id)));
    const ways = ids.filter(id => id.startsWith('go(') && !grave.has(id))
      .map(id => ({ id, to: /,([^,)]+)\)$/.exec(id)?.[1] ?? '' }))
      // On from the stair's foot, never back into the crypt it was come down by (DR-510: gone in and out of the vault
      // again, s0's company had found nothing to do on its second trip, and on every one after).
      .filter(w => w.to.startsWith('region__s1_ud_') && QuantityPlaces.place(c, w.to) === at.place && this.depth(s, w.to) <= at.most
        && !at.shunned.has(w.to));
    // Listened for first where a way can be listened at (the halls' sounds): one that tells of what lies in wait is
    // gone round by the grave branch above, once heard.
    const listen = this.policy.grammar ? ids.find(id => id.startsWith('listen(') && !at.tried.has(id)) : undefined;
    const ever = new Set(c.world.related('been').filter(r => r.args[0] === 'party').map(r => r.args[1]!));
    const seek = this.seek(s, { ways, ever, sought: at.sought, depth: this.depth(s, this.here(s)) });
    const on = this.onward(ways, { now: at.been, ever, depth: new Map(ways.map(w => [w.to, this.depth(s, w.to)])),
      ...listen ? { listen } : {}, ...seek ? { seek } : {} });
    if (away === 'leave') { return on?.startsWith('go(') ? on : back; }
    if (on) { return QuantityCaution.ahead(ids, at.tried, on, QuantityCare.whole(s)); }
    // A trap is risked only where the page says it would not kill, and never into a band that could end a life.
    const deadly = new Set(Journey.of(s).choices().filter(x => /could kill/.test(x.label)).map(x => x.command));
    for (const id of ids.filter(x => x.startsWith('risk(') && QuantityCaution.crossesInto(s, x))) { deadly.add(id); }
    return ['look_closely(', 'prod(', 'hook', 'change_thing(', 'risk(', 'light_item(', ...this.policy.grammar ? ['search('] : []]
      .map(v => ids.find(id => id.startsWith(v) && !at.tried.has(id) && !grave.has(id) && !deadly.has(id)))
      .find(Boolean) ?? QuantityCaution.ahead(ids, at.tried, this.least(ways, at));
  }
  // A band the reckoning says could end a life is answered, before it is gone round, by whichever of the page's ways
  // with it has the best odds (talking round, then a calling's own way or a lie, then a warning, where they are as
  // good); and one that lets the company be is asked what it knows.
  // A calling's own way past a band (OR-11383: beasts driven off, the office said for the dead) stands on the page in
  // the lie's place, and is the one way with a band that does not talk. The policy had not known it, and s0's
  // company, offered it at likely before a band that could fell them, had backed out by the way it came (OR-11921). The
  // office is said at a door too, of the dead in the next room: asked only of those that could end a life (mortal),
  // since what the company would beat it draws out and fights.
  static readonly odds = ['sure', 'likely', 'an even chance'];
  static readonly ways = ['talk_round(', 'try_art(', 'office_at(', 'pass_off(', 'face_down('];
  static words(offered: readonly { command: string; label: string }[], tried: Set<string>,
    mortal?: (group: string) => boolean): string | undefined {
    const verbs = this.ways;
    const ask = offered.find(c => /_tells$/.test(c.command) && !tried.has(c.command));
    if (ask) { return ask.command; }
    return offered.filter(c => verbs.some(v => c.command.startsWith(v)) && this.rank(c.label) >= 0
      && (!c.command.startsWith('office_at(') || !mortal || c.command.slice(10, -1).split(',').some(mortal)))
      .sort((a, b) => this.rank(a.label) - this.rank(b.label)
        || verbs.findIndex(v => a.command.startsWith(v)) - verbs.findIndex(v => b.command.startsWith(v)))[0]?.command;
  }
  private static rank(label: string): number { return this.odds.findIndex(o => label.includes(`· ${o}`)); }
  // What lies about is taken up (a thing found, a thing in a pack or a chest, the coins gathered), once each, but the
  // gear the company goes down with: read by the act, not its words (the page draws a find's row as "Take" under the
  // thing's name, and a policy reading "Collect" had taken up nothing but coins: OR-1620).
  // Nor what lies in the lair of one the reckoning says could end a life, while it is able and has not let the company
  // be: the king's crown, lifted from his grave while he kept to his refuge, had brought him out on the fifth
  // expedition, and the company fell.
  static loot(offered: readonly { command: string; label: string }[], tried: Set<string>,
    kind: (act: string) => string, guarded?: (act: string) => boolean): string | undefined {
    return offered.find(x => (/^(take_item|take_out)\(/.test(x.command) || x.label.startsWith('Gather up'))
      && !tried.has(x.command) && !this.kept.test(kind(x.command)) && !guarded?.(x.command))?.command;
  }
  // The catch of a chest or a casket, worked by a hand for locks, or a spell that finds catches (rooms.kyrt's
  // {id}_pick): a calling's own way, on the page for those alone who have it. The reader had known no such row:
  // talirawe's thief, on the second outing, stood before two of them, listened at each, and went on (OR-13003).
  static lock(ids: readonly string[], tried: Set<string>): string | undefined {
    return ids.find(id => /_(casket|order)_pick(\(|$)/.test(id) && !tried.has(id));
  }
  // A pile of two finds or more taken up in one act, where the page offers it (OR-1870: never what lies in a lair; its
  // command is the same in every room: tried in this one, by where), else a thing at a time.
  private static gather(s: PlaySession, ids: readonly string[], tried: Set<string>): string | undefined {
    const pile = ids.find(id => id.startsWith('take_pile(') && !tried.has(`${this.here(s)}:${id}`));
    if (pile) { tried.add(`${this.here(s)}:${pile}`); for (const f of this.pile(s)) { this.found.add(f); } return pile; }
    const loot = this.loot(Journey.of(s).choices(), tried, act => this.kindOf(s, act), act => this.guarded(s, act));
    if (loot) { this.found.add(this.itemOf(loot)); }
    return loot;
  }
  // What a pile taken up here holds: each thing the rules call loose here (data/rules/belongings.kyr).
  private static pile(s: PlaySession): string[] {
    const w = s.campaign.world, here = this.here(s);
    return w.related('at').filter(r => r.args[1] === here
      && w.test({ kind: 'call', name: 'loose', args: [r.args[0]!, 'party', here] })).map(r => r.args[0]!);
  }
  private static guarded(s: PlaySession, act: string): boolean {
    const w = s.campaign.world, item = this.itemOf(act), where = w.one('at', item) ?? w.one('at', w.one('inside', item) ?? '');
    return !!where && w.related('lair').some(r => r.args[1] === where
      && w.test({ kind: 'call', name: 'able', args: [r.args[0]!] })
      && !w.test({ kind: 'call', name: 'tolerates', args: [r.args[0]!, 'party'] }) && QuantityCaution.mortal(s, r.args[0]!));
  }
  // The way on: a room never yet been in, on any expedition, deeper first (the halls' well and mourners' hall lay
  // beside the way through, and a company that took the way through each time never went in: OR-1620); else a level's
  // way through, known and unchanged (DeepKnown, OR-1448), taken in one act, not room by room; else a room not been in
  // on this one, deeper first. Where a way can be listened at, it is listened at before a room is gone into.
  // Else, before the way through, the first step toward a room of this level never been in, by rooms that have
  // (seek): the halls' well, passed by off the long gallery on the way down, had never been gone into (OR-1622).
  static onward(ways: { id: string; to: string }[],
    at: { now: Set<string>; ever: Set<string>; depth: Map<string, number>; listen?: string; seek?: string }):
    string | undefined {
    const fresh = this.deepest(ways.filter(w => !at.now.has(w.to) && !at.ever.has(w.to)), at.depth);
    if (fresh) { return at.listen ?? fresh.id; }
    if (at.seek) { return at.seek; }
    const through = ways.find(w => /^go\([^,]*_through,/.test(w.id) && !at.now.has(w.to));
    if (through) { return through.id; }
    const unseen = this.deepest(ways.filter(w => !at.now.has(w.to)), at.depth);
    return unseen ? at.listen ?? unseen.id : undefined;
  }
  // The first step toward the nearest room of the level the company is on that it has never been in, each sought
  // once an expedition: by a way offered and not grave, and so gone round where the way to it is.
  private static seek(s: PlaySession, at: { ways: { id: string; to: string }[]; ever: Set<string>; sought: Set<string>;
    depth: number }): string | undefined {
    const c = s.campaign, here = this.here(s), level = c.module.entities.find(e => e.id === here)?.space?.parent;
    const rooms = c.module.entities.filter(e => e.space?.parent === level && e.space?.kind === 'room' && !at.ever.has(e.id)
      && !at.sought.has(e.id)).map(e => e.id);
    const routes = rooms.map(r => ({ r, way: this.route(c, here, r) })).filter(x => x.way.length > 0)
      .sort((a, b) => a.way.length - b.way.length);
    for (const { r, way } of routes) {
      const step = at.ways.find(w => w.id === `go(${way[0]![0]},${way[0]![1]})`);
      if (step) { at.sought.add(r); return step.id; }
    }
    return undefined;
  }
  private static route(c: PlaySession['campaign'], from: string, to: string): [string, string][] {
    try { return Journey.way(c.world, from, to); } catch { return []; }
  }
  private static deepest(ways: { id: string; to: string }[], depth: Map<string, number>) {
    return [...ways].sort((a, b) => (depth.get(b.to) ?? 0) - (depth.get(a.to) ?? 0))[0];
  }
  static answer(id: string): Answer | undefined {
    const by: [RegExp, Answer][] = [[/^attack\(/, 'fight'], [/^listen\(/, 'listen'], [/^talk_round\(/, 'talk'],
      [/^pass_off\(/, 'lie'], [/^(try_art|office_at)\(/, 'art'], [/^face_down\(/, 'threaten'], [/_tells$/, 'ask'],
      [/^search\(/, 'search'], [/^change_thing\(|_pick(\(|$)/, 'work'], [/^risk\(/, 'risk']];
    return by.find(([re]) => re.test(id))?.[1];
  }
  // Home: what was found below sold, each valuable first, but for the things the company goes down with (kept) and
  // whatever the life set out with (OR-13000): the thieves and the monks had sold their armour, their arms and their
  // tools at the first homecoming, which made up nine tenths of two first purses, and gone down again without them.
  private static async sell(s: PlaySession) {
    for (let i = 0; i < 20; i++) {
      const sale = this.sale(this.ids(s), act => this.kindOf(s, act));
      if (!sale || !await this.act(s, sale)) { return; }
    }
  }
  static sale(ids: readonly string[], kind: (act: string) => string): string | undefined {
    return ids.find(id => id.startsWith('sell_valuable('))
      ?? ids.find(id => id.startsWith('sell_ware(') && this.found.has(this.itemOf(id)) && !this.kept.test(kind(id)));
  }
  // Way by way (QuantityWay.walk).
  private static walk(s: PlaySession, to: string): Promise<void> {
    return QuantityWay.walk(s, to, this as unknown as Delver);
  }
  private static async act(s: PlaySession, id?: string): Promise<CampaignEvent | undefined> {
    if (!id) { return undefined; }
    try {
      const on = QuantityPlaces.side(s.campaign, this.here(s)), from = s.campaign.history.length;
      const f = QuantityTrace.forecast(s, id), event = await Played.leg(s, id, b => Promise.resolve(this.fight(b)));
      QuantityTrace.said(s, id, f); this.pressed[this.kind(id)]++;
      for (const e of s.campaign.history.slice(from)) {
        if (['traversal', 'administration'].includes(this.kind(e.action))) { this.tally[on]++; }
      }
      // Whoever goes along and asks a favour is answered (OR-11135): left, the first hand taken on died of his bite.
      await FavourAsked.put(s.campaign.history.slice(from), () => this.ids(s), x => this.act(s, x));
      return event;
    } catch { return undefined; }
  }
  // A fight fought by the company's own tactics, and run from once it goes badly (QuantityCaution.flees).
  static readonly fled = { n: 0 };
  private static fight(b: Battle) {
    const legal = b.legalCommands(), flee = legal.find(c => c.ability === 'flee');
    const steady = QuantityCaution.steady.bind(QuantityCaution, b);
    if (flee && !QuantityWay.cornered && QuantityCaution.flees(b.state.combatants, b.events, steady)) {
      this.fled.n++;
      return flee;
    }
    return Tactics.choose(b.state, b.plain(legal));
  }
  // The options newly legal at a place since the company was last there (its commands, item ids aside).
  private static offered(s: PlaySession, seen: Map<string, Set<string>>, place: string): number {
    if (this.here(s) !== place) { return 0; }
    // The company's own things come and go as it carries them: what is offered for them is not a new option.
    // Nor is the hour's (waiting for light or dark), nor the same option again for each member of the company or each
    // of a ware's stock.
    const own = /^(light_item|douse|put_item|take_item|take_out|equip_item|transfer_item|give_item|sell_ware|wait_for)/;
    const now = new Set(this.ids(s).filter(id => !own.test(id))
      .map(id => id.replace(/,?(region|origin)__member_\w+/g, '').replace(/_\d+\b/g, '')));
    const was = seen.get(place);
    seen.set(place, new Set([...was ?? [], ...now]));
    return was ? [...now].filter(id => !was.has(id)).length : 0;
  }
  // The rows the page offers, as the page's journey reads them from its screen (never asked for outside the frame).
  private static ids(s: PlaySession): string[] { return Journey.of(s).choices().map(c => c.command); }
  private static here(s: PlaySession): string { return s.campaign.world.one('at', 'party') ?? ''; }
  static tally = { below: 0, above: 0 }; static pressed: Record<Kind, number> = this.zero();
  // The leader's level, as their sheet says it.
  private static leader(s: PlaySession): number {
    const r = s.campaign.readout;
    return r.creatures.find(c => c.id === r.partyIds[0])?.base.level ?? 1;
  }
  private static watch(s: PlaySession): number {
    return s.campaign.world.number({ kind: 'call', name: 'watch', args: ['clock'] });
  }
  private static coin(s: PlaySession): number {
    return s.campaign.world.number({ kind: 'call', name: 'quantity', args: ['party', 'gold'] });
  }
  private static items(s: PlaySession): string[] {
    const w = s.campaign.world;
    return w.related('ownedItem').filter(r => /region__member_party|region__party/.test(r.args[1]!) || r.args[1] === 'party')
      .map(r => w.one('itemKind', r.args[0]!) ?? r.args[0]!).sort();
  }
  // The thing an act is about (its first argument), and its kind.
  private static itemOf(act: string): string { return /^\w+\(([^,)]+)/.exec(act)?.[1] ?? ''; }
  private static kindOf(s: PlaySession, act: string): string {
    const item = this.itemOf(act);
    return s.campaign.world.one('itemKind', item) ?? (item.includes('__') ? item.replace(/^.*__/, '') : '');
  }
  // What the company took up below, sold at home as its own.
  static found = new Set<string>();
  private static depth(s: PlaySession, room: string): number {
    const level = s.campaign.module.entities.find(e => e.id === room)?.space?.parent;
    const levels = s.campaign.module.entities.filter(e => e.space?.kind === 'level' && e.id.startsWith('region__s1_ud'));
    return Math.max(0, levels.findIndex(e => e.id === level));
  }
  // Else the way to the room of the place been in fewest times, once from each room: back toward what is unseen.
  private static least(ways: { id: string; to: string }[], at: { been: Set<string>; tried: Set<string> }) {
    return ways.find(w => !at.tried.has(w.id))?.id;
  }
  private static standing(s: PlaySession): boolean {
    const c = s.campaign;
    return c.readout.creatures.some(k => c.readout.partyIds.includes(k.id) && k.state.hp > 0);
  }
  private static zero(): Record<Kind, number> {
    return { decision: 0, consequence: 0, traversal: 0, recovery: 0, administration: 0, exposition: 0 };
  }
}

if (import.meta.main) {
  QuantityPace.set(); const grammar = !process.argv.includes('--before'), at = process.argv.indexOf('--seed');
  const seed = at > 0 ? process.argv[at + 1]! : QuantityExpeditions.seed;
  const n = Number(process.argv[process.argv.indexOf('--trips') + 1]) || 5;
  for (const t of await QuantityExpeditions.run(n, { grammar }, seed)) { console.log(JSON.stringify(t)); }
  console.log(JSON.stringify({ takes: QuantityExpeditions.takes, ladder: QuantityExpeditions.ladder?.coin }));
}
