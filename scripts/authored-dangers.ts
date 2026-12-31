#!/usr/bin/env bun
// Every danger someone wrote, against the company it was written for, as that company first stands (28 December): the
// bands of each authored adventure, met by its own campaign's company; those of the situations, the goings-on, the
// kits and a new life's openings, as drawn worlds install them whole, met by one alone at first level (a drawn life's
// company); and every hazard. Read from the installed worlds, never a list kept by hand: a band is met where it
// stands, or, waiting off the map, at the first place its adventure brings it to.
//   A band: who they are; how the fight comes ("at once", its first blows from hiding "sprung", signed where a sign
//     gives it away first; "warns", with a turn to go; "chosen", the company's own act; "set on" where a rule of the
//     adventure's own begins it); what the page says of it beforehand (DangerSense) and whether it asks; and the
//     share won at the first level (and with --second at the second), over --trials fights by the game's own tactics
//     (ForecastCalibration), with how often the one who plays fell, and what a loss is (killed, or taken).
//   A hazard: how often it fells one of the company, whole, at the first level; and whether an act risks it or a rule
//     brings it.
//   bun scripts/authored-dangers.ts [--trials 200] [--only tallow,the-dorothea] [--worlds s0,a1] [--under 60]
//     [--second] [--hazards] [--json]    (--under: only bands won less often than that at the first level)
import '../src/boot/preload';
import { Glob } from 'bun';
import { type Entity, ModuleWriter } from 'kyr-lang';
import type { Campaign } from '../src/campaign/campaign';
import { Encounters } from '../src/campaign/encounters';
import { Items } from '../src/campaign/items';
import { CreatureStore } from '../src/creature-store';
import type { Creature } from '../src/creature';
import { ForecastCalibration } from '../src/autoplay/forecast-calibration';
import { ForecastTool } from '../src/cli/forecast-tool';
import { PlayTool } from '../src/cli/play-tool';
import { DangerSense } from '../src/presentation/danger-sense';
import { Marks } from '../src/presentation/marks';
import type { Journey } from '../src/session/journey';
import { FightBudget } from './fight-budget';
import { NoviceMeeting } from './novice-meeting';
import { TestWorkers } from './test-workers';

// by: the adventure's own rules that set the band on the company, unasked.
export interface Danger { id: string; of: string; band: string; name: string; foes: string; company: number;
  meets: string; by: string; said: string; asks: boolean; first: number; second?: number; fell: number; loss: string }
export interface HazardRead { id: string; of: string; hazard: string; name: string; effect: string; fells: number;
  by: string }
interface Met { journey: Journey; of: string; company: Creature[]; trials: number; second: boolean }
type Written = { id: string; effects?: unknown[]; success?: unknown[]; failure?: unknown[] };
export interface Survey { bands: Danger[]; hazards: HazardRead[] }

export class AuthoredDangers {
  static readonly worlds = 's0,a1,iscoed,s0+oubliette,s0+ravine,s0+hole,s0+undercroft,s0+adit';
  static readonly shares = 5;
  static readonly away = /__(nowhere|limbo|offstage|off_?stage|elsewhere)\w*$/;
  static flag(args: string[], name: string, given: string): string { return FightBudget.option(args, name, given); }
  // The rules and the acts of the installed world, with what each does.
  private static written(c: Campaign): { rules: Written[]; acts: Written[] } {
    const m = c.world.module as unknown as { rules?: Written[]; actions?: Written[] };
    return { rules: m.rules ?? [], acts: m.actions ?? [] };
  }
  private static asserted(effects: unknown[] | undefined, name: string): string[][] {
    return (effects as { kind: string; call?: { name: string; args: string[] } }[] ?? [])
      .filter(e => e.kind === 'assert' && e.call?.name === name).map(e => e.call!.args);
  }
  // Whether effects say a relation first of someone (that a band assails, that a hazard strikes).
  private static does(effects: unknown[] | undefined, name: string, of: string): boolean {
    return this.asserted(effects, name).some(a => a[0] === of);
  }
  // Where a band is met: where it stands, or the first place its adventure's rules and acts bring it to.
  static place(c: Campaign, band: string): string | undefined {
    const at = c.world.one('at', band), places = new Set(c.world.module.entities.filter(e => e.space).map(e => e.id));
    if (at && !this.away.test(at)) { return at; }
    const { rules, acts } = this.written(c);
    return [...rules.map(r => r.effects), ...acts.flatMap(a => [a.success, a.failure])]
      .flatMap(e => this.asserted(e, 'at')).find(a => a[0] === band && places.has(a[1]!) && !this.away.test(a[1]!))?.[1]
      ?? c.world.one('at', c.playerActor!);
  }
  // The rules of the adventure's own that set a band on the company; by any of them or of its acts (every: true), that
  // one is a danger though it stands at peace till then.
  static setOn(c: Campaign, band: string, every = false): string[] {
    const { rules, acts } = this.written(c);
    const ofActs = every ? acts.filter(a => this.does(a.success, 'assails', band) || this.does(a.failure, 'assails', band)) : [];
    return [...rules.filter(r => this.does(r.effects, 'assails', band)), ...ofActs].map(r => r.id);
  }
  static bands(c: Campaign): string[] {
    const own = new Set(ForecastTool.bands(c));
    return Object.keys(c.readout.inhabitants).filter(b => own.has(b)
      || b !== c.playerActor && this.setOn(c, b, true).length > 0);
  }
  private static fought(at: Met, band: string, assault: boolean, level: number) {
    const c = at.journey.campaign, company = level > 1 ? at.company.map(m => FightBudget.raised(m, level)) : at.company;
    const encounter = Encounters.of(c, { group: band, members: company.map(m => m.id), seed: band, assault });
    const ids = new Set(encounter.participants.map(p => p.creatureId)), ours = new Set(company.map(m => m.id));
    const creatures = [...company, ...c.readout.creatures.filter(k => ids.has(k.id) && !ours.has(k.id))];
    const fights = Array.from({ length: at.trials }, (_, i) =>
      ForecastCalibration.fight({ encounter, creatures, catalog: c.catalog }, `authored:${band}:${level}:${i}`));
    const [won, fell] = [fights.filter(f => f.won), fights.filter(f => f.lead)]
      .map(fs => Math.round(fs.length / at.trials * 100)) as [number, number];
    return { won, fell };
  }
  static band(at: Met, band: string): Danger | undefined {
    const { journey, company } = at, c = journey.campaign, party = c.playerActor!, place = this.place(c, band);
    const was = [c.world.one('at', band), c.world.one('at', party)], members = c.readout.inhabitants[band] ?? [];
    if (!place || !members.length) { return undefined; }
    journey.put(band, place);
    const name = c.module.entities.find(e => e.id === band)?.name ?? band;
    const met = NoviceMeeting.read(c, { id: band, name, members, place, where: place, installation: '', trouble: '',
      minutes: 0 }, company);
    journey.put(party, place);
    const said = DangerSense.reckon(c, band), forced = met.meeting === 'at once';
    const first = this.fought(at, band, forced, 1);
    const second = at.second ? this.fought({ ...at, trials: at.trials / 2 }, band, forced, 2).won : undefined;
    const how = forced ? [met.moment === 'sprung' ? 'sprung' : 'at once', ...met.signed ? ['signed'] : [],
      ...met.heard ? ['heard'] : []].join(', ') : this.setOn(c, band).length ? 'set on'
      : met.meeting === 'warns' ? 'warns' : 'chosen';
    const taken = c.world.relates('takesPrisoners') && c.world.test(ModuleWriter.call('takesPrisoners', band));
    if (was[0]) { journey.put(band, was[0]); }
    if (was[1]) { journey.put(party, was[1]); }
    return { id: band, of: at.of, band: band.replace(/^.*__/, ''), name, foes: this.foes(c, members),
      company: company.length,
      meets: how, by: this.setOn(c, band).map(r => r.replace(/^\w+?__/, '')).join('; '), said: said?.danger ?? '-',
      asks: !!said && Marks.asks(said), first: first.won,
      ...second === undefined ? {} : { second }, fell: first.fell, loss: said?.bout ? 'bout' : taken ? 'taken' : 'killed' };
  }
  private static foes(c: Campaign, members: string[]): string {
    const kinds = members.map(id => c.readout.creatures.find(k => k.id === id)).filter(k => !!k)
      .map(k => `${k.raceId}${k.classId ? ` ${k.classId}` : ''} L${k.base.level}`);
    return [...new Set(kinds)].map(k => `${kinds.filter(x => x === k).length} ${k}`).join(', ');
  }
  // How often a hazard fells the one it falls on, whole, over the company.
  static hazard(at: Met, h: Entity): HazardRead {
    const c = at.journey.campaign, n = Math.max(20, Math.ceil(at.trials / at.company.length));
    let fells = 0;
    for (const m of at.company) {
      for (let i = 0; i < n; i++) {
        const store = new CreatureStore(c.catalog, [m]);
        Items.expose(store, { target: m.id, ability: h.id, source: h.id, seed: `hazard:${h.id}:${m.id}:${i}`,
          entities: c.module.entities });
        if (store.get(m.id).state.hp <= 0) { fells++; }
      }
    }
    const { rules, acts } = this.written(c);
    const by = [...acts.filter(a => this.does(a.success, 'strikes', h.id)).map(a => `act ${a.id}`),
      ...acts.filter(a => this.does(a.failure, 'strikes', h.id)).map(a => `failing ${a.id}`),
      ...rules.filter(r => this.does(r.effects, 'strikes', h.id)).map(r => `rule ${r.id}`)];
    return { id: h.id, of: at.of, hazard: h.id.replace(/^.*__/, ''), name: h.name ?? '', effect: h.effect ?? '',
      fells: Math.round(fells / (n * at.company.length) * 100), by: by.map(x => x.replace(/\w+__/, '')).join('; ') || '-' };
  }
  // What one part of the corpus holds: an adventure's campaign, or a drawn world with its situations and goings-on
  // installed whole (or an opening of a new life's: world+opening), its own country (region) left to the world gate;
  // only what the first world has not, and of the first a share, so that several processes read it at once.
  static async part(part: string, trials: number, second = false): Promise<Survey> {
    const [kind = '', of = ''] = part.split('='), [world = '', share] = of.split('/').map(String);
    const { journey } = await this.begun(kind, world), c = journey.campaign, ids = c.readout.partyIds;
    const at: Met = { journey, of: world, trials, second,
      company: ids.map(id => FightBudget.raised(c.readout.creatures.find(k => k.id === id)!, 1)) };
    const first = this.worlds.split(',')[0]!, before = new Set(kind !== 'world' || world === first ? []
      : (await this.begun(kind, first)).journey.campaign.module.entities.map(e => e.id));
    const own = new Set(c.module.entities.map(e => e.id)
      .filter(id => (kind !== 'world' || this.installed(c, id)) && !before.has(id)));
    return { bands: this.shared(this.bands(c).filter(b => own.has(b)), share).flatMap(b => this.band(at, b) ?? []),
      hazards: this.shared(c.module.entities.filter(e => e.type === 'hazard' && own.has(e.id)), share)
        .map(e => this.hazard(at, e)) };
  }
  private static shared<T>(xs: T[], share?: string): T[] {
    return share ? xs.filter((_, i) => i % this.shares === Number(share)) : xs;
  }
  private static begun(kind: string, of: string): ReturnType<typeof PlayTool.start> {
    const [world = '', opening] = of.split('+');
    return PlayTool.start(PlayTool.parse(kind === 'campaign' ? [`data/campaigns/${of}.campaign.json`]
      : ['--world', world, '--whole', '--as', 'human/warrior/Wenna', ...opening ? ['--opening', opening] : []]));
  }
  private static installed(c: Campaign, id: string): boolean {
    return !/^(canon|region)/.test(id) && c.installations.some(m => m.id === id.replace(/__.*$/, ''));
  }
  static parts(args: string[]): string[] {
    const only = this.flag(args, 'only', '').split(',').filter(Boolean);
    const [first, ...rest] = this.flag(args, 'worlds', this.worlds).split(',');
    const all = [...[...new Glob('*.campaign.json').scanSync('data/campaigns')].sort()
      .map(f => `campaign=${f.replace('.campaign.json', '')}`), ...rest.map(w => `world=${w}`),
    ...Array.from({ length: this.shares }, (_, i) => `world=${first}/${i}`)];
    return only.length ? all.filter(p => only.some(o => p === `campaign=${o}` || p.startsWith(`world=${o}`))) : all;
  }
  // One part read in a process of its own; one that fails fails the survey, by its name.
  private static async read(part: string, args: string[]): Promise<Survey> {
    const child = Bun.spawn(['bun', import.meta.path, '--part', part, '--trials', this.flag(args, 'trials', '200'),
      ...args.includes('--second') ? ['--second'] : []], { stderr: 'pipe' });
    const [said, error] = await Promise.all([new Response(child.stdout).text(), new Response(child.stderr).text()]);
    if (await child.exited) { throw new Error(`${part} (exit ${child.exitCode}): ${error.trim().split('\n').at(-1)}`); }
    return JSON.parse(said.slice(said.indexOf('{"bands"'))) as Survey;
  }
  // The parts read by several processes at once, each taking the next as it is free, the drawn worlds two at a time
  // (each holds a world whole: five at once went past heavy.sh's ceiling); a band two worlds hold said once.
  static async survey(args: string[]): Promise<Survey> {
    const parts = this.parts(args), read = new Map<string, Survey>();
    for (const [kind, most] of [['campaign', 10], ['world', 2]] as const) {
      const left = parts.filter(p => p.startsWith(kind));
      await Promise.all(Array.from({ length: TestWorkers.allowed(most, 0.6) }, async () => {
        for (let part = left.pop(); part; part = left.pop()) { read.set(part, await this.read(part, args)); }
      }));
    }
    const all = parts.flatMap(p => read.get(p) ?? []);
    return { bands: this.once(all.flatMap(r => r.bands)), hazards: this.once(all.flatMap(r => r.hazards)) };
  }
  private static once<T extends { id: string }>(xs: T[]): T[] {
    return xs.filter((x, i) => xs.findIndex(y => y.id === x.id) === i);
  }
  static row(d: Danger): string {
    return [d.of.padEnd(22), d.band.padEnd(20), `${d.company} v ${d.foes}`.padEnd(44), d.meets.padEnd(18),
      `${d.said}${d.asks ? ' asks' : ''}`.padEnd(12), `L1 ${String(d.first).padStart(3)}`,
      ...d.second === undefined ? [] : [`L2 ${String(d.second).padStart(3)}`], `falls ${String(d.fell).padStart(3)}`,
      d.loss, d.by].join('  ');
  }
  static async main(args: string[]): Promise<void> {
    const part = this.flag(args, 'part', '');
    if (part) {
      const trials = Number(this.flag(args, 'trials', '200'));
      console.log(JSON.stringify(await this.part(part, trials, args.includes('--second'))));
      return;
    }
    const { bands, hazards } = await this.survey(args), under = Number(this.flag(args, 'under', '101'));
    if (args.includes('--json')) { console.log(JSON.stringify({ bands, hazards })); return; }
    for (const d of bands.filter(b => b.first < under)) { console.log(this.row(d)); }
    console.log(`${bands.length} bands; ${bands.filter(b => b.first < 50).length} won less than half the time at the first level`);
    if (!args.includes('--hazards')) { return; }
    for (const h of hazards) {
      console.log([h.of.padEnd(20), h.hazard.padEnd(18), `fells ${String(h.fells).padStart(3)}`, h.effect.slice(0, 80).padEnd(80), h.by].join('  '));
    }
  }
}
if (import.meta.main) { await AuthoredDangers.main(process.argv.slice(2)); }
