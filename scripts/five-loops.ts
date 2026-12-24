#!/usr/bin/env bun
import { readFileSync, writeFileSync } from 'node:fs';
import { EntityIndex, ModuleWriter, Spatial } from 'kyr-lang';
import { PlayTool } from '../src/cli/play-tool';
import { Runner, type Said } from '../src/cli/runner';
import { RunnerFight } from '../src/cli/runner-fight';
import { RunnerOffer } from '../src/cli/runner-offer';
import { Bestiary } from '../src/ports/bestiary';
import type { PlaySession } from '../src/session/play-session';
import { BoredomCensus } from './boredom-census';
import { Undertakings } from '../src/presentation/undertakings';
import { QuantityExpeditions } from './quantity/expeditions';
import type { Stager } from './quantity/staging';
import { RepetitionCensus } from './repetition-census';

// The five colours over a week nobody plays (DR-381, OR-11050): for each of the five the owner named (5 December:
// meat red, coin gold, herbs green, rumours blue, ancient coins violet) what a life came by and where, what took it,
// whether it was gone out for again once spent, and where it only lay in the pack. A reading, said and never held.
// Two temperaments, each on the game's own offers:
//   gold     follows the gold as the repetition census's follower does; where the page has nothing it has not twice
//            tried that day, it sleeps or waits, and the turn is kept as one nothing led (idle)
//   careful  the quantity gate's careful player: prepares, goes down, comes home and sells, until the week is out
// What stands for each in the world as it is:
//   red      rations. gold: coin. green: what a plant yields, carried (its potions and poultices are not green)
//   blue     a fact known that leads to a place not yet been to; gone there, it is spent. Nobody takes one in payment
//   violet   a coin of the old makers', carried. wonders: the magic things carried, said beside it
//   bun scripts/five-loops.ts [--lives s0/warrior/gold,s4/thief/careful,…] [--days 7] [--turns 400] [--json out.json]
export const Colours = ['red', 'gold', 'green', 'blue', 'violet'] as const;
export type Colour = typeof Colours[number];
export interface Move { day: number; minute: number; act: string; at: string; out: boolean; colour: Colour; by: number }
export interface Day { day: number; held: Record<Colour, number>; wonders: number; draughts: number; idle: number;
  lost: number; turns: number }
export interface Lived { life: string; days: Day[]; moves: Move[]; asked: Record<Colour, number>; turns: number;
  adrift?: { turn: number; day: number; at: string }; refused?: string[]; ended: string; ms: number }
// A loop as the moves read: gained away from the town, spent, and gained away from it again after. rounds: how many
// times gained out and then spent; again: how many of those were followed by another gain out; days: from a round's
// gain to the next one's, each.
export interface Loop { got: number; out: number; spent: number; rounds: number; again: number; days: number[];
  from: [string, number][]; to: [string, number][]; left: number }
type Holdings = Record<Colour, Set<string>> & { rations: number; coin: number; wonders: number; draughts: number };

export class FiveLoops {
  static readonly lives = ['s0/warrior/gold', 's4/thief/gold', 's7/mage/gold',
    's0/warrior/careful', 's4/thief/careful', 's7/mage/careful'];
  static readonly day = 1440;
  private static readonly wondrous = new Set(Object.keys(JSON.parse(
    readFileSync(`${import.meta.dir}/../data/catalog/items/wonders.json`, 'utf8')) as object));
  private static readonly mending = /^(bandages|yarrow_poultice)$/;
  private static greens?: Set<string>;
  private static green(kind: string): boolean {
    this.greens ??= new Set(Object.values(Bestiary.plants).flatMap(p => p.yields && !this.mending.test(p.yields)
      ? [p.yields] : []));
    return this.greens.has(kind);
  }
  static minutes(s: PlaySession): number { return BoredomCensus.minutes(s); }
  static here(s: PlaySession): string { return s.campaign.world.one('at', 'party') ?? ''; }
  // Away from the town: at no room of a settlement's own, a site of its (the old woods) being away.
  static out(s: PlaySession, at: string): boolean {
    const up = Spatial.ancestry(EntityIndex.of(s.campaign.module.entities).byId, at);
    const seat = up.find(e => ['settlement', 'site'].includes(e.space?.kind ?? ''));
    return seat?.space?.kind !== 'settlement';
  }
  // Whoever goes with the company owns its things (its creatures' own ids own nothing: read by them, every herb and
  // draught a life carried had been read as none; held by test/small/woods-go-on).
  static holdings(s: Pick<PlaySession, 'campaign'>): Holdings {
    const w = s.campaign.world, ours = new Set(['party', ...w.related('memberOf').filter(r => r.args[1] === 'party')
      .map(r => r.args[0]!)]);
    const n = (good: string) => w.number(ModuleWriter.call('quantity', 'party', good));
    const things = w.related('ownedItem').filter(r => ours.has(r.args[1]!))
      .map(r => [r.args[0]!, w.one('itemKind', r.args[0]!) ?? ''] as const);
    const where = (f: (kind: string) => boolean) => new Set(things.filter(([, k]) => f(k)).map(([id]) => id));
    const been = new Set(w.related('been', 'party').map(r => r.args[1]!));
    const known = new Set(w.related('knows', 'party').map(r => r.args[1]!));
    const leads = w.related('leadsTo').filter(r => known.has(r.args[0]!) && !been.has(r.args[1]!));
    return { rations: n('rations'), coin: n('gold'), red: new Set(), gold: new Set(), green: where(k => this.green(k)),
      blue: new Set(leads.map(r => r.args[1]!)), violet: where(k => /(^|_)coin(_|$)/.test(k)),
      wonders: where(k => this.wondrous.has(k)).size, draughts: where(k => /healing_potion$/.test(k)).size };
  }
  static held(h: Holdings, c: Colour): number { return c === 'red' ? h.rations : c === 'gold' ? h.coin : h[c].size; }
  // What an act changed of each colour: the gains and the losses apart, for herbs given and herbs got in one act.
  static moved(a: Holdings, b: Holdings): [Colour, number][] {
    return Colours.flatMap((c): [Colour, number][] => {
      if (c === 'red' || c === 'gold') { const d = this.held(b, c) - this.held(a, c); return d ? [[c, d]] : []; }
      const got = [...b[c]].filter(x => !a[c].has(x)).length, lost = [...a[c]].filter(x => !b[c].has(x)).length;
      return [...got ? [[c, got] as [Colour, number]] : [], ...lost ? [[c, -lost] as [Colour, number]] : []];
    });
  }
  // The colours an act offered would take: by its own effects, or by a thing of that colour it is done with.
  static asks(s: PlaySession, act: string, h: Holdings): Colour[] {
    const at = act.indexOf('('), name = at < 0 ? act : act.slice(0, at);
    const args = at < 0 ? [] : act.slice(at + 1, -1).split(',');
    const takes = this.takes(s).get(name) ?? [], bought = name === 'buy_item' ? ['gold' as Colour] : [];
    const given = /^(put|drop|give|equip|look)_/.test(name) ? [] : (['green', 'violet'] as Colour[])
      .filter(c => args.some(x => h[c].has(x)));
    return [...new Set([...takes, ...bought, ...given])];
  }
  private static readonly taking = new WeakMap<object, Map<string, Colour[]>>();
  private static takes(s: PlaySession): Map<string, Colour[]> {
    const acts = s.campaign.module.actions, kept = this.taking.get(acts);
    if (kept) { return kept; }
    const made = new Map(acts.map(a => [a.id, (['red', 'gold'] as Colour[]).filter(c => a.success.some(e =>
      e.kind === 'decrease' && e.call.name === 'quantity' && e.call.args[0] === 'actor'
      && e.call.args[1] === (c === 'red' ? 'rations' : 'gold')))]));
    this.taking.set(acts, made);
    return made;
  }
}

// One life's week, its every act's moves kept as it goes.
export class WeekLedger {
  readonly moves: Move[] = []; readonly days: Day[] = [];
  readonly asked: Record<Colour, number> = { red: 0, gold: 0, green: 0, blue: 0, violet: 0 };
  turns = 0; private held: Holdings; private readonly from: number;
  constructor(readonly session: PlaySession, readonly length: number) {
    this.held = FiveLoops.holdings(session); this.from = FiveLoops.minutes(session);
    this.today();
  }
  get minute(): number { return FiveLoops.minutes(this.session) - this.from; }
  get over(): boolean { return this.minute >= this.length * FiveLoops.day || !this.session.campaign.running; }
  // The day the clock stands in, every dawn passed since the last kept with what is held.
  today(): Day {
    const day = Math.min(Math.floor(this.minute / FiveLoops.day), this.length - 1);
    while (this.days.length <= day) {
      this.days.push({ day: this.days.length, held: {} as Day['held'], wonders: 0, draughts: 0, idle: 0, lost: 0,
        turns: 0 });
    }
    const d = this.days[day]!;
    d.held = Object.fromEntries(Colours.map(c => [c, FiveLoops.held(this.held, c)])) as Day['held'];
    d.wonders = this.held.wonders; d.draughts = this.held.draughts;
    return d;
  }
  read(act: string, at: string): void {
    const now = FiveLoops.holdings(this.session), out = FiveLoops.out(this.session, at), minute = this.minute;
    for (const [colour, by] of FiveLoops.moved(this.held, now)) {
      this.moves.push({ day: Math.floor(minute / FiveLoops.day), minute, act, at, out, colour, by });
    }
    this.held = now;
    this.turns++; this.today().turns++;
  }
  offered(said: Said): void {
    const rows = RunnerOffer.flat([...said.offer.primary, ...said.offer.rest]);
    const all = new Set(rows.flatMap(o => FiveLoops.asks(this.session, o.does ?? o.id, this.held)));
    for (const c of all) { this.asked[c]++; }
  }
}

export class FiveLoopsWeek {
  // So many turns together in the town with nothing leading: the page has left the player to find the next thing. In
  // a deep it is otherwise: its rooms are there to be gone into, and nothing need lead.
  static readonly adrift = 10;
  static async life(name: string, days: number, most: number): Promise<Lived> {
    const [seed, calling, player] = name.split('/') as [string, string, string], t0 = performance.now();
    const who = `${calling === 'mage' ? 'elf' : 'human'}/${calling}/Wenna`;
    const lived = player === 'careful' ? await this.careful(seed, who, days) : await this.gold(seed, who, days, most);
    return { life: name, ...lived, ms: Math.round(performance.now() - t0) };
  }
  private static told(l: WeekLedger, ended: string): Omit<Lived, 'life' | 'ms'> {
    return { days: l.days, moves: l.moves, asked: l.asked, turns: l.turns, ended };
  }
  static async careful(seed: string, who: string, days: number): Promise<Omit<Lived, 'life' | 'ms'>> {
    const run = QuantityExpeditions as unknown as Stager & { as: string; standing(s: PlaySession): boolean;
      trip(s: PlaySession, n: number, seen: Map<string, Set<string>>): Promise<unknown> };
    const as = run.as;
    let ledger: WeekLedger | undefined;
    run.as = who;
    try {
      await QuantityExpeditions.run(0, { grammar: true }, seed, { start: s => { ledger = this.kept(s, days); },
        on: () => false });
      const s = ledger!.session, seen = new Map<string, Set<string>>();
      for (let n = 1; !ledger!.over && run.standing(s); n++) {
        await run.trip(s, n, seen);
        await this.herbs(s, run);
      }
    } finally { run.as = as; }
    return this.told(ledger!, this.ended(ledger!));
  }
  private static kept(s: PlaySession, days: number): WeekLedger {
    const play = s.command.bind(s), l = new WeekLedger(s, days);
    s.command = async (...a: Parameters<PlaySession['command']>) => {
      const at = FiveLoops.here(s), out = await play(...a);
      l.read(a[0].key, at);
      return out;
    };
    return l;
  }
  // Between two trips, the herbs' errand where the page holds it for an aim: the bunch fetched, and steeped.
  private static async herbs(s: PlaySession, d: Stager): Promise<void> {
    const first = (re: RegExp) => d.ids(s).find(id => re.test(id));
    const held = (aim: string) => Undertakings.held(s.campaign).some(o => o.id.endsWith(aim));
    if (!s.campaign.running) { return; }
    await d.walk(s, 'region__s1_taproom');
    if (held('_wood_fetch')) {
      await d.walk(s, 'region__s1_wood_ride');
      const pick = first(/_wood_pick(?![a-z])/);
      if (pick) { await d.act(s, pick); }
    }
    if (held('_wood_bring')) {
      await d.walk(s, 'region__s1_taproom');
      const steep = first(/_wood_steep(?![a-z])/);
      if (steep) { await d.act(s, steep); }
    }
  }
  static async gold(seed: string, who: string, days: number, most: number): Promise<Omit<Lived, 'life' | 'ms'>> {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', seed, '--as', who, '--opening', 'none']));
    const r = new Runner(journey.session), l = new WeekLedger(journey.session, days);
    let said: Said = r.said('look'), tried = new Map<string, number>(), day = 0;
    let adrift: Lived['adrift'], run: number[] = [];
    const refused: string[] = [];
    while (!l.over && !said.end && l.turns < most) {
      const at = FiveLoops.here(l.session), today = l.today();
      if (today.day > day) { day = today.day; tried = new Map(); }
      if (said.moment !== 'fight') { l.offered(said); }
      const pick = said.moment === 'fight' ? RunnerFight.through : RepetitionCensus.gold(said, tried, said.at ?? '');
      if (pick && typeof pick === 'object') {
        const on = await r.ask(JSON.stringify(pick));
        if ('error' in on) { break; }
        said = on; continue;
      }
      if (said.moment !== 'fight') {
        const lost = this.unled(said) && !FiveLoops.out(l.session, at);
        today.idle += Number(this.unled(said)); today.lost += Number(lost);
        run = lost ? [...run, l.turns] : [];
        if (run.length === this.adrift) { adrift ??= { turn: run[0]!, day: today.day, at }; }
      }
      const act = pick ?? this.waits(said);
      if (!act) { refused.push(`${at}: nothing to do but ${said.offer.primary.map(o => o.label).join(' | ')}`); break; }
      if (pick && said.moment !== 'fight') { RepetitionCensus.taken(said, tried, said.at ?? '', act); }
      const since = l.session.campaign.history.length, on = await r.ask(JSON.stringify({ act }));
      // A row the page drew and would not do: kept, and passed over for the day.
      if ('error' in on) {
        refused.push(`${at}: ${act}`);
        tried.set(`${said.at ?? ''}|${act}`, 9);
        if (refused.length > this.adrift) { break; }
        continue;
      }
      said = on;
      l.read(l.session.campaign.history.slice(since).map(e => e.action).join(' + ') || act, at);
    }
    return { ...this.told(l, said.end ? 'fallen' : l.turns >= most ? 'turns' : this.ended(l)),
      ...adrift ? { adrift } : {},
      ...refused.length ? { refused } : {} };
  }
  // Nothing of the aim's among the four, and no aim to follow: the page leaves the next thing to the player.
  private static unled(said: Said): boolean {
    return !said.led?.length && !said.offer.primary.some(o => o.aspects.includes('undertaking'));
  }
  private static ended(l: WeekLedger): string {
    return !l.session.campaign.running ? 'fallen' : l.over ? 'week' : 'stopped';
  }
  // Nothing left to do here today: the talk left, a bed, a camp, or the hours let go by.
  private static waits(said: Said): string | undefined {
    const rows = RunnerOffer.flat([...said.offer.primary, ...said.offer.rest]);
    const leave = rows.find(o => /^Take your leave|^Back$/.test(o.label));
    if (leave) { return leave.id; }
    const sleeps = [/^sleep_/, /^take_lodging/, /^camp\(/, /^rest\(/, /^wait_for_(dark|light)/, /^wait/];
    return sleeps.map(v => rows.find(o => v.test(o.does ?? o.id) || v.test(o.id))).find(Boolean)?.id;
  }
}

export class FiveLoopsReport {
  static verb(m: Move): string {
    return m.act.split(' + ').at(-1)!.split('(')[0]!.replace(/^region__[a-z]+\d+_/, '').replace(/^\w+__/, '');
  }
  static loop(l: Pick<Lived, 'moves' | 'days'>, colour: Colour): Loop {
    const moves = l.moves.filter(m => m.colour === colour), days: number[] = [];
    let since: number | undefined, spent = false, rounds = 0, again = 0;
    for (const m of moves) {
      if (m.by < 0 && since !== undefined && !spent) { spent = true; rounds++; }
      if (m.by > 0 && m.out) {
        if (spent) { again++; days.push(Math.round(10 * (m.minute - since!) / FiveLoops.day) / 10); }
        if (spent || since === undefined) { since = m.minute; spent = false; }
      }
    }
    const sum = (f: (m: Move) => boolean) => moves.filter(f).reduce((n, m) => n + Math.abs(m.by), 0);
    return { got: sum(m => m.by > 0), out: sum(m => m.by > 0 && m.out), spent: sum(m => m.by < 0), rounds, again, days,
      from: this.by(moves.filter(m => m.by > 0)), to: this.by(moves.filter(m => m.by < 0)),
      left: l.days.at(-1)?.held[colour] ?? 0 };
  }
  private static by(moves: Move[]): [string, number][] {
    const n = new Map<string, number>();
    for (const m of moves) { n.set(this.verb(m), (n.get(this.verb(m)) ?? 0) + Math.abs(m.by)); }
    return [...n].sort((a, b) => b[1] - a[1]);
  }
  static top(xs: [string, number][]): string {
    return xs.slice(0, 5).map(([k, n]) => `${k} ${n}`).join(', ') || 'nothing';
  }
  static life(l: Lived): string[] {
    const n = (f: (d: Day) => number) => l.days.reduce((t, d) => t + f(d), 0), a = l.adrift;
    const led = l.life.endsWith('careful') ? 'its own plan, no lead read'
      : `nothing led on ${n(d => d.idle)}, ${n(d => d.lost)} of them in the town`;
    const from = a ? `, ten together from turn ${a.turn}, day ${a.day + 1}, ${a.at}` : '';
    return [`${l.life}: ${l.turns} turns over ${l.days.length} days (${l.ended}, ${Math.round(l.ms / 1000)} s); `
      + led + from,
    ...Colours.map(c => {
      const x = this.loop(l, c);
      return `  ${c.padEnd(6)} got ${x.got} (${x.out} out), spent ${x.spent}, rounds ${x.rounds}, gone out again `
        + `${x.again}${x.days.length ? ` after ${x.days.join(', ')} days` : ''}; asked for on ${l.asked[c]} turns; `
        + `held by day ${l.days.map(d => d.held[c]).join(' ')}\n`
        + `         from ${this.top(x.from)}; to ${this.top(x.to)}`;
    }), `  wonders held by day ${l.days.map(d => d.wonders).join(' ')}; draughts `
      + l.days.map(d => d.draughts).join(' '), ...(l.refused ?? []).map(x => `  refused ${x}`)];
  }
  static all(lives: Lived[]): string[] {
    return ['colour  | got | of it out | spent | share spent | lives with a round | rounds | gone out again | left',
      ...Colours.map(c => {
        const xs = lives.map(l => this.loop(l, c)), n = (f: (x: Loop) => number) => xs.reduce((t, x) => t + f(x), 0);
        return `${c.padEnd(7)} | ${n(x => x.got)} | ${n(x => x.out)} | ${n(x => x.spent)} | `
          + `${Math.round(100 * n(x => x.spent) / Math.max(1, n(x => x.got)))}% | `
          + `${xs.filter(x => x.rounds).length} of ${xs.length} | ${n(x => x.rounds)} | ${n(x => x.again)} | `
          + `${n(x => x.left)}`;
      })];
  }
  static async main(argv: string[]): Promise<number> {
    const flag = (f: string) => argv.includes(f) ? argv[argv.indexOf(f) + 1] : undefined, lives: Lived[] = [];
    for (const name of flag('--lives')?.split(',') ?? FiveLoops.lives) {
      const l = await FiveLoopsWeek.life(name, Number(flag('--days') ?? 7), Number(flag('--turns') ?? 400));
      lives.push(l);
      console.log(this.life(l).join('\n'));
      const json = flag('--json');
      if (json) { writeFileSync(json, JSON.stringify(lives, null, 1)); }
    }
    console.log(this.all(lives).join('\n'));
    return 0;
  }
}
if (import.meta.main) { process.exit(await FiveLoopsReport.main(process.argv.slice(2))); }
