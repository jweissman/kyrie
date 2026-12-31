import '../../src/boot/preload';
import { Earned, ModuleWriter, QueryIndex, type Operator, type Predicate } from 'kyr-lang';
import type { Campaign } from '../../src/campaign/campaign';
import { Crossing } from '../../src/campaign/crossing';
import type { BundleRequest } from '../../src/campaign/module-bundle';
import { InstalledBy } from '../../src/installed-by';
import { FirstHour } from '../../test/support/first-hour';
import { HonestPlayer } from '../../test/support/honest-player';
import { LedWatch } from '../../test/support/led-watch';
import { SituationsMet, stages, type Stage } from './situations-met';

// Why a story near a led life was never said to it (OR-13850): the stories of the library in its world that are no
// favour, each with how far the life came (SituationsMet), and of each that was never said what stood between them,
// read off the life itself a page at a time:
//   waits     held back until the company nears it (and how near it came), waiting on a condition (which, and what of
//             it did not hold at the end), or in the world since a move;
//   word      each fact that leads to a place of it: who brings it up or knows it, where, how far from the company at
//             the nearest, the moves the company was in their call, and what kept them from saying it at each;
//   talk      its own topics: with whom, the moves the company stood by them, and what of each did not hold;
//   aims      the aims toward its places, by the move each was held from, shown from and followed at.
//   bun scripts/census/unsaid.ts [--moves=100] "s0 warrior" "s4 mage" …      (a life to a block, in words)
interface Said { near: number; call: Map<string, number[]> }
interface Aim { held: number; shown?: number; followed: number[] }
export class Unsaid {
  private readonly met: SituationsMet;
  private readonly words = new Map<string, Said>();
  private readonly aims = new Map<string, Aim>();
  private readonly nearest = new Map<string, number>();
  private readonly since = new Map<string, number>();
  private readonly talk = new Map<string, Map<string, number[]>>();
  private readonly trail: string[] = [];
  private readonly told = new Map<string, number>();
  private mapped?: number;
  constructor(private readonly c: Campaign) { this.met = new SituationsMet(c); }
  // Each life led for its moves, and what it had to do with every story.
  static async life(seed: string, calling: string, moves: number): Promise<string> {
    const { s } = await FirstHour.made(calling, undefined, seed), h = new HonestPlayer(s), of = new Unsaid(s.campaign);
    let n = 0;
    for (; n < moves && s.campaign.running; n++) {
      of.met.page(n, h.glanced); of.page(n, h);
      const from = s.campaign.history.length;
      if (await LedWatch.step(h)) { break; }
      of.met.moved(n, s.campaign.history.slice(from));
    }
    return [`# ${seed} ${calling}, ${n} moves`, ...of.report()].join('\n');
  }
  private page(n: number, h: HonestPlayer): void {
    const { c } = this, w = c.world, here = w.one('at', 'party') ?? '', { screen, glance } = h.glanced;
    const followed = screen.aims?.find(a => a.followed)?.id;
    if (Earned.of(w, 'party').includes('the_map')) { this.mapped ??= n; }
    this.trail.push(`${here} <${followed ?? '-'}>`);
    for (const a of screen.aims ?? []) {
      const aim = this.aims.get(a.id) ?? this.aims.set(a.id, { held: n, followed: [] }).get(a.id)!;
      if (a.followed) { aim.followed.push(n); }
      if (glance.acts.some(x => x.for?.includes(a.id) || x.command?.includes(a.id))) { aim.shown ??= n; }
    }
    for (const r of w.related('knows', 'party')) { if (!this.told.has(r.args[1]!)) { this.told.set(r.args[1]!, n); } }
    for (const [id, , asked] of this.placed()) {
      const far = Crossing.hexes(c.module, here, this.places(id, asked));
      if (far !== undefined) { this.nearest.set(id, Math.min(far, this.nearest.get(id) ?? Infinity)); }
      if (!asked && !this.since.has(id)) { this.since.set(id, n); }
      if (!asked) { this.topics(id, n); }
    }
    if (w.relates('bringsUp')) { for (const { args: [who, fact] } of w.related('bringsUp')) { this.word(who!, fact!, n, here); } }
  }
  // Somebody with a word of the country: how near, and what keeps them from it where the company is in their call.
  private word(who: string, fact: string, n: number, here: string): void {
    const w = this.c.world, key = `${who} ${fact}`, at = w.one('at', who) ?? '';
    const said = this.words.get(key) ?? this.words.set(key, { near: Infinity, call: new Map() }).get(key)!;
    said.near = Math.min(said.near, Crossing.hexes(this.c.module, here, [at]) ?? Infinity);
    if (!w.test(ModuleWriter.call('inCall', who, here))) { return; }
    const next = w.number(ModuleWriter.call('broughtUpNext', 'clock')) ?? 0, day = w.number(ModuleWriter.call('day', 'clock')) ?? 0;
    const why = w.test(ModuleWriter.call('knows', 'party', fact)) ? 'known' : day < next ? `another brought up, next on day ${next} (day ${day})`
      : this.failing(QueryIndex.of(this.c.module, 'wouldBringUp')!.body, { g: who, f: fact, c: 'party' }) ?? 'nothing: free to say it';
    this.add(said.call, why, n);
  }
  private topics(id: string, n: number): void {
    const { module, world: w } = this.c, here = w.one('at', 'party');
    for (const a of module.actions as Operator[]) {
      const who = a.speaker;
      if (!who || a.identity?.installation !== id || w.one('at', who) !== here) { continue; }
      const why = this.failing(a.requires, { actor: 'party', site: here! }) ?? 'can be said now';
      this.add(this.talk.get(id) ?? this.talk.set(id, new Map()).get(id)!, `${who}: ${a.schema ?? a.id}: ${why}`, n);
    }
  }
  private add(to: Map<string, number[]>, why: string, n: number): void {
    (to.get(why) ?? to.set(why, []).get(why)!).push(n);
  }
  private failing(when: Predicate, bound: Record<string, string>): string | undefined {
    let held: Predicate | undefined;
    for (const part of Unsaid.parts(when)) {
      const asked: Predicate = held ? { kind: 'and', left: held, right: part } : part;
      try { if (!this.c.world.test(asked, bound)) { return ModuleWriter.predicate(part).slice(0, 160); } }
      catch (e) { return `${ModuleWriter.predicate(part).slice(0, 160)} (not asked: ${(e as Error).message.slice(0, 80)})`; }
      held = asked;
    }
    return undefined;
  }
  private static parts(p: Predicate): Predicate[] { return p.kind === 'and' ? [...this.parts(p.left), ...this.parts(p.right)] : [p]; }
  // Every situation of the library in this world: installed, or asked for and not yet in.
  private placed(): [string, string, BundleRequest?][] {
    const { held = [], awaited = [] } = this.c.tickState.current, lib = SituationsMet.library();
    const asked = [...held.flatMap(p => p.requests), ...awaited].flatMap((r): [string, string, BundleRequest][] => {
      const rows = [r, ...r.among ?? []].flatMap(x => /situations\/([\w-]+)\//.exec(x.bundle)?.[1] ?? []);
      return rows.map((of): [string, string, BundleRequest] => [rows.length > 1 ? `${r.id}/${of}` : r.id, of, r]);
    });
    const inside = this.c.installations.flatMap((m): [string, string][] => {
      const of = lib.find(s => s.title === m.name)?.id;
      return of ? [[m.id, of]] : [];
    });
    return [...inside, ...asked];
  }
  private places(id: string, asked?: BundleRequest): string[] {
    const { module, world, installations: all } = this.c;
    const mine = asked ? [] : module.entities.filter(e => InstalledBy.of(e) === id).map(e => e.id);
    const given = asked ? Object.values(asked.imports ?? {}).flatMap(v => {
      const [of, name] = v.split('.') as [string, string];
      return all.find(m => m.id === of)?.exports[name] ?? [];
    }) : all.find(m => m.id === id)?.roles?.map(r => r.entity) ?? [];
    return [...mine, ...given].filter(e => e !== 'party').flatMap(e => world.one('at', e) ?? e);
  }
  private report(): string[] {
    const known = this.c.tickState.current.held ?? [], out: string[] = [];
    for (const [id, of, asked] of this.placed()) {
      if (SituationsMet.favours.has(of)) { continue; }
      const got = this.met.reached[of] ?? {}, far = stages.filter((s: Stage) => got[s] !== undefined).at(-1) ?? 'none';
      out.push(`## ${of} (${id}): ${far} ${stages.flatMap(s => got[s] === undefined ? [] : [`${s} ${got[s]}`]).join(', ')}`);
      const unit = known.find(p => p.requests.includes(asked!));
      const query = asked?.awaits && QueryIndex.of(this.c.module, asked.awaits);
      out.push(`  waits: ${unit ? `held back, nearest ${this.nearest.get(id)} hexes${unit.due !== undefined ? `, due ${unit.due}` : ''}`
        : query ? `on ${ModuleWriter.predicate(query.body).slice(0, 300)} | fails now: ${this.failing(query.body, {}) ?? 'nothing'}, nearest ${this.nearest.get(id)}`
          : asked ? `asked, ${JSON.stringify(asked).slice(0, 200)}` : `in since ${this.since.get(id)}, nearest ${this.nearest.get(id)}`}`);
      if (unit) { out.push(`  carriers: ${this.carriers(unit.requests)}`); }
      if (stages.indexOf(far as Stage) <= stages.indexOf('near')) { out.push(...this.unsaid(id, asked)); }
    }
    out.push(`## the map: ${this.mapped === undefined ? 'never had' : `had at ${this.mapped}`}`);
    out.push('## words never leading to a story above, and all others', ...[...this.words].map(([k, s]) => `  ${k}: ${this.said(s)}`));
    out.push('## aims', ...[...this.aims].map(([id, a]) => `  ${id}: held ${a.held}, shown ${a.shown ?? 'never'}, followed ${Unsaid.spans(a.followed)}`));
    out.push('## trail', ...this.trail.map((t, i) => `  ${i} ${t}`));
    return out;
  }
  // Who would carry the word of what is held back, how near the company came to them, and whether it stood by them.
  private carriers(requests: readonly BundleRequest[]): string {
    const all = this.c.installations, w = this.c.world, stood = new Set(this.trail.map(t => t.split(' ')[0]));
    const ids = requests.filter(r => /^\w*word\d+$/.test(r.id)).flatMap(r => Object.entries(r.imports ?? {}))
      .flatMap(([, v]) => all.find(m => m.id === v.split('.')[0])?.exports[v.split('.')[1]!] ?? [])
      .filter(e => w.one('at', e));
    return [...new Set(ids)].map(e => `${e} at ${w.one('at', e)}${stood.has(w.one('at', e)) ? ' (stood there)' : ''}`).join(', ') || 'none';
  }
  private unsaid(id: string, asked?: BundleRequest): string[] {
    const w = this.c.world, places = new Set(this.places(id, asked)), out: string[] = [];
    const facts = w.relates('leadsTo') ? w.related('leadsTo').filter(r => places.has(r.args[1]!)).map(r => r.args[0]!) : [];
    for (const f of new Set(facts)) {
      const by = [...this.words].filter(([k]) => k.endsWith(` ${f}`));
      out.push(`  word ${f}: company knows ${this.told.get(f) ?? 'never'}; known to ${w.related('knows').filter(r => r.args[1] === f)
        .map(r => `${r.args[0]} at ${w.one('at', r.args[0]!)}`).join(', ') || 'nobody else'}`);
      for (const [k, s] of by) { out.push(`    ${k.split(' ')[0]}: ${this.said(s)}`); }
    }
    for (const [why, ns] of this.talk.get(id) ?? []) { out.push(`  talk ${why}: ${Unsaid.spans(ns)}`); }
    for (const o of this.c.module.objectives ?? []) {
      if (!o.toward?.some(p => places.has(p)) || !this.aims.has(o.id)) { continue; }
      const a = this.aims.get(o.id)!;
      out.push(`  aim ${o.id}: held ${a.held}, shown ${a.shown ?? 'never'}, followed ${Unsaid.spans(a.followed)}`);
    }
    const own = this.c.module.entities.filter(e => InstalledBy.of(e) === id && w.one('at', e.id) && e.type === 'group').map(e => `${e.id} at ${w.one('at', e.id)}`);
    if (own.length) { out.push(`  people: ${own.join(', ')}`); }
    return out;
  }
  private said(s: Said): string {
    return `nearest ${s.near}; ${[...s.call].map(([why, ns]) => `${why}: ${Unsaid.spans(ns)}`).join(' | ') || 'never in call'}`;
  }
  private static spans(ns: readonly number[]): string {
    const out: [number, number][] = [];
    for (const n of ns) {
      const last = out.at(-1);
      if (last && last[1] >= n - 1) { last[1] = n; } else { out.push([n, n]); }
    }
    return out.map(([a, b]) => a === b ? `${a}` : `${a}-${b}`).join(', ') || 'never';
  }
}
if (import.meta.main) {
  const args = process.argv.slice(2), moves = Number(args.find(a => a.startsWith('--moves='))?.slice(8) ?? 100);
  for (const life of args.filter(a => !a.startsWith('--'))) {
    const [seed, calling] = life.split(' ') as [string, string];
    console.log(await Unsaid.life(seed, calling, moves));
  }
  process.exit(0);
}
