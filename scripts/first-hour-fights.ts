import { readFileSync } from 'node:fs';
import { PlayTool } from '../src/cli/play-tool';
import { Runner } from '../src/cli/runner';
import type { PlaySession } from '../src/session/play-session';
import type { CampaignEvent } from '../src/record/command-event';
import type { CombatEvent } from '../src/model';
import type { Danger } from '../src/presentation/danger-sense';
import { Foregone } from '../src/ui/foregone';
import { ScreenModel } from '../src/ui/screen-model';
import { AsMeant } from '../test/support/as-meant';
import { FirstHour } from '../test/support/first-hour';
import { HonestPlayer } from '../test/support/honest-player';
import type { CampaignView } from '../src/campaign-view';
import { Keepers, Stakes, type Stake } from '../src/process';
import { ReadyClock } from '../src/ready-clock';
import { LoopCensus } from './census/loop';
import { FirstHourBands } from './first-hour-bands';

// The first hour's fights as the supported route's own company plays them (CB-01: "a pinned measure of the first
// hour's fights as played by the route's own company (one and a hire)"; BRIEF §3.3: consequential, legible, genuinely
// risky). Iscoed, the warrior and the hire the walk takes on: the golden walk's lines as meant (AsMeant), and the
// gold-follower (HonestPlayer, the page's lead for up to 80 steps). For each fight, read from the command's own
// record of it (CampaignEvent.combat): its rounds (one initiative a round), the hit points the company lost and
// whether any of it was hit, whether the foes' leader (the stoutest of them) lived past the first round, how it ended,
// and what the company's reckoning said of the foe before it (Screen.people's reckoning, DangerSense), or that none
// was said, the fight having come at it. Then every band in the first hour's reach (FirstHourBands).
// And of each fight what there was to it (DR-547, OR-13520): which of the four things that make one worth putting to a
// player it had (Stakes, read of the world as it stood before it; its cost by the reckoning, or, none said, by what
// it came to), whether it was put to them on a page or told in a line, and whether it ended with nothing spent;
// and how many of those met were passed some other way. Read as well in the village the site hands out, a warrior's
// first eighty moves in each of its four countries (LoopCensus.site).
//   bun scripts/first-hour-fights.ts [--walks] [--village]     (the walks alone; the village's alone)
export interface Fought {
  walk: string; turn: number; command: string; foes: string[]; rounds: number; lost: number; hit: boolean;
  leader?: string; leaderLived: boolean; ended: 'won' | 'fled' | 'fell' | 'undecided';
  said: Danger | 'unsaid'; has: Stake[]; put: boolean; spent: boolean;
}
export interface FoesMet { fought: Fought[]; met: number; passed: number }
interface Walk { name: string; as?: string; seed?: string; lines?: string; steps?: number }
// Where a fight was fought from: the walk, its turn, the company as it stood, and what was said of whom before it.
interface From {
  walk: string; turn: number; company: Set<string>; said: Map<string, Danger>;
  world: CampaignView['world']; spent: number;
}
export class FirstHourFights {
  static readonly walks: Walk[] = [
    { name: 'warrior', as: 'human/warrior/Wenna', lines: 'doc/architecture/mission-22/golden/warrior-walk.txt' },
    { name: 'gold', as: 'human/warrior/Wenna', steps: 80 }];
  static readonly village: Walk[] = LoopCensus.site.map(seed => ({ name: seed, seed, steps: 80 }));
  // What the company's reckoning says now of each it could fight here.
  static said(s: PlaySession): Map<string, Danger> {
    return new Map(ScreenModel.build(s.campaign).people.flatMap(p => p.reckoning ? [[p.id, p.reckoning.danger]] : []));
  }
  static read(s: PlaySession, e: CampaignEvent, from: From): Fought {
    const c = e.combat, round: number[] = [], creatures = s.campaign.readout.creatures, { company } = from;
    let r = 0;
    for (const x of c) { if (x.type === 'initiative') { r++; } round.push(r); }
    const ids = new Set(c.flatMap(x => FirstHourFights.who(x)));
    const foes = [...ids].filter(id => !company.has(id) && creatures.some(k => k.id === id));
    const lost = c.reduce((n, x) => n + (x.type === 'damage' && company.has(x.target) ? x.amount : 0), 0);
    const hit = lost > 0 || c.some(x => x.type === 'attack' && x.success && company.has(x.target));
    const leader = [...foes].sort((a, b) => FirstHourFights.hp(s, b) - FirstHourFights.hp(s, a))[0];
    const at = leader ? FirstHourFights.died(c, leader) : -1;
    const fell = [...company].some(id => FirstHourFights.died(c, id) >= 0);
    const beaten = foes.length > 0 && foes.every(id => FirstHourFights.died(c, id) >= 0);
    const fled = c.some(x => x.type === 'flee' && x.success);
    const known = foes.map(id => from.said.get(id.replace(/_person$/, '')) ?? from.said.get(id)).find(Boolean);
    return { walk: from.walk, turn: from.turn, command: e.action, foes: foes.map(id => FirstHourFights.named(s, id)),
      rounds: r, lost, hit, ...leader ? { leader: FirstHourFights.named(s, leader) } : {},
      leaderLived: at < 0 || round[at]! > 1,
      ended: fell ? 'fell' : beaten ? 'won' : fled ? 'fled' : 'undecided', said: known ?? 'unsaid',
      has: this.stakes(s, foes, from, known ? known !== 'slight' : lost > 0), put: false,
      spent: lost > 0 || this.drawn(s) > from.spent };
  }
  // What there was to it, of the world as it stood before a blow.
  private static stakes(s: PlaySession, foes: string[], { world }: From, cost: boolean): Stake[] {
    const { module, playerActor, schemaList, actors } = s.campaign, at = { world, module, playerActor, schemaList };
    const band = actors.find(a => a.members.some(m => foes.includes(m)))?.id;
    return [...cost ? ['cost' as const] : [], ...band ? Stakes.of(at, band, foes.length) : []];
  }
  // Which of a command's fights the page puts to its player, in their order: the page's own rule (Foregone), asked at
  // each one's first turn. The gold-follower fights as the page's "let them fight" does, whatever the page asks.
  private static putting(honest: HonestPlayer, put: boolean[]): void {
    const c = honest.s.campaign;
    honest.glanced.watching = (how, command) => {
      const page = new Foregone(ScreenModel.build(c), command, () => c), seen = new WeakSet<object>();
      return battle => {
        if (!seen.has(battle)) { seen.add(battle); put.push(!page.through(battle, false)); }
        return how(battle);
      };
    };
  }
  // What the company has drawn on: power, and what is had so many times a day.
  private static drawn(s: PlaySession): number {
    const { partyIds, creatures } = s.campaign.readout;
    return creatures.filter(k => partyIds.includes(k.id)).reduce((n, k) => n - k.state.mana
      + Object.values(k.state.daily ?? {}).reduce<number>((a, b) => a + Number(b), 0), 0);
  }
  private static hp(s: PlaySession, id: string): number {
    return s.campaign.readout.creatures.find(k => k.id === id)?.base.maxHp ?? 0;
  }
  private static named(s: PlaySession, id: string): string {
    return `${s.campaign.readout.creatures.find(k => k.id === id)?.name ?? id} (${FirstHourFights.hp(s, id)} hp)`;
  }
  private static who(x: CombatEvent): string[] {
    return [...'actor' in x ? [x.actor] : [], ...'target' in x ? [x.target] : []];
  }
  private static died(c: CombatEvent[], id: string): number {
    return c.findIndex(x => x.type === 'death' && x.actor === id);
  }
  private static async begun(w: Walk): Promise<PlaySession> {
    return w.seed ? (await FirstHour.made('warrior', undefined, w.seed)).s
      : (await PlayTool.start(PlayTool.parse(['--earned', '--world', 'iscoed', '--as', w.as!]))).journey.session;
  }
  // Where the company stands before a turn.
  static before(s: PlaySession, at: Pick<From, 'walk' | 'turn' | 'said'>): From {
    return { ...at, company: new Set(s.campaign.readout.partyIds), world: s.campaign.world, spent: this.drawn(s) };
  }
  static async walk(w: Walk): Promise<Fought[]> { return (await this.met(w)).fought; }
  static async met(w: Walk): Promise<FoesMet> {
    const s = await this.begun(w), r = new Runner(s), honest = new HonestPlayer(s), out: Fought[] = [];
    const lines = w.lines ? readFileSync(w.lines, 'utf8').split('\n').filter(l => l.trim() && !l.startsWith('#'))
      : Array.from({ length: w.steps ?? 0 }, () => '');
    const said = new Map<string, Danger>(), met = new Set<string>(), fought = new Set<string>(), put: boolean[] = [];
    this.putting(honest, put);
    for (const [turn, line] of lines.entries()) {
      for (const [id, d] of this.said(s)) { said.set(id, d); }
      const c = s.campaign, from = c.history.length, before = this.before(s, { walk: w.name, turn, said });
      Keepers.bands(c, c.world.one('at', 'party') ?? '').forEach(b => met.add(b));
      if (w.lines) { await AsMeant.ask(r, line); } else if (!await honest.step()) { break; }
      // The lines as meant are the runner's, which puts a fight as the page does: one told in a line is engaged.
      if (w.lines) { put.push(s.transcript.steps.at(-1)?.combat?.[0]?.ability !== ReadyClock.engage.id); }
      const asked = put.splice(0);
      for (const e of c.history.slice(from).filter(h => h.combat.some(x => x.type === 'initiative'))) {
        out.push({ ...this.read(s, e, before), put: asked.length ? asked.shift()! : true });
        const foes = new Set(e.combat.flatMap(x => this.who(x)));
        for (const a of c.actors.filter(x => !x.player && x.members.some(m => foes.has(m)))) {
          met.add(a.id); fought.add(a.id);
        }
      }
      if (ScreenModel.build(c).party.every(m => m.hp <= 0)) { break; }
    }
    return { fought: out, met: met.size, passed: [...met].filter(b => !fought.has(b)).length };
  }
  // The three counts of doc/design/asperity.md, over some walks.
  static counted(walks: readonly FoesMet[]): string {
    const all = walks.flatMap(w => w.fought), put = all.filter(f => f.put);
    const [met, passed] = (['met', 'passed'] as const).map(k => walks.reduce((n, w) => n + w[k], 0));
    return `${all.length} fights, ${put.length} put to the player; of those, ${
      put.filter(f => f.has.length >= Stakes.least).length} had two of the four, and ${
      put.filter(f => !f.spent).length} ended with nothing spent; ${passed} of ${met} bands met were passed some other way`;
  }
  static async main(args: string[]): Promise<number> {
    const only = args.includes('--village') ? this.village : args.includes('--walks') ? this.walks : undefined;
    const walks: FoesMet[] = [];
    for (const w of only ?? [...this.walks, ...this.village]) {
      const met = await this.met(w), { fought } = met;
      walks.push(met);
      for (const f of fought) {
        console.log([f.walk, f.turn, f.command, f.foes.join('+'), `rounds ${f.rounds}`, `lost ${f.lost}`,
          f.hit ? 'hit' : 'unhit', `leader ${f.leader ?? '-'} ${f.leaderLived ? 'lived' : 'dead in round 1'}`, f.ended,
          `said ${f.said}`, `has ${f.has.join('+') || 'none'}`, f.put ? 'put' : 'in a line',
          f.spent ? 'spent' : 'nothing spent'].join(' | '));
      }
      console.log(`${w.name}: ${this.counted([met])}`);
    }
    console.log(`all: ${this.counted(walks)}`);
    if (only) { return 0; }
    const begun = (await PlayTool.start(PlayTool.parse(['--earned', '--world', 'iscoed', '--as', 'human/warrior/Wenna']))).journey;
    for (const b of FirstHourBands.bands(begun.session.campaign, 10)) {
      console.log([b.name, b.where, `${b.minutes} min`, `${b.members} foes`, `said ${b.said}`, `won ${b.won}/${b.trials}`,
        `fell ${b.fell}`, `rounds ${FirstHourBands.median(b.rounds)}`, `lost ${FirstHourBands.median(b.lost)}`,
        `hit ${b.hit}/${b.trials}`, `leader past round 1 ${b.leaderLived}/${b.trials}`].join(' | '));
    }
    return 0;
  }
}
if (import.meta.main) { process.exit(await FirstHourFights.main(process.argv.slice(2))); }
