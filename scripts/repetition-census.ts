#!/usr/bin/env bun
import '../src/boot/preload';
import { writeFileSync } from 'node:fs';
import { EntityIndex, Spatial } from 'kyr-lang';
import { PlayTool } from '../src/cli/play-tool';
import { Runner, type Offered, type Said } from '../src/cli/runner';
import { RunnerFight } from '../src/cli/runner-fight';
import { RunnerOffer } from '../src/cli/runner-offer';
import type { PlaySession } from '../src/session/play-session';
import { Draw } from '../src/autoplay/draw';
import { PlaceShelter } from '../src/place-shelter';
import { LedUnchosen } from '../src/presentation/led-unchosen';
import { Engagement } from '../src/presentation/engagement';
import { AsMeant } from '../test/support/as-meant';
import { GoldenWalk } from '../test/support/golden-walk';
import { ContinuityCensus } from './continuity-census';
import { Ratchets } from './ratchet-ledger';
import { TurnNews } from './turn-news';

// The repetition census of the reference loop (the owner, 1 December, morning: boredom and the economy first; the
// question is the fifth expedition: what makes a return the same). Walked as every client plays it, by the runner's
// own turn (the four it leads with, the rest, the scene told): the continuity census's walks as they are kept, and on
// the reference world (s0) a gold-follower and a wanderer, each from the first town to the first dungeon and back as
// often as its turns allow. Counted:
//   unchosen  a row in the four turn after turn while the player does other things: its longest run, per walk; never
//             the followed aim's own step (LedUnchosen.aims): its gold stays continuous to its destination by contract,
//             so its staying is the aim's, not repetition (the s0 wanderer's "To the landing at Oakhythe", the way to
//             the woods' errand from everywhere in town, had run 13 turns while it did other things); nor the
//             way to a bed or a meal, for as long as the company needs one (aimed). The longest run is read from the
//             same runs, so it leaves these out too.
//   told      a line of narration told again, word for word, in the same walk. Held here over the four walks no dice
//             steer, as the trips are: the wanderer's are held over several of its lives (scripts/wanderers.ts, DR-543)
//   trips     an expedition (a stretch below ground, from the town and back) whose rooms, foes and finds repeat the
//             last one's, and what the world showed in them: the share of its rooms, foes, finds and, in each room,
//             what the world presented there (the bands standing in it, what the company perceived: an observation, a
//             discovery, by id) that the last had too. Not rooms alone: the s0 wanderer's second trip down went into
//             four rooms, three of them the first trip's, and read the same (OR-6903), though the world had news
//             there (fresh dwellers come in since, said at the way onto the level; the beetles met at the back-stone,
//             a blow offered at them): what was shown is the trip as much as where the dice took it. Read as the
//             world's facts, never the words told, which vary with the dice and the wording: a trip that truly
//             repeats reads the same however it was told (test/small/repetition-trips)
//   empty     a turn with nothing new: no fact learned, no thing gained, no place first stood in, no fight, nobody new
//             in the company, no aim over with, nothing changed by it that it had not changed before (TurnNews: a trap
//             set off with a pole, a stone levered free, till 29 December counted as nothing: OR-11250), no move in an
//             occasion the company is engaged in (Engagement: a hand of cards, a riddle put). A fight's turns were
//             counted as something happening from the first; an occasion's are its like, the activity the engine
//             begins by the act and holds the company in (OR-173). Since OR-6160 a hand of cards is played from the
//             four, its moves led, and the gold-follower plays it out at Morwen Ashlock's table: three turns of a game
//             that were read as nothing new, as the turns of a fight never were (OR-7000).
// A measure, held by test/repetition-census's ratchet (doc/design/economy-1201.md (archived: docs-prune-2026-12-28)
// reads the purse it logs beside).
//   bun scripts/repetition-census.ts [--steps 120] [--json out.json]
export type Player = 'lines' | 'gold' | 'wander';
// aimed: those of the four offered as the followed aim's own step (LedUnchosen.aims).
// home: whether it ended in a town, where a trip ends.
// foes: whom a fight in it was with, by band: another band come into the same room is not the one that was there.
// shown: what the world presented where it ended (Trip.shown): the bands standing there, what was perceived, by id.
export interface Turn { n: number; at: string; four: string[]; aimed?: string[]; chose: string; told: string[];
  fresh: boolean; engaged?: boolean; shown?: string[]; foes?: string[];
  coin: number; rations: number; items: number; below: boolean; home?: boolean; fight: boolean }
export interface Trip { from: number; to: number; rooms: string[]; foes: string[]; finds: string[]; shown?: string[];
  same?: number; cut?: boolean }
export interface Walked { walk: string; player: Player; turns: Turn[]; trips: Trip[] }
export type Ratchet = 'unchosen' | 'longest' | 'told' | 'empty' | 'same';
export interface Offender { walk: string; label: string; run: number }
export interface Counts { unchosen: number; worst: Offender[]; told: number; empty: number; turns: number;
  trips: number; same: number; lines: { line: string; times: number }[] }
interface Walk { name: string; world: string; as: string; player: Player; lines?: string; steps: number; seed?: string }
export class RepetitionCensus {
  // A run of the four this long (unchosen, the player doing other things) is boredom; each turn past it is counted.
  static readonly tolerated = 8;
  static readonly steps = 120;
  private static readonly wants: ReadonlySet<string> = new Set(['bed', 'food', 'board', 'home']);
  static walks(steps = this.steps): Walk[] {
    const kept = ContinuityCensus.walks.map(w => ({ name: w.name, world: 'a1', as: w.as, steps: w.steps ?? 0,
      player: (w.lines ? 'lines' : 'gold') as Player, ...w.lines ? { lines: w.lines } : {} }));
    return [...kept, { name: 's0-gold', world: 's0', as: 'human/warrior/Wenna', player: 'gold', steps },
      { name: 's0-wander', world: 's0', as: 'human/warrior/Wenna', player: 'wander', steps, seed: 'wander' }];
  }
  static async start(w: Walk): Promise<Runner> {
    const args = w.world === 's0' ? ['--world', 's0', '--as', w.as, '--opening', 'none']
      : GoldenWalk.args(w.as, w.lines ?? GoldenWalk.file);
    const { journey } = await PlayTool.start(PlayTool.parse(args));
    return new Runner(journey.session);
  }
  static rows(s: Said): Offered[] { return RunnerOffer.flat([...s.offer.primary, ...s.offer.rest]); }
  // The company's things, by id, and what it knows: what a turn may bring it new.
  static things(s: PlaySession): string[] {
    const w = s.campaign.world;
    return w.related('ownedItem').filter(r => /member_|party/.test(r.args[1]!)).map(r => r.args[0]!);
  }
  static known(s: PlaySession): string[] {
    return s.campaign.world.related('knows', s.campaign.playerActor ?? 'party').map(r => r.args[1]!);
  }
  // What the world presented at a place over a turn, as its facts: the bands standing there (able), and what the
  // company perceived (observations and discoveries, by id) in the turn's events.
  static shown(s: PlaySession, at: string, since: number): string[] {
    const w = s.campaign.world, party = new Set([...s.campaign.readout.partyIds, 'party']);
    const groups = new Set(w.related('memberOf').map(r => r.args[1]!));
    const bands = w.related('at').filter(r => r.args[1] === at && groups.has(r.args[0]!) && !party.has(r.args[0]!)
      && w.test({ kind: 'call', name: 'able', args: [r.args[0]!] })).map(r => `band:${r.args[0]}`);
    const seen = s.campaign.history.slice(since).flatMap(e => (e.perceptions ?? []).map(p => `seen:${p.id}`));
    return [...new Set([...bands, ...seen])];
  }
  static below(s: PlaySession, at: string): boolean {
    return !!at && PlaceShelter.of(s.campaign, at) === 'underground';
  }
  // In a town, and in none of the places about it (the old woods are the town's, and no part of it).
  static home(s: PlaySession, at: string): boolean {
    const { byId } = EntityIndex.of(s.campaign.module.entities);
    const near = Spatial.ancestry(byId, at).find(e => ['settlement', 'site'].includes(e.space?.kind ?? ''));
    return near?.space?.kind === 'settlement';
  }
  // Whom the company has fought since, by band (bands: each creature's but its own, as the turn began), or none if it
  // has not: a fight easily won is told in a line and never stood in (DR-378), and is one all the same.
  static fought(history: PlaySession['campaign']['history'], since: number, bands: ReadonlyMap<string, string>):
    string[] | undefined {
    const met = history.slice(since).flatMap(e => e.combat.flatMap(x => x.type === 'initiative' ? [x.order] : []));
    return met.length ? [...new Set(met.flat().flatMap(o => bands.get(o.id) ?? []))] : undefined;
  }
  static bands(s: PlaySession): Map<string, string> {
    const { inhabitants, partyIds } = s.campaign.readout, own = new Set(partyIds);
    return new Map(Object.entries(inhabitants ?? {}).flatMap(([band, ids]) =>
      ids.flatMap(id => own.has(id) ? [] : [[id, band] as const])));
  }
  // Whether the company is engaged in an occasion, not a threat (a hand of cards, a riddle put), as the engine has it.
  static engaged(s: PlaySession): boolean { return !!Engagement.of(s.campaign).engaged; }
  static coin(s: PlaySession): number {
    return s.campaign.world.number({ kind: 'call', name: 'quantity', args: ['party', 'gold'] });
  }
  // What the gold-follower takes: the row of the four the aim leads with, else one marked for it, else (no aim
  // followed) an aim followed, else the first of the four not taken here twice already, else the first of the rest.
  // From a list the engine hints as one (a store's wares), a thing once: what is said over the second torch bought is
  // the buyer's doing, not narration told again.
  static gold(s: Said, tried: Map<string, number>, at: string): string | { follow: string } | undefined {
    const four = s.offer.primary, led = s.led?.[0];
    if (led) { return led; }
    const gilt = four.find(o => o.aspects.includes('undertaking'));
    if (gilt) { return gilt.id; }
    if (s.aims?.length && !s.aims.some(a => a.followed)) { return { follow: s.aims[0]!.id }; }
    const often = four.length > 4 ? 1 : 2;
    const fresh = [...four, ...s.offer.rest].find(o => !o.opens?.length
      && [o.id, RunnerOffer.act(o)].every(id => (tried.get(`${at}|${id}`) ?? 0) < often));
    return fresh?.id;
  }
  // Remember what was picked and what it did (OR-10295). One talk row can offer a different question each
  // turn. Conversely a way taken by command in gold can appear again under a row id. A direct command alone
  // spends no pick of the talk row that happens to suggest it.
  static taken(s: Said, tried: Map<string, number>, at: string, pick: string): string {
    const rows = this.rows(s), row = rows.find(o => o.id === pick) ?? rows.find(o => o.does === pick);
    for (const id of new Set([pick, row ? RunnerOffer.act(row) : pick])) {
      const key = `${at}|${id}`;
      tried.set(key, (tried.get(key) ?? 0) + 1);
    }
    return row?.label ?? pick;
  }
  static loose(o: Offered): boolean { return !o.opens?.length && !/^(quit|save|options)/.test(o.id); }
  // What the wanderer takes: of the four three times in four, else of the rest, drawn by its seed.
  static wander(s: Said, d: Draw): string | undefined {
    const four = s.offer.primary.filter(o => this.loose(o)), rest = s.offer.rest.filter(o => this.loose(o));
    return (d.chance(0.75) ? d.pick(four) : d.pick(rest) ?? d.pick(four))?.id;
  }
  static async walk(w: Walk): Promise<Walked> {
    const r = await this.start(w), s = r.session, turns: Turn[] = [], tried = new Map<string, number>();
    const lines = w.lines ? ContinuityCensus.lines(w.lines) : [], d = new Draw(w.seed ?? w.name);
    const been = new Set<string>(), news = new TurnNews(s, this);
    let said: Said = r.said('look');
    for (let n = 0; n < (w.lines ? lines.length : w.steps) && !said.end; n++) {
      const since = s.campaign.history.length, bands = this.bands(s);
      // The four, less a focus's own controls (a talk's Take your leave, focus:place or the leave taken of someone,
      // take_leave; focus:page, its Something else…): ways about the page, standing in every talk by design, never an
      // offer passed over (the s0 wanderer had gone through Levan's talk page by page for twelve turns).
      // Nor a list the engine hints as one (more than the four: a store's wares), which stands by design while its
      // things are sold one by one.
      const led = said.offer.primary.filter(o => !/^(focus:|take_leave\()/.test(o.does ?? o.id));
      const at = said.at ?? '', four = led.length > 4 ? [] : led.map(o => o.label);
      const aimed = this.aimed(r, said);
      been.add(at);
      let chose = '', fight = false;
      const engaged = this.engaged(s);
      let asked: Said | { error: string };
      if (w.player === 'lines') {
        const act = (JSON.parse(lines[n]!) as { act?: string }).act ?? '';
        chose = this.rows(said).find(o => o.id === act || o.does === act)?.label ?? act;
        asked = await AsMeant.ask(r, lines[n]!);
      } else {
        const pick = w.player === 'gold' ? this.gold(said, tried, at) : this.wander(said, d);
        if (!pick) { break; }
        if (typeof pick === 'object') { asked = await r.ask(JSON.stringify(pick)); n--; }
        else {
          chose = this.taken(said, tried, at, pick);
          asked = await r.ask(JSON.stringify({ act: pick }));
        }
      }
      if ('error' in asked) { if (w.player === 'lines') { continue; } break; }
      said = asked;
      const told = [...said.scene.prose];
      for (let i = 0; i < 60 && said.moment === 'fight' && !said.end; i++) {
        fight = true;
        const on = await r.ask(JSON.stringify({ act: RunnerFight.through }));
        if ('error' in on) { break; }
        said = on; told.push(...said.scene.prose);
      }
      if (!chose) { continue; }
      const foes = this.fought(s.campaign.history, since, bands);
      fight ||= !!foes;
      const now = said.at ?? at;
      const played = engaged || this.engaged(s);
      const fresh = news.any() || !been.has(now) || fight || played;
      const shown = this.shown(s, now, since);
      turns.push({ n, at: now, four, ...aimed.length ? { aimed } : {}, chose, told, fresh,
        ...shown.length ? { shown } : {}, ...foes?.length ? { foes } : {},
        ...played ? { engaged: true } : {}, coin: this.coin(s),
        rations: said.purse?.rations ?? 0,
        items: news.held.size, below: this.below(s, now), home: this.home(s, now), fight });
    }
    return { walk: w.name, player: w.player, turns, trips: this.trips(turns) };
  }
  // Of the four, the followed aim's own steps, as the glance led them (by its reasons: LedUnchosen.aims); in the dark a
  // light to hand is the first of them, led for the dark (test/small/dark-first): the wanderer who goes about a barrow
  // for thirteen turns and lights nothing is shown one thing to do, and it is the right one. Nor where a worn or hungry
  // company sleeps or is fed (DailyNeeds.want), whose place among the four is owed while the need is real (DR-415) and
  // never given up (LedUnchosen.subject): the wanderer sat nine turns at the inn, talking, and needed a bed (OR-12618).
  static aimed(r: Runner, said: Said): string[] {
    const glance = r.leaf?.glance, s = { aimed: !!said.aims?.some(a => a.followed) };
    const needed = new Set((glance?.acts ?? []).filter(a => a.want && this.wants.has(a.want)).map(a => a.choice));
    return (glance?.offer?.primary ?? []).filter(o => LedUnchosen.aims(o.whys ?? [], s) || needed.has(o.choice)
      || (s.aimed && o.whys?.includes('dark'))).map(o => o.label);
  }
  // The stretches below ground, each with its rooms, foes (a fight in a room) and finds (things gained below), and
  // how much of it the stretch before had. Each from the town and back, as it is defined above: come up into the woods
  // and down again, the company is on the same trip (s0's wanderer, in and out by the stair three times with the
  // charcoal-burners' clearing between, had made three of one). A look in at the first room below and out again, with
  // no fight and nothing gained, is no trip: the crypt under the village's church is a press from its green (DR-510),
  // and the wanderer's four looks into it had read as four expeditions, three of them the same.
  static trips(turns: Turn[]): Trip[] {
    const out: Trip[] = [];
    let cur: Trip | undefined, items = 0;
    for (const t of turns) {
      if (t.below && !cur) { cur = { from: t.n, to: t.n, rooms: [], foes: [], finds: [], shown: [] }; }
      if (!t.below && (t.home ?? true) && cur) { if (this.went(cur)) { out.push(cur); } cur = undefined; }
      if (cur && t.below) {
        cur.to = t.n;
        if (!cur.rooms.includes(t.at)) { cur.rooms.push(t.at); }
        if (t.fight) { cur.foes.push(...t.foes ?? [t.at]); }
        if (t.items > items) { cur.finds.push(t.at); }
        for (const x of t.shown ?? []) { if (!cur.shown!.includes(`${t.at}|${x}`)) { cur.shown!.push(`${t.at}|${x}`); } }
      }
      items = t.items;
    }
    // One the walk's end cut short is not judged: it had come no further than the rooms every trip goes in by.
    if (cur) { out.push({ ...cur, cut: true }); }
    for (const [i, trip] of out.entries()) {
      const last = out[i - 1];
      if (!last || trip.cut) { continue; }
      const mine = this.had(trip), theirs = new Set(this.had(last));
      trip.same = mine.length ? mine.filter(x => theirs.has(x)).length / mine.length : 1;
    }
    return out;
  }
  private static went(x: Trip): boolean { return x.rooms.length > 1 || x.foes.length > 0 || x.finds.length > 0; }
  // What a trip had: its rooms, foes and finds, and what the world presented in each room.
  private static had(x: Trip): string[] {
    return [...x.rooms, ...x.foes.map(f => `foe:${f}`), ...x.finds.map(f => `find:${f}`),
      ...(x.shown ?? []).map(l => `shown:${l}`)];
  }
  // The longest run each row of the four stood there unchosen, per walk; the followed aim's own step is no run (its
  // run ends where it is the aim's, as one not in the four).
  static unchosen(w: Walked): Offender[] {
    const run = new Map<string, number>(), worst = new Map<string, number>();
    for (const t of w.turns) {
      const four = t.four.filter(l => !t.aimed?.includes(l));
      for (const label of [...run.keys()]) { if (!four.includes(label)) { run.delete(label); } }
      for (const label of four) {
        const n = label === t.chose ? 0 : (run.get(label) ?? 0) + 1;
        run.set(label, n);
        worst.set(label, Math.max(worst.get(label) ?? 0, n));
      }
    }
    return [...worst].map(([label, n]) => ({ walk: w.walk, label, run: n })).sort((a, b) => b.run - a.run);
  }
  static repeats(t: Trip): boolean { return (t.same ?? 0) >= 0.75; }
  static count(walked: Walked[]): Counts {
    const worst = walked.flatMap(w => this.unchosen(w)).sort((a, b) => b.run - a.run);
    const lines = new Map<string, number>();
    let told = 0;
    for (const w of walked) {
      const seen = new Map<string, number>();
      for (const line of w.turns.flatMap(t => t.told)) {
        const n = (seen.get(line) ?? 0) + 1;
        seen.set(line, n);
        if (n > 1) { told++; lines.set(`${w.walk}: ${line}`, n); }
      }
    }
    const trips = walked.flatMap(w => w.trips.filter(t => t.same !== undefined));
    return { unchosen: worst.reduce((n, o) => n + Math.max(0, o.run - this.tolerated), 0), worst: worst.slice(0, 12),
      told, empty: walked.reduce((n, w) => n + w.turns.filter(t => !t.fresh).length, 0),
      turns: walked.reduce((n, w) => n + w.turns.length, 0), trips: trips.length,
      same: trips.filter(this.repeats).length,
      lines: [...lines].map(([line, times]) => ({ line, times })).sort((a, b) => b.times - a.times).slice(0, 12) };
  }
  static async run(steps = this.steps): Promise<{ walked: Walked[]; counts: Counts }> {
    const walked: Walked[] = [];
    for (const w of this.walks(steps)) { walked.push(await this.walk(w)); }
    return { walked, counts: this.count(walked) };
  }
  // The ratchet (test/repetition-census): each count no higher than the baseline; --update writes a count that fell.
  // Lines told again and turns with nothing new are held per hundred turns: a walk ended early (the wanderer fallen
  // to the gnolls) is not fewer of them.
  // Told and same leave the wanderer out: where the dice take it moves them more than what is mended does (DR-543).
  static held(walked: Walked[]): Record<Ratchet, number> {
    const all = this.count(walked), led = this.count(walked.filter(w => w.player !== 'wander'));
    return { unchosen: all.unchosen, longest: all.worst[0]?.run ?? 0, told: this.per(led.told, led.turns),
      empty: this.per(all.empty, all.turns), same: led.same };
  }
  static per(n: number, turns: number): number { return Math.round(100 * n / Math.max(1, turns)); }
  static read(): Record<Ratchet, number> {
    const kept = Ratchets.group('repetition-census');
    for (const key of ['unchosen', 'longest', 'told', 'empty', 'same']) {
      if (!Number.isSafeInteger(kept[key]) || kept[key]! < 0) { throw new Error(`Missing repetition ratchet ${key}`); }
    }
    return kept as Record<Ratchet, number>;
  }
  static update(walked: Walked[]) {
    const was = this.read(), now = this.held(walked);
    const kept = Object.fromEntries(Object.entries(was).map(([k, v]) => [k, Math.min(v, now[k as Ratchet])]));
    Ratchets.update(Ratchets.falling('repetition-census', kept));
  }
  static flag(argv: string[], f: string): string | undefined {
    const i = argv.indexOf(f);
    return i < 0 ? undefined : argv[i + 1];
  }
  static async main(argv: string[]): Promise<number> {
    if (argv.includes('--update') && argv.includes('--steps')) {
      throw new Error('A shortened repetition walk cannot update the ratchet');
    }
    const t0 = performance.now(), { walked, counts } = await this.run(Number(this.flag(argv, '--steps') ?? this.steps));
    for (const w of walked) {
      const empty = w.turns.filter(t => !t.fresh).length;
      console.log(`${w.walk} (${w.player}): ${w.turns.length} turns, ${empty} with nothing new, ${w.trips.length} `
        + `trips below [${w.trips.map(t => `${t.rooms.length}r ${t.foes.length}f ${t.finds.length}x`
          + `${t.same === undefined ? '' : ` ${Math.round(t.same * 100)}%`}`).join(', ')}]`);
    }
    console.log(`unchosen past ${this.tolerated}: ${counts.unchosen}; told again: ${counts.told}; nothing new: `
      + `${counts.empty} of ${counts.turns}; trips repeating the last: ${counts.same} of ${counts.trips}`);
    for (const o of counts.worst) { console.log(`  ${o.run}× ${o.walk}: ${o.label}`); }
    for (const l of counts.lines) { console.log(`  told ${l.times}× ${l.line.slice(0, 140)}`); }
    console.log(`(${Math.round(performance.now() - t0)} ms)`);
    if (argv.includes('--update')) { this.update(walked); }
    const json = this.flag(argv, '--json');
    if (json) { writeFileSync(json, JSON.stringify({ counts, walked }, null, 1)); }
    return 0;
  }
}
if (import.meta.main) { process.exit(await RepetitionCensus.main(process.argv.slice(2))); }
