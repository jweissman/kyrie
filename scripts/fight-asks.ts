import '../src/boot/preload';
import type { Battle } from '../src/battle';
import type { Campaign } from '../src/campaign/campaign';
import type { Creature } from '../src/creature';
import type { Command, Fighter } from '../src/model';
import { PlayTool } from '../src/cli/play-tool';
import { Environment } from '../src/campaign/environment';
import { Content } from '../src/content';
import { Expressions } from '../src/rules/expressions';
import { Summoning } from '../src/summoning';
import { Tactics } from '../src/tactics';
import { CombatChoices } from '../src/ui/combat-choices';
import { FightStudy } from './fight-study';
import { FirstHourBands } from './first-hour-bands';
import { NoviceFights, type Setup } from './novice-fights';
import { NoviceMeeting } from './novice-meeting';

// Whether each turn of a fight asks something (OR-10938). A fight is played as the study plays it (FightStudy); at each
// turn the player is asked about, each act the hand offers is tried from that same moment, and the fight played on by
// the game's tactics over the same dice, a few dice to an act. The plain blow is the one struck without a thought, at
// the foe nearest falling; the same blow at another is an act of its own, so that whom to strike is read as a question
// too. A turn is:
// - alive, where some act ends the fight otherwise than the plain blow does (won or not, or a fifth of the company's
//   strength apart) on more than half the dice;
// - asking, where some act is better than the plain blow by a tenth: a tenth of the fights won, or a fifth of the
//   company's strength kept. The better act is found on half the dice and read on the other half, so that luck is not
//   counted as a choice;
// - a blow's, where the plain blow is so much better than any other act;
// - and idle otherwise: whatever is pressed, it comes out the same.
// Of a company of several one act weighs little, and a choice worth less than a tenth is not seen a turn at a time; so
// whole fights are read too (--whole): each band fought by the plain blow alone and by the game's tactics. What the
// difference comes to (fights won, and strength lost) is what choosing well is worth. Of the fights played well, how
// many turns the company had is said too, and on what share of them what a foe had declared (whom it means to strike,
// a blow or a call it gathers, whom it stands in front of) changed what there was to do: the act the tactics choose is
// not the one they would, had nothing been declared (DR-401: what a fight asks).
//   bun scripts/fight-asks.ts [--seed s0] [--trials 2] [--dice 8] [--callings warrior,mage] [--four] [--whole]
//     [--at region__s1_ud] [--bands captain,chief] [--json]
// turns: the company's; changed: those on which what a foe had declared changed what there was to do.
interface End { won: boolean; lost: number; turns: number; changed: number }
export interface Turn {
  who: string; band: string; said: string; round: number; gathered: string; acts: number;
  alive: boolean; better?: string; blow: boolean;
}
interface Table { setup: Setup; seed: string; dice: number }
interface Act { command: Command; said: string }
interface How { trials: number; dice: number; four: boolean; at: string; bands: string[] }
interface Whole { who: string; band: string; said: string; plain: End[]; tactics: End[] }
export class FightAsks {
  static readonly most = 5;
  static readonly worth = 0.1;
  private static readonly never: ReadonlySet<string> = new Set(['flee', 'demand', 'wait']);
  static async company(seed: string, calling: string): Promise<{ campaign: Campaign; company: Creature[] }> {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', seed, '--as', FightStudy.callings[calling]!,
      '--opening', 'none', '--origin', 'wanderer']));
    const campaign = journey.session.campaign, { creatures, partyIds } = campaign.readout;
    return { campaign, company: partyIds.flatMap(id => creatures.filter(c => c.id === id))
      .map(c => FightAsks.named(FirstHourBands.whole(c), calling)) };
  }
  // One of a company made of several lives' firsts: they and their things each by a name of their own.
  private static named(c: Creature, calling: string): Creature {
    return { ...c, id: `${c.id}_${calling}`, state: { ...c.state,
      inventory: (c.state.inventory ?? []).map(i => ({ ...i, id: `${i.id}_${calling}` })) } };
  }
  static async read(seed: string, callings: string[], how: How): Promise<Turn[]> {
    return (await this.tables(seed, callings, how)).flatMap(({ who, band, said, setup }) =>
      Array.from({ length: how.trials }, (_, t) => this.fight({ setup, seed: `${setup.seed}:${t}`, dice: how.dice })
        .map(turn => ({ ...turn, who, band, said }))).flat());
  }
  static async whole(seed: string, callings: string[], how: How): Promise<Whole[]> {
    return (await this.tables(seed, callings, how)).map(({ who, band, said, setup }) => {
      const [plain, tactics] = [true, false].map(careless => Array.from({ length: how.trials }, (_, t) =>
        this.end(NoviceFights.battle(setup, `${setup.seed}:whole:${t}`), setup, careless, !careless)));
      return { who, band, said, plain: plain!, tactics: tactics! };
    });
  }
  // The bands and who meets them: the callings together or each alone, and of the bands those whose names have one of
  // the words asked for in them (all, where none is).
  private static async tables(seed: string, callings: string[], how: How):
    Promise<{ who: string; band: string; said: string; setup: Setup }[]> {
    const each = await Promise.all(callings.map(c => this.company(seed, c)));
    const companies = how.four ? [{ who: 'four', company: each.flatMap(e => e.company) }]
      : each.map((e, i) => ({ who: callings[i]!, company: e.company }));
    const campaign = each[0]!.campaign;
    const bands = FightStudy.bands(campaign, how.at)
      .filter(b => !how.bands.length || how.bands.some(word => b.name.includes(word)));
    return companies.flatMap(({ who, company }) => bands.flatMap(band => {
      const foes = band.members.flatMap(id => campaign.readout.creatures.filter(c => c.id === id));
      const reading = NoviceMeeting.read(campaign, band, company);
      if (reading.tolerated || !foes.length) { return []; }
      const setup: Setup = { seed: `asks:${band.id}`, catalog: campaign.catalog, company, foes, lead: company[0]!.id,
        prisoners: false, place: Environment.encounter(campaign.world, campaign.world.one('at', 'party')!,
          company.map(c => c.id), band.id), ...reading.moment ? { moment: reading.moment } : {} };
      return [{ who, band: band.name, said: NoviceFights.said(setup), setup }];
    }));
  }
  // One fight played by the tactics, each turn of the company's tried as it is asked.
  static fight(table: Table): Omit<Turn, 'who' | 'band' | 'said'>[] {
    const battle = NoviceFights.battle(table.setup, table.seed), line: Command[] = [], out = [];
    while (!battle.state.outcome) {
      if (battle.playerControls(battle.view.actor)) { out.push(this.turn(battle, table, line)); }
      const command = battle.chosen();
      line.push(command); battle.step(command);
    }
    return out;
  }
  private static turn(battle: Battle, table: Table, line: Command[]): Omit<Turn, 'who' | 'band' | 'said'> {
    const acts = this.offered(battle), at = { round: battle.events.filter(e => e.type === 'initiative').length,
      acts: acts.length, gathered: this.gathered(battle) };
    if (acts[0]?.said !== 'blow' || acts.length < 2) { return { ...at, alive: false, blow: false }; }
    const [blow, ...others] = acts.map(act => ({ said: act.said,
      ends: Array.from({ length: table.dice }, (_, d) => this.on(table, line, act.command, d)) }));
    const best = others.reduce((a, b) => this.mean(b.ends, 0) > this.mean(a.ends, 0) ? b : a);
    const [first, gain] = [0, 1].map(half => this.mean(best.ends, half) - this.mean(blow!.ends, half)) as
      [number, number];
    return { ...at, blow: gain <= -this.worth && first <= -this.worth,
      alive: others.some(o => o.ends.filter((e, d) => this.apart(e, blow!.ends[d]!)).length * 2 > table.dice),
      ...gain >= this.worth && first >= this.worth ? { better: best.said } : {} };
  }
  // What a foe has gathered as the turn is asked: a blow, a call, either behind another of its band; or nothing.
  private static gathered(battle: Battle): string {
    const foe = battle.view.combatants.find(f => f.windup && f.hp > 0 && f.team !== 'fighters');
    const ability = foe && Content.ability(foe.windup!.ability);
    return !ability ? 'nothing' : `a ${Summoning.calls(ability) ? 'call' : 'blow'}`
      + (foe.statuses.some(s => s.id === 'guarded') ? ', guarded' : '');
  }
  // The acts the hand offers: the plain blow first; the same blow at each other foe that is not just like it; then a
  // guard, and the rest each at whom the tactics would aim it, the likeliest first. Running and words never (they end a
  // fight of themselves).
  static offered(battle: Battle): Act[] {
    const state = battle.state, legal = battle.legalCommands().filter(c => !this.never.has(c.ability));
    const each = CombatChoices.actions(legal, battle.repertoire).map(({ commands }) => ({ commands,
      best: commands.map(command => ({ command, score: Tactics.score(state, command) }))
        .reduce((a, b) => b.score > a.score ? b : a) }))
      .sort((a, b) => b.best.score - a.best.score);
    const blows = each.find(e => ['melee', 'ranged'].includes(e.best.command.ability))?.commands ?? [];
    const acts = each.map(e => e.best.command).filter(c => !blows.includes(c));
    const guard = acts.filter(c => c.ability === 'defend');
    return [...this.struck(battle, blows), ...[...new Set([...guard, ...acts])].slice(0, this.most - 1)
      .map(command => ({ command, said: command.ability }))];
  }
  private static struck(battle: Battle, blows: Command[]): Act[] {
    const at = blows.map(command => ({ command, foe: battle.view.combatants.find(f => f.id === command.target)! }))
      .toSorted((a, b) => a.foe.hp - b.foe.hp);
    const alike = Map.groupBy(at, ({ foe }) => this.kind(foe));
    return [...alike.values()].slice(0, this.most).map(([one], i) => ({ command: one!.command,
      said: i ? `blow at ${one!.foe.windup ? 'the one gathering' : 'another'}` : 'blow' }));
  }
  private static kind(foe: Pick<Fighter, 'name' | 'hp' | 'windup' | 'statuses'>): string {
    return `${foe.name}:${foe.hp}:${!!foe.windup}:${foe.statuses.map(s => s.id).join()}`;
  }
  // Whether what the foes have declared changes what the tactics would do.
  private static changed(battle: Battle): boolean {
    const legal = battle.plain(battle.legalCommands()), { view } = battle, unsaid = { ...view, intents: {},
      combatants: view.combatants.map(f => f.team === 'fighters' ? f
        : { ...f, windup: undefined, statuses: f.statuses.filter(s => s.id !== 'guarded') }) };
    return !this.alike(battle, Tactics.choose(view, legal), Tactics.choose(unsaid, legal));
  }
  // Whether two acts are the same one, at the same foe or one just like it.
  private static alike(battle: Battle, a: Command, b: Command): boolean {
    const [at, on] = [a, b].map(c => battle.view.combatants.find(f => f.id === c.target));
    return a.ability === b.ability && (a.target === b.target || (!!at && !!on && this.kind(at) === this.kind(on)));
  }
  // The fight from the same moment, on other dice from there, the act done and the rest left to the tactics.
  private static on(table: Table, line: Command[], act: Command, dice: number): End {
    const battle = NoviceFights.battle(table.setup, table.seed);
    for (const c of line) { battle.step(c); }
    Reflect.set(battle, 'expressions', new Expressions(`${table.seed}:${line.length}:${dice}`));
    battle.step(act);
    return this.end(battle, table.setup);
  }
  // The rest of a fight, the company's turns by the tactics or, careless, by the plain blow at whoever is nearest
  // falling.
  private static end(battle: Battle, setup: Setup, careless = false, counted = false): End {
    let turns = 0, changed = 0;
    while (!battle.state.outcome) {
      const ours = battle.playerControls(battle.view.actor);
      const plain = careless && ours ? this.offered(battle)[0] : undefined;
      if (counted && ours) { turns++; changed += Number(this.changed(battle)); }
      battle.step(plain?.said === 'blow' ? plain.command : battle.chosen());
    }
    const end = battle.events.findLast(e => e.type === 'end'), outcome = battle.state.outcome;
    const whole = setup.company.reduce((n, c) => n + c.state.hp, 0), ours = new Set(setup.company.map(c => c.id));
    const left = battle.view.combatants.reduce((n, f) => n + (ours.has(f.id) ? f.hp : 0), 0);
    return { turns, changed, lost: 1 - left / whole, won: outcome === 'fighters'
      || (outcome === 'escaped' && end?.type === 'end' && end.fled?.team !== 'fighters') };
  }
  private static apart(a: End, b: End): boolean { return a.won !== b.won || Math.abs(a.lost - b.lost) >= 0.2; }
  // How well an act comes out on one half of the dice, the even or the odd.
  private static mean(all: End[], half: number): number {
    const ends = all.filter((_, d) => d % 2 === half);
    return ends.reduce((n, e) => n + Number(e.won) - e.lost / 2, 0) / (ends.length || 1);
  }
  private static share(some: Turn[], all: Turn[]): string {
    return `${some.length} (${Math.round(100 * some.length / (all.length || 1))}%)`;
  }
  static summary(turns: Turn[]): Record<string, string | number> {
    const better = new Map<string, number>();
    for (const { better: b } of turns) { if (b) { better.set(b, (better.get(b) ?? 0) + 1); } }
    return { turns: turns.length, alive: this.share(turns.filter(t => t.alive), turns),
      asking: this.share(turns.filter(t => t.better), turns), blow: this.share(turns.filter(t => t.blow), turns),
      idle: this.share(turns.filter(t => !t.alive && !t.better && !t.blow), turns),
      better: [...better].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, n]) => `${k} ${n}`).join(', ') };
  }
  private static worked({ who, band, said, plain, tactics }: Whole): string {
    const [turns, changed] = (['turns', 'changed'] as const).map(k => tactics.reduce((n, e) => n + e[k], 0)) as
      [number, number];
    return `${who} ${said} ${band.split(',')[0]!}: plain ${this.came(plain)}; tactics ${this.came(tactics)}; `
      + `turns ${(turns / tactics.length).toFixed(1)}, changed by what is declared `
      + `${Math.round(100 * changed / (turns || 1))}%`;
  }
  private static came(all: End[]): string {
    const won = all.filter(e => e.won).length, lost = all.reduce((n, e) => n + e.lost, 0);
    return `won ${Math.round(100 * won / all.length)}% lost ${Math.round(100 * lost / all.length)}%`;
  }
  static async main(args: string[]): Promise<void> {
    const option = FightStudy.option.bind(FightStudy, args), four = args.includes('--four');
    const callings = option('callings', Object.keys(FightStudy.callings).join(',')).split(',');
    const how: How = { trials: Number(option('trials', '2')), dice: Number(option('dice', '8')), four,
      at: option('at', 'region__s1_ud'), bands: option('bands', '').split(',').filter(Boolean) };
    if (args.includes('--whole')) {
      for (const w of await this.whole(option('seed', 's0'), callings, how)) { console.log(this.worked(w)); }
      return;
    }
    const turns = await this.read(option('seed', 's0'), callings, how);
    if (args.includes('--json')) { console.log(JSON.stringify(turns)); return; }
    console.log('all', JSON.stringify(this.summary(turns)));
    for (const cut of ['who', 'said', 'gathered'] as const) {
      for (const [k, ts] of Map.groupBy(turns, t => t[cut])) { console.log(cut, k, JSON.stringify(this.summary(ts))); }
    }
  }
}

if (import.meta.main) { await FightAsks.main(process.argv.slice(2)); }
