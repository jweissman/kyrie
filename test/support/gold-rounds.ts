import { EngineHost } from '../../web/engine/engine-host';
import type { CreationChoice } from '../../src/creation/creation-flow';
import { HonestPlayer } from './honest-player';
import { LedAgain } from '../../src/presentation/led-again';
import { GoldSaid } from '../../src/presentation/gold-said';
import type { Glance } from '../../src/presentation/glance-types';
import type { Screen } from '../../src/presentation/screen-types';
import { GoldBreach } from './gold-breach';
import { GoldPeeks, type Peek } from './gold-peeks';
import { Earned, ModuleWriter } from 'kyr-lang';
import { Undertakings } from '../../src/presentation/undertakings';
import { Passages } from '../../src/presentation/passages';
import type { Campaign } from '../../src/campaign/campaign';
import standings from '../../data/standing/standings.json';
import { ToldContract, type ToldKind } from './told-contract';
import { TurnContract } from './turn-contract';
import { PlaceShelter } from '../../src/place-shelter';
import { Journey } from '../../src/session/journey';
import { ScreenModel } from '../../src/ui/screen-model';
import { PlayerView } from '../../src/presentation/player-view';
import { WaysShown } from './ways-shown';
import { AdventureCensus, type Step } from '../../scripts/adventure-census';
import { FictionalTime } from '../../src/time/fictional-time';
import { GeneratedWorld } from './generated';

// The gold followed over many lives (OR-2430): sixteen lives made as creation makes them, eight on s0 and eight on
// seven other seeds (sample), each followed by the page's leads alone (HonestPlayer) for so many moves. What is read is
// whether the gold ever goes round: two places between which the company is led back and forth more than twice with
// nothing happened between (LedAgain's mark), or the page leading with nothing and saying nothing of why (a frontier
// said, "What is left of the barrow lies past more than the company can take", is true).
// installed: the modules the life's world holds at its end (an adventure entered is installed: Frontier.province).
// breaches: each turn where the gold broke its contract (see breach). ended: whether the life ended where the
// gold led it, or in a fight the page had not marked: an end met on a way it left ungilded and said was a hard fight is
// the walker's own choice (risked).
// lost: each open way on not yet taken that a page had by no name (WaysShown, OR-10864), once a place and way.
// turned: each way the gold led by to a place whose gold was the way straight back, the story unmoved (OR-10863).
// peeks: each room of a site the gold led into and straight back out of (GoldPeeks, OR-13521).
// told: each breach of the telling's contract (ToldContract, OR-10066), by the move it came at: reported, held by the
// experience gate's ratchet over a few lives (Quality's told), not by the gold's specs.
export interface Rounds {
  life: string; day: number; places: string[]; rounds: string[]; stopped?: string; installed: string[];
  breaches: string[];
  lost: string[]; turned: string[]; peeks: Peek[]; ended: boolean;
  told: { move: number; kind: ToldKind; said: string }[];
  // The moves an aim was followed at, whose gold was read: a life of none is no witness for the gold (OR-13829).
  judged: number }
// opening: the stock opening asked for, where a life the owner played began in one its seed no longer draws (owner10's
// oubliette, since the hole is drawn beside it: OR-7913).
// origin: the origin it was given at its first page, where the owner's life had one (OR-8551: tazegoze's map), begun
// with no opening, as the page began it then.
// reason: its reason for coming, chosen as it is made, where the spec is of a life someone played: the reasons a
// country holds are dealt by their number, and one more of them (the wager's, 28 December) deals every life another.
// presenting: he, she or they, as creation asks it first; she where it is not said.
// level: the level it begins at, where an origin is given (a life of the fourth has the map of the land: DR-409).
// past: how many times it is carried on past a stop the page said: the company lets the day or the night go by, and
// follows on (OR-8551: what the owner saw came on that life's second day).
export interface Life { seed: string; standing: string; calling: string; opening?: string; origin?: string;
  reason?: string; past?: number; level?: number; presenting?: 'she' | 'he' | 'they';
  // The first town's hires set aside (GeneratedWorld.unhired).
  unhired?: true }
export class GoldRounds {
  // The lives followed, no two the same: twenty had been made on s0 by turns of presenting, standing and calling, of
  // which a standing that takes its own calling, and a presenting that changes no step, left twelve walks, five of them
  // walked two or three times over; and what the first country's other draws would have shown was never seen. Walked on
  // seven more seeds, eight lives found six defects at once (26 December, OR-11860).
  static readonly sample: readonly Life[] = [
    { seed: 's0', standing: 'hero', calling: 'warrior' }, { seed: 's0', standing: 'commoner', calling: '', presenting: 'he' },
    { seed: 's4', standing: 'hero', calling: 'thief' }, { seed: 'talirawe', standing: 'hero', calling: 'mage' },
    { seed: 's0', standing: 'hero', calling: 'mage', presenting: 'they' }, { seed: 's0', standing: 'aristocrat', calling: '' },
    { seed: 'kite', standing: 'hero', calling: 'monk' }, { seed: 's1', standing: 'hero', calling: 'ranger' },
    { seed: 's0', standing: 'hero', calling: 'thief', presenting: 'he' }, { seed: 's0', standing: 'prince', calling: 'mage' },
    { seed: 's2', standing: 'prince', calling: 'warrior' }, { seed: 's7', standing: 'hero', calling: 'warrior' },
    { seed: 's0', standing: 'hero', calling: 'ranger', presenting: 'they' }, { seed: 's0', standing: 'hero', calling: 'monk' },
    { seed: 's9', standing: 'aristocrat', calling: '' }, { seed: 'kite', standing: 'commoner', calling: '' }];
  // Four of the sample, from the one given, followed for eighty moves: every round, silent stop and breach of theirs,
  // and every second room of a site looked into and left past an open way deeper (GoldPeeks, OR-13521).
  static async four(from: number): Promise<string[]> {
    const found: string[] = [];
    for (const life of this.sample.slice(from, from + 4)) {
      const r = await this.walk(life, 80);
      found.push(...[...r.rounds, ...r.stopped ? [r.stopped] : [], ...r.breaches, ...GoldPeeks.twice(r.peeks),
        ...r.judged ? [] : [`its gold was judged at none of its ${r.places.length} moves`]]
        .map(x => `${r.life}: ${x}`));
    }
    return found;
  }
  // A life begun, as creation makes it.
  static async begun(given: Life): Promise<{ host: EngineHost; life: string }> {
    const host = new EngineHost(() => undefined), choose = (step: CreationChoice, value: string) =>
      host.handle({ kind: 'creation', step, value });
    if (given.origin) {
      await host.handle({ kind: 'begin', campaign: 'world', seed: given.seed, origin: given.origin, opening: 'none',
        party: [{ name: 'Randal', raceId: 'human', classId: given.calling, ...given.level ? { level: given.level } : {} }] });
      if (given.unhired) { GeneratedWorld.unhired(host.played!); }
      return { host, life: `${given.seed}: ${given.origin} ${given.calling}, ${host.played!.campaign.module.id}` };
    }
    await host.handle({ kind: 'world', seed: given.seed });
    await host.handle({ kind: 'creation' });
    const { standing } = given;
    await choose('presenting', given.presenting ?? 'she');
    if (standing !== 'hero') { await choose('standing', standing); }
    // A standing that takes its own calling (a house's heir its noble, a commoner the commoner's: OR-8850) is not
    // asked one.
    const own = standings.standings.some(x => x.id === standing && 'calling' in x && x.calling);
    const calling = own ? '' : given.calling;
    if (calling) { await choose('calling', calling); }
    if (given.reason) { await choose('origin', given.reason); }
    await host.handle({ kind: 'set-out', ...given.opening ? { opening: given.opening } : {} });
    return { host, life: `${given.seed}: ${standing} ${calling || 'heir'}, ${host.played!.campaign.module.id}` };
  }
  // One life followed for so many moves (of the sample, or one the owner played: OR-8094).
  static async walk(given: Life, moves: number): Promise<Rounds> {
    const { host, life } = await this.begun(given), s = host.played!, c = s.campaign, h = new HonestPlayer(s);
    const places: string[] = [], marks: number[] = [];
    let stopped: string | undefined;
    const breaches: string[] = [], frontiers: (string | undefined)[] = [];
    const contract = new ToldContract(), told: Rounds['told'] = [];
    let was: ReturnType<typeof GoldBreach.led> | undefined, risked = false, tired = false;
    // Each question its fights ask held to what is told of their turns too (OR-10871, OR-10872).
    h.glanced.watching = how => TurnContract.held(c, how, said => {
      if (told.at(-1)?.said !== said) { told.push({ move: places.length - 1, kind: 'untold', said }); }
    });
    const lost = new Set<string>(), turned: string[] = [], peeks = new GoldPeeks();
    let past = given.past ?? 0, judged = 0;
    for (let n = 0; n < moves && c.running; n++) {
      places.push(c.world.one('at', 'party') ?? ''); marks.push(LedAgain.of(c).mark);
      const from = c.history.length, snapshot = PlayerView.observe(c);
      peeks.turn(c, h.glanced);
      contract.before(h.glanced.screen);
      const k = h.glanced.glance.continuance;
      risked = k?.kind !== 'gilded' && !!h.glanced.glance.acts[0]?.marks?.some(m => m.kind === 'fight'
        && ['hard', 'grave', 'deadly'].includes(m.danger ?? ''));
      frontiers.push(k?.kind === 'frontier' ? k.said ?? '' : undefined);
      const broke = this.breach(c, h.glanced.glance, h.glanced.screen);
      judged += Undertakings.followed(c) ? 1 : 0;
      const denied = was && GoldBreach.denied(c, was, h.glanced.glance);
      breaches.push(...[broke, denied].flatMap(b => b ? [`move ${n} at ${places.at(-1)}: ${b}`] : []));
      for (const way of WaysShown.lost(h.glanced)) { lost.add(`${places.at(-1)}: ${way}`); }
      const weary = !!h.glanced.glance.need?.includes('Weary');
      const back = weary && !tired ? undefined : this.turned(h.glanced.glance, was, { places, marks });
      tired = weary;
      turned.push(...back ? [`move ${n}: ${back}`] : []);
      was = GoldBreach.led(c, h.glanced.glance);
      try {
        // Nothing led, with no frontier said (what stands, what is needed): a silent stop, never a truthful one.
        const going = await h.step();
        told.push(...contract.turn(c, { from, snapshot, screen: ScreenModel.build(c) })
          .map(b => ({ move: n, kind: b.kind, said: ToldContract.said(b) })));
        if (!going) {
          // Said, where the page says what stands (a frontier) or that nothing is left to lead (GoldSaid.quiet).
          const g = h.glanced.glance, said = g.continuance?.kind === 'frontier' || !!g.need?.includes(GoldSaid.quiet);
          stopped = said ? undefined : h.log.at(-1);
          if (!said || past-- <= 0 || !(await this.waited(h))) { break; }
        }
      } catch (e) { stopped = (e as Error).message; break; }
    }
    return { life, places, day: FictionalTime.day(c.elapsed), rounds: this.rounds(places, marks),
      ...stopped ? { stopped } : {},
      installed: c.installed, breaches: [...breaches, ...this.stalls(frontiers, marks)], lost: [...lost], turned,
      peeks: peeks.found, ended: !c.running && !risked, told, judged };
  }
  // One life followed until it stands somewhere the walk is for (in an adventure: OR-8125), or its moves are done, or
  // the page leads with nothing: where it came, after how many moves; and how far toward an adventure it had come at
  // most (AdventureCensus.step, DR-385), with the move it first came so far at; fell: whether the company did. Moves
  // under the ground are not counted (up to as many again): a life busy with the deep of its own town is not adrift.
  // busy: whether its steps ran out so, more of them under the ground than a walk's own moves, the page leading on.
  static async until(life: Life, moves: number, there: (place: string) => boolean):
    Promise<{ life: string; at: string; moves: number; step: Step; since: number; fell: boolean; busy: boolean }> {
    const { host, life: name } = await this.begun(life), s = host.played!, c = s.campaign, h = new HonestPlayer(s);
    const at = () => c.world.one('at', 'party') ?? '';
    let n = 0, all = 0, step: Step = 'none', since = 0;
    for (; ; all++) {
      const now = AdventureCensus.step(at(), Undertakings.held(c).map(o => o.id), Undertakings.followed(c)?.id);
      if (AdventureCensus.further(now, step)) { step = now; since = n; }
      const below = PlaceShelter.of(c, at()) === 'underground';
      if (n >= moves || all >= 2 * moves || !c.running || there(at()) || !(await h.step())) { break; }
      n += below ? 0 : 1;
    }
    return { life: name, at: at(), moves: n, step, since, fell: !c.running,
      busy: c.running && all >= 2 * moves && n < moves };
  }
  // An aim across the hex, in a life that has the map of the land (one of the fourth level: OR-8852, OR-11254): the
  // opening walked by the page's leads, then told of the first work whose site lies across the hex from there (a
  // harness's reach), its aim followed by the page's leads for up to sixty moves, until a journey is set out on (see
  // test/gold-rounds-b). Or, till 'in', for up to a hundred and sixty, until the company stands within the work (its
  // _floor, whatever its way in wants, OR-8980); within: the move it came there, or -1; far: whether what keeps it was
  // said before (OR-10761), on a page that led nothing or beside what it led with in the meantime, as either is drawn
  // (AimAnswer.needed): in the village there is always something else to lead with (DR-510, 28 December).
  static async across(life: Life, till: 'set' | 'in' = 'set'): Promise<{ work: string; mapped: boolean; set: boolean;
    within: number; far: boolean; breaches: string[]; log: string[] }> {
    const { host } = await this.begun(life), s = host.played!, c = s.campaign;
    let h = new HonestPlayer(s);
    // The opening's aims are its own modules'; the country's (region__), which one of them may lead on into (OR-10865),
    // is past it.
    const opening = () => /^(?!region__)/.test(Undertakings.followed(c)?.id ?? 'region__');
    for (let n = 0; n < 60 && c.running && opening(); n++) { if (!(await h.step())) { break; } }
    const here = c.world.one('at', 'party') ?? '';
    // The first work whose site lies across the hex from where the opening left the company.
    const work = (c.module.objectives ?? []).map(o => o.id).filter(id => /__w\d+_sought$/.test(id))
      .find(id => Passages.leaves(c.module, here, [id.replace(/_sought$/, '')])) ?? '';
    const mapped = Earned.of(c.world, c.playerActor).includes('the_map');
    if (!work) { return { work, mapped, set: false, within: -1, far: false, breaches: [], log: h.log.slice(-12) }; }
    const named = ModuleWriter.call('knows', 'party', work.replace(/_sought$/, '_named'));
    c.commitWorld(c.world.apply([{ kind: 'assert', call: named }]));
    c.refreshProjection();
    // To go in, with the rope the way in wants in the pack: a life that had lent its last coin had stood at the tower's
    // foot with nothing, told so and offered other work, and one that had learned to climb had gone in; which of them a
    // walk came to turned on what the woods led to first (OR-12452).
    if (till === 'in') { Journey.of(s).give('rope'); }
    // One who keeps to it: another aim is offered beside it once it is said to be beyond the company (OR-8125).
    h = new HonestPlayer(s, /^follow:/);
    await h.glanced.perform(`follow:${work}`);
    const breaches: string[] = [], frontiers: (string | undefined)[] = [], marks: number[] = [];
    let set = false, within = -1, far = false;
    const inside = work.replace(/_sought$/, '_floor'), most = till === 'in' ? 160 : 60;
    for (let n = 0; n < most && c.running && !(till === 'in' ? within >= 0 : set); n++) {
      const g = h.glanced.glance, k = g.continuance;
      const broke = this.breach(c, g, h.glanced.screen);
      if (broke) { breaches.push(`move ${n}: ${broke}`); }
      frontiers.push(k?.kind === 'frontier' ? k.said : undefined); marks.push(LedAgain.of(c).mark);
      far ||= (k?.kind === 'frontier' || !!k?.need) && /^By all they say of/.test(k.said ?? '');
      // Set out by the map, where the page leads by another aim alone, it has set out.
      const stepped = await h.step(), kept = stepped ? undefined : await this.kept(h, work.replace(/_sought$/, ''));
      if (!stepped && !kept) { break; }
      set = kept === 'set' || h.log.some((l, i) => i > 0 && /journey:/.test(l) && /Set out/.test(h.log[i - 1] ?? ''));
      if (within < 0 && c.world.one('at', 'party') === inside) { within = n; }
    }
    return { work, mapped, set, within, far, breaches: [...breaches, ...this.stalls(frontiers, marks)],
      log: h.log.slice(-12) };
  }
  // Where the page leads by nothing but another aim to take up, one who keeps to theirs sets out for it by the map; or,
  // in a place with no map open, goes back out by the page's own way back, to set out from there (pufopude's warrior,
  // night come on beside Blackhill, had been led into its porch, and stood there: OR-12411).
  private static async kept(h: HonestPlayer, to: string): Promise<'set' | 'out' | undefined> {
    const { glance, screen } = h.glanced;
    const other = glance.acts.length > 0 && glance.acts.every(a => a.why === 'held');
    if (!other) { return undefined; }
    if (screen.destinations?.some(d => d.id === to)) { await h.journey(`travel:${to}`); return 'set'; }
    const back = WaysShown.page(h.glanced)?.back?.command;
    if (!back) { return undefined; }
    await h.glanced.perform(back);
    return 'out';
  }
  // The day let go by, or the night, whichever the place offers.
  private static async waited(h: HonestPlayer): Promise<boolean> {
    const wait = PlayerView.choices(h.s.campaign).find(r => /^wait_for_(dark|light)\b/.test(r.choice.id))?.choice.id;
    if (wait) { await h.glanced.perform(wait); }
    return !!wait;
  }
  // Gone in by the gold, and led straight out again by it with nothing done between (OR-10863; impatient-presser-v3-4,
  // P78 and P79: the hall's gold to the long haulage, the long haulage's back to the hall). Not where the company grew
  // weary on the way, and the bed is where it set out from: a need come on since is a reason of its own (tazegoze's
  // cleric, the green a watch from the shrine).
  private static turned(g: Glance, was: { gold?: string; at: string } | undefined,
    { places, marks }: { places: string[]; marks: number[] }): string | undefined {
    const gold = g.acts.find(a => a.continues), here = places.at(-1)!;
    const by = was?.gold && here !== was.at && marks.at(-1) === marks.at(-2) ? was : undefined;
    const to = by && /^go\([^,]+,([^)]+)\)/.exec(gold?.command ?? '')?.[1];
    return by && to === by.at ? `the gold led from ${by.at} to ${here} and straight back` : undefined;
  }
  // The gold's contract at a turn (GoldBreach: kept apart, so that a fragment's spec reads it without the worlds this
  // file begins).
  static breach(c: Campaign, g: Glance, screen: Screen): string | undefined { return GoldBreach.of(c, g, screen); }
  // A stall, the contract's over turns (OR-8840): the same frontier said a long run of turns running while nothing
  // done changed the story (LedAgain's mark), whatever the company was led or wandered meanwhile: two page-lead lives
  // had stood 75 and 82 turns on "it wants lore", the steward who would read the grant never led. Each run, once.
  static readonly stall = 20;
  static stalls(frontiers: (string | undefined)[], marks: number[]): string[] {
    const out: string[] = [];
    for (let n = 0, run = 0; n < frontiers.length; n++) {
      const said = frontiers[n], same = n > 0 && said === frontiers[n - 1] && marks[n] === marks[n - 1];
      run = said === undefined ? 0 : same ? run + 1 : 1;
      if (run === this.stall) { out.push(`move ${n}: a frontier stood ${this.stall} turns, the story unmoved: ${said}`); }
    }
    return out;
  }
  // Each pair of places the company went back and forth between more than twice running, the story unmoved: led
  // from one to the other, and back three times over (once round is the page's own allowance: LedAgain, CompanyRecall
  // .idle; a weary commoner's journey to the barrow stopped at the stones, and the store she earns her living at led
  // back to, once).
  static readonly returns = 3;
  static rounds(places: string[], marks: number[]): string[] {
    const moves = places.flatMap((p, n) => n && p !== places[n - 1]
      ? [{ from: places[n - 1]!, to: p, mark: marks[n]! }] : []);
    const out: string[] = [];
    for (let n = 0, run = 1; n < moves.length; n++) {
      const [a, b] = [moves[n - 1], moves[n]!];
      run = a && a.from === b.to && a.to === b.from && a.mark === b.mark ? run + 1 : 1;
      if (run === this.returns + 1) { out.push(`${b.from} <> ${b.to}`); }
    }
    return [...out, ...this.cycles(moves)];
  }
  // And round a longer cycle (OR-8094; impatient-presser-v3-3, P112: the haulage way, the shaft bottom, the ore bin and
  // back): the same move, from one place to another, taken a third time with the story unmoved between.
  static cycles(moves: { from: string; to: string; mark: number }[]): string[] {
    const taken = new Map<string, number>(), out: string[] = [];
    for (const m of moves) {
      const key = `${m.from}>${m.to}@${m.mark}`, n = (taken.get(key) ?? 0) + 1;
      taken.set(key, n);
      if (n === this.returns) { out.push(`${m.from} > ${m.to}, a third time round`); }
    }
    return out;
  }
}
