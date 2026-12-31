import '../src/boot/preload';
import type { Campaign } from '../src/campaign/campaign';
import type { Creature } from '../src/creature';
import type { CombatEvent } from '../src/model';
import { PlayTool } from '../src/cli/play-tool';
import { Advancement } from '../src/rules/advancement';
import { ModuleWriter } from 'kyr-lang';
import { Beside } from '../src/campaign/beside';
import { DeepPurposes } from '../src/world/deep/deep-purposes';
import { StockOpenings } from '../src/world/stock-openings';
import { FirstHourBands } from './first-hour-bands';
import { NoviceFights, type Policy, type Setup } from './novice-fights';
import { NoviceMeeting } from './novice-meeting';
import type { Band } from './novice-country';

// What a fight of the reference game costs a company of the first to the third level (OR-8129: "Combat is quite
// trivial"), read against the DMG's budget: a fight at the company's level costs about a quarter of what it has for
// the day. The company is the one who plays and the companion waiting on the ledge above the barrow (Lambert, the
// first dungeon's hire), raised together to the level read, whole; each band is fought to its end by the game's own
// tactics (NoviceFights' stand), over seeded trials. Per band: the reckoning said before it (DangerSense), the median
// rounds, the median hits the company took, the median share of its hit points it cost (lost, and mended in the fight
// by what is had once until a rest), in how many trials anyone fell, and in how many it won; and the share lost by a
// company that only presses Attack (NoviceFights' plain), since the game's tactics turn every blow that is gathered,
// and a captain who fells whoever does not had read as costing nothing
// (OR-12301). The bands: the oubliette's race rats and Morrow (the opening's), the woods' wolves and boar,
// and the barrow's first two levels (the passage-grave, the halls).
// The country is s0's, whose first dungeon is a barrow, unless others are asked for: theirs may be the old workings,
// the singing hill or the waterworks, whose levels are read the same way.
//   bun scripts/fight-budget.ts [--worlds s0,s4] [--callings warrior,thief,mage] [--levels 1,2,3] [--trials 12]
//   [--json]
export interface Cost {
  world: string; calling: string; level: number; band: string; name: string; depth: string; members: number;
  said: string; rounds: number; hits: number; share: number; fell: number; won: number; trials: number;
  plain: number; plainFell: number;
}
export class FightBudget {
  static readonly callings: Record<string, string> = { warrior: 'human/warrior/Wenna', thief: 'human/thief/Haze',
    mage: 'elf/mage/Ilse/scholar', cleric: 'human/cleric/Aude', monk: 'human/monk/Osk' };
  static readonly hire = 'region__s1_ud_waiting';
  // The Company's own two who stand in the deep to be taken on, and are no band of its dwellers (OR-13662).
  static readonly hands: ReadonlySet<string> = new Set([this.hire, 'region__s1_cohand', 'region__s1_veteran']);
  // The bands read outside the barrow, by id, with the depth said of them.
  static readonly outside: readonly (readonly [string, string])[] = [['oubliette__rats', 'oubliette'],
    ['oubliette__captain', 'oubliette'], ['region__s3_th_wolves', 'woods'], ['region__s1_wood_boar', 'woods']];
  // Where the first dungeon's places begin, and its first three levels by the depth said of them: the makers' level
  // ids as written, whichever of the deeps lies there ("barrow 1", "mine 2").
  static readonly under = 'region__s1_ud_';
  static levels(places: readonly string[]): (readonly [string, string])[] {
    const purpose = Object.values(DeepPurposes.all)
      .find(p => places.some(at => at.startsWith(this.under + p.levels[0]!.id)));
    return (purpose?.levels ?? []).slice(0, 3)
      .map((l, i) => [this.under + l.id, `${purpose!.plan.id.replace('deep_', '')} ${i + 1}`] as const);
  }
  static median(xs: number[]): number { return FirstHourBands.median(xs); }
  static option(args: string[], name: string, fallback: string): string {
    const at = args.indexOf(`--${name}`);
    return at >= 0 && args[at + 1] ? args[at + 1]! : fallback;
  }
  // A member raised to a level as a life that has earned it is (Advancement.train), whole.
  static raised(c: Creature, level: number): Creature {
    const made = FirstHourBands.whole(c);
    made.state.experience = Math.max(made.state.experience, Advancement.threshold(level));
    Advancement.train(made, `budget:${level}`);
    made.state.hp = made.base.maxHp;
    return made;
  }
  // Every band standing where it is read, members by their creatures.
  static bands(begun: Campaign): (Band & { depth: string })[] {
    const world = begun.world, members = new Map<string, string[]>();
    for (const r of world.related('memberOf')) { members.set(r.args[1]!, [...members.get(r.args[1]!) ?? [], r.args[0]!]); }
    const out = this.outside.filter(([id]) => members.has(id))
      .map(([id, depth]) => this.band(begun, members, { id, where: world.one('at', id) ?? 'nowhere', depth }));
    const levels = this.levels(world.related('at').map(r => r.args[1]!));
    // One that stands beside another is of the other's band, and is fought in it.
    const second = new Set(world.relates('beside') ? world.related('beside').map(r => r.args[0]!) : []);
    for (const r of world.related('at')) {
      const level = levels.find(([p]) => r.args[1]!.startsWith(p)), id = r.args[0]!;
      if (!level || !members.has(id) || second.has(id) || id === begun.playerActor || this.hands.has(id)) { continue; }
      out.push(this.band(begun, members, { id: r.args[0]!, where: r.args[1]!, depth: level[1] }));
    }
    return out;
  }
  private static band(begun: Campaign, members: Map<string, string[]>,
    at: { id: string; where: string; depth: string }): Band & { depth: string } {
    const entities = begun.world.module.entities, { id, where, depth } = at;
    return { id, where, place: where, depth, installation: '', trouble: '', minutes: 0,
      name: entities.find(e => e.id === id)?.name ?? id,
      members: Beside.groups(begun.world, id).flatMap(g => members.get(g) ?? [])
        .map(m => entities.find(e => e.id === m)?.creatureId ?? m) };
  }
  static company(begun: Campaign, level: number): Creature[] {
    const creatures = begun.readout.creatures, world = begun.world;
    const hire = world.related('memberOf').filter(r => r.args[1] === this.hire)
      .map(r => world.module.entities.find(e => e.id === r.args[0])?.creatureId ?? r.args[0]!);
    return [...begun.readout.partyIds, ...hire].map(id => creatures.find(c => c.id === id))
      .filter((c): c is Creature => !!c).map(c => this.raised(c, level));
  }
  static read(begun: Campaign, band: Band & { depth: string }, company: Creature[], trials: number):
    Omit<Cost, 'world' | 'calling' | 'level'> | undefined {
    const creatures = begun.readout.creatures, world = begun.world, party = begun.playerActor!;
    const foes = band.members.map(id => creatures.find(c => c.id === id)).filter((c): c is Creature => !!c)
      .map(c => FirstHourBands.whole(c));
    const reading = NoviceMeeting.read(begun, band, company);
    if (!foes.length) { return undefined; }
    const setup: Setup = { seed: `budget:${band.id}`, catalog: begun.catalog, company, foes, lead: company[0]!.id,
      prisoners: world.relates('takesPrisoners') && world.test(ModuleWriter.call('takesPrisoners', band.id)),
      place: NoviceFights.placed(world, party, company.map(c => c.id), band.id),
      ...reading.moment ? { moment: reading.moment } : {} };
    const { rounds, hits, shares, fell, won } = this.fought(setup, 'stand', trials);
    const plain = this.fought(setup, 'plain', trials);
    return { band: band.id, name: band.name, depth: band.depth, members: foes.length,
      said: NoviceFights.said(setup), rounds: this.median(rounds), hits: this.median(hits), share: this.lost(shares),
      fell, won, trials, plain: this.lost(plain.shares), plainFell: plain.fell };
  }
  private static lost(shares: number[]): number { return Math.round(this.median(shares) * 100) / 100; }
  // One band's trials by one way of playing them.
  private static fought(setup: Setup, policy: Policy, trials: number) {
    const ours = new Set(setup.company.map(c => c.id)), whole = setup.company.reduce((n, c) => n + c.base.maxHp, 0);
    const rounds: number[] = [], hits: number[] = [], shares: number[] = [];
    let fell = 0, won = 0;
    for (let t = 0; t < trials; t++) {
      const battle = NoviceFights.battle(setup, `${setup.seed}:${t}`), told: CombatEvent[] = [];
      while (!battle.state.outcome) { told.push(...battle.step(NoviceFights.next(battle, setup, policy))); }
      rounds.push(told.filter(x => x.type === 'initiative').length);
      hits.push(told.filter(x => x.type === 'damage' && ours.has(x.target) && x.amount > 0).length);
      const left = battle.state.combatants.filter(f => ours.has(f.id)).reduce((n, f) => n + Math.max(0, f.hp), 0);
      shares.push(1 - (left - this.mended(told, ours)) / whole);
      if (battle.state.combatants.some(f => ours.has(f.id) && f.hp <= 0)) { fell++; }
      const end = told.find(x => x.type === 'end');
      if (battle.state.outcome === 'fighters' || (battle.state.outcome === 'escaped' && end?.type === 'end'
        && end.fled?.team === 'goblins')) { won++; }
    }
    return { rounds, hits, shares, fell, won };
  }
  // The hit points the company was given back in a fight, by what is had once until a rest (a second wind, a prayer, a
  // draught): the day is that much the poorer, whatever it stands at when the fight is done. The robbers' captain of
  // s0 had read as costing nothing, 27 dealt and 14 of them mended by two second winds spent (OR-13662).
  static mended(told: readonly CombatEvent[], ours: ReadonlySet<string>): number {
    return told.reduce((n, x) => n + (x.type === 'heal' && ours.has(x.target) ? x.amount : 0), 0);
  }
  // The countries with no origins to begin by, and no oubliette: a life there begins on the first town's green.
  static readonly plain = new Set(['iscoed']);
  // The company read: as begun in the oubliette for its own bands; for the woods' and the barrow's, as begun in the
  // first town, armed and clad. Begun in the oubliette, whose warden keeps what the prisoner carried, the one who plays
  // had met every wolf and grave-robber with bare hands (OR-12230).
  static async begun(calling: string, opening: string, world = 's0'): Promise<Campaign> {
    const origins = this.plain.has(world) ? [] : ['--opening', opening, '--origin', 'wanderer'];
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', world, '--as', this.callings[calling]!,
      ...origins]));
    return journey.session.campaign;
  }
  static async study(callings: string[], levels: number[], trials: number, world = 's0'): Promise<Cost[]> {
    const out: Cost[] = [];
    for (const calling of callings) {
      for (const opening of this.plain.has(world) ? [StockOpenings.none] : ['oubliette', StockOpenings.none]) {
        const begun = await this.begun(calling, opening, world);
        const bands = this.bands(begun).filter(b => (b.depth === 'oubliette') === (opening === 'oubliette'));
        for (const level of levels) {
          const company = this.company(begun, level);
          for (const band of bands) {
            const cost = this.read(begun, band, company, trials);
            if (cost) { out.push({ world, calling, level, ...cost }); }
          }
        }
      }
    }
    return out;
  }
  static row(c: Cost): string {
    return [c.world.padEnd(6), c.calling.padEnd(7), `L${c.level}`, c.depth.padEnd(12), c.name.slice(0, 30).padEnd(30), String(c.members),
      c.said.padEnd(6), `r${c.rounds}`, `hits ${c.hits}`, `lost ${Math.round(c.share * 100)}%`.padEnd(9),
      `fell ${c.fell}/${c.trials}`, `won ${c.won}/${c.trials}`,
      `attack alone: lost ${Math.round(c.plain * 100)}%, fell ${c.plainFell}/${c.trials}`].join('  ');
  }
  // Per depth and level: the median share lost over its bands, and how many of them cost under a tenth
  // however they are fought.
  static summary(all: Cost[]): string[] {
    const keys = [...new Set(all.map(c => `${c.world}|${c.depth}|${c.level}`))];
    return keys.map(k => {
      const [world, depth, level] = k.split('|');
      const xs = all.filter(c => c.world === world && c.depth === depth && String(c.level) === level);
      const trivial = xs.filter(c => c.share < 0.1 && c.plain < 0.1).length, fell = xs.reduce((n, c) => n + c.fell, 0);
      return `${world!.padEnd(6)}  ${depth!.padEnd(12)} L${level}  bands ${xs.length}  median lost ${Math.round(this.median(xs.map(c => c.share)) * 100)}%`
        + `  trivial ${trivial}  fell ${fell}/${xs.reduce((n, c) => n + c.trials, 0)}`;
    });
  }
  static async main(args: string[]): Promise<void> {
    const callings = this.option(args, 'callings', 'warrior,thief,mage').split(',');
    const levels = this.option(args, 'levels', '1,2,3').split(',').map(Number);
    const worlds = this.option(args, 'worlds', 's0').split(','), trials = Number(this.option(args, 'trials', '12'));
    const all: Cost[] = [];
    for (const world of worlds) { all.push(...await this.study(callings, levels, trials, world)); }
    if (args.includes('--json')) { console.log(JSON.stringify(all)); return; }
    for (const c of all) { console.log(this.row(c)); }
    for (const line of this.summary(all)) { console.log(line); }
  }
}

if (import.meta.main) { await FightBudget.main(process.argv.slice(2)); }
