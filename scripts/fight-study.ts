import type { Campaign } from '../src/campaign/campaign';
import type { Creature } from '../src/creature';
import type { Battle } from '../src/battle';
import type { Command } from '../src/model';
import { PlayTool } from '../src/cli/play-tool';
import { Environment } from '../src/campaign/environment';
import { CombatChoices } from '../src/ui/combat-choices';
import { CombatTelling } from '../src/ui/combat-telling';
import { FoeIntents } from '../src/foe-intents';
import { ModuleWriter } from 'kyr-lang';
import type { Band } from './novice-country';
import { NoviceFights, type Setup } from './novice-fights';
import { NoviceMeeting } from './novice-meeting';
import { FirstHourBands } from './first-hour-bands';

// The fights of the reference game's dungeon (s0's dead place under the old woods, region__s1_ud), as the combat
// study reads them (doc/design/direction-2026-11-29-combat.md (archived: docs-prune-2026-12-28)): each band fought by
// each of the core callings alone,
// over seeded trials, by three ways of fighting: the game's own tactics (the hand's best), the plain blow (the
// weapon's at the first foe, every turn) and a careful novice's (NoviceFights' careful: runs when hurt or warned).
// Per fight: rounds, the company's turns (asks), the acts the hand offered at each and how many kinds it took, the
// hit points lost as a share of what it came in with, how it ended; per ask, how much was told since the last (the
// exchanges and their words) and whether what came was said before it came (the foes' declared intents against
// what each did). Per band, whether the way of fighting changed the outcome beyond the dice's own spread.
//   bun scripts/fight-study.ts [--seed s0] [--trials 8] [--callings warrior,thief,mage,monk] [--json]
type Way = 'tactics' | 'plain' | 'careful';
type End = 'won' | 'fled' | 'lost' | 'undecided';
export interface Bout {
  end: End; rounds: number; asks: number; offered: number[]; kinds: number; lost: number; fell: boolean;
  told: { exchanges: number; words: number }[]; twice: number; meant: number; kept: number; foeActs: number;
  said: number;
}
export interface Studied {
  calling: string; band: string; name: string; where: string; members: number; said: string;
  ways: Record<Way, Bout[]>;
}
export class FightStudy {
  static readonly callings: Record<string, string> = { warrior: 'human/warrior/Wenna', thief: 'human/thief/Haze',
    mage: 'human/mage/Ilse', monk: 'human/monk/Oda' };
  static readonly ways: readonly Way[] = ['tactics', 'plain', 'careful'];
  static option(args: string[], name: string, fallback: string): string {
    const at = args.indexOf(`--${name}`);
    return at >= 0 && args[at + 1] ? args[at + 1]! : fallback;
  }
  static async study(seed: string, callings: string[], trials: number): Promise<Studied[]> {
    const out: Studied[] = [];
    for (const calling of callings) {
      const { journey } = await PlayTool.start(PlayTool.parse(['--world', seed, '--as', this.callings[calling]!,
        '--opening', 'none', '--origin', 'wanderer']));
      const begun = journey.session.campaign;
      for (const band of this.bands(begun, 'region__s1_ud')) {
        const studied = this.band(begun, band, trials);
        if (studied) { out.push({ calling, ...studied }); }
      }
    }
    return out;
  }
  // The bands standing in the dungeon (as FirstHourBands.within finds them), each where it stands.
  static bands(begun: Campaign, prefix: string): Band[] {
    const world = begun.world, members = new Map<string, string[]>();
    for (const r of world.related('memberOf')) { members.set(r.args[1]!, [...members.get(r.args[1]!) ?? [], r.args[0]!]); }
    return world.related('at').filter(r => r.args[1]!.startsWith(prefix) && members.has(r.args[0]!)
      && r.args[0] !== begun.playerActor).map(r => ({ id: r.args[0]!, where: r.args[1]!, place: r.args[1]!,
      name: world.module.entities.find(e => e.id === r.args[0])?.name ?? r.args[0]!, installation: '', trouble: '',
      minutes: 0, members: (members.get(r.args[0]!) ?? [])
        .map(m => world.module.entities.find(e => e.id === m)?.creatureId ?? m) }));
  }
  private static band(campaign: Campaign, band: Band, trials: number): Omit<Studied, 'calling'> | undefined {
    const creatures = campaign.readout.creatures, world = campaign.world, party = campaign.playerActor!;
    const company = campaign.readout.partyIds.map(id => creatures.find(c => c.id === id))
      .filter((c): c is Creature => !!c).map(c => FirstHourBands.whole(c));
    const foes = band.members.map(id => creatures.find(c => c.id === id)).filter((c): c is Creature => !!c);
    const reading = NoviceMeeting.read(campaign, band, company);
    if (reading.tolerated || !foes.length || !company.length) { return undefined; }
    const setup: Setup = { seed: `study:${band.id}`, catalog: campaign.catalog, company, foes, lead: company[0]!.id,
      prisoners: world.relates('takesPrisoners') && world.test(ModuleWriter.call('takesPrisoners', band.id)),
      place: Environment.encounter(world, party, company.map(c => c.id), band.id),
      ...reading.moment ? { moment: reading.moment } : {} };
    const ways = Object.fromEntries(this.ways.map(w => [w, [] as Bout[]])) as Record<Way, Bout[]>;
    for (let t = 0; t < trials; t++) {
      for (const way of this.ways) { ways[way].push(this.fight(setup, way, `${setup.seed}:${t}`)); }
    }
    return { band: band.id, name: band.name, where: band.where, members: foes.length,
      said: NoviceFights.said(setup), ways };
  }
  // One fight to its end by one way of fighting, read as it goes.
  static fight(setup: Setup, way: Way, seed: string): Bout {
    const battle = NoviceFights.battle(setup, seed), ours = new Set(setup.company.map(c => c.id));
    const began = setup.company.reduce((n, c) => n + c.state.hp, 0);
    const bout: Bout = { end: 'undecided', rounds: 0, asks: 0, offered: [], kinds: 0, lost: 0, fell: false, told: [],
      twice: 0, meant: 0, kept: 0, foeActs: 0, said: 0 };
    const taken = new Set<string>();
    let acted = new Set<string>(), actedCount = 0, from = 0, low = began;
    let meant: Record<string, { ability: string; target?: string }> = {};
    for (let turn = 0; !battle.state.outcome && turn < NoviceFights.maxTurns; turn++) {
      const view = battle.view, actor = view.actor;
      if (battle.playerControls(actor)) {
        this.asked(battle, bout, from);
        if (acted.size < actedCount) { bout.twice++; }
        acted = new Set(); actedCount = 0;
        from = battle.events.length;
        meant = { ...view.intents ?? {} };
        for (const f of view.combatants) { if (f.windup) { meant[f.id] = f.windup; } }
        const command = this.choose(battle, setup, way, `${seed}:${turn}`);
        taken.add(command.ability);
        battle.step(command);
        low = Math.min(low, this.standing(battle, ours));
      } else {
        const command = battle.chosen(), was = meant[actor];
        bout.foeActs++; acted.add(actor); actedCount++;
        const same = !!was && was.ability === command.ability && was.target === command.target;
        bout.meant += Number(!!was); bout.kept += Number(same);
        battle.step(command);
        low = Math.min(low, this.standing(battle, ours));
      }
    }
    bout.lost = 1 - low / began;
    return this.ended(battle, bout, { ours, taken, lead: setup.lead });
  }
  // At the company's turn: what the hand offers, what was told since it was last asked, what is said to be coming.
  private static asked(battle: Battle, bout: Bout, from: number) {
    bout.asks++;
    bout.offered.push(CombatChoices.actions(battle.legalCommands(), battle.repertoire).length);
    const told = CombatTelling.since(battle.events, from, battle.state);
    bout.told.push({ exchanges: told.length, words: told.reduce((n, t) => n + t.text.split(/\s+/).length, 0) });
    if (FoeIntents.lines(battle).length) { bout.said++; }
  }
  // What the company has left between them.
  private static standing(battle: Battle, ours: Set<string>): number {
    return battle.view.combatants.reduce((n, f) => n + (ours.has(f.id) ? f.hp : 0), 0);
  }
  private static ended(battle: Battle, bout: Bout, at: { ours: Set<string>; taken: Set<string>; lead: string }): Bout {
    const events = battle.events, end = events.findLast(e => e.type === 'end'), outcome = battle.state.outcome;
    bout.rounds = events.filter(e => e.type === 'initiative').length;
    bout.kinds = at.taken.size;
    bout.fell = (battle.state.combatants.find(f => f.id === at.lead)?.hp ?? 0) === 0;
    const routed = outcome === 'escaped' && end?.type === 'end' && end.fled?.team !== 'fighters';
    bout.end = outcome === 'fighters' || routed ? 'won' : outcome === 'escaped' ? 'fled'
      : outcome === 'goblins' ? 'lost' : 'undecided';
    return bout;
  }
  private static choose(battle: Battle, setup: Setup, way: Way, key: string): Command {
    const legal = battle.legalCommands();
    if (way === 'careful') { return NoviceFights.next(battle, setup, 'careful'); }
    if (way === 'plain') {
      return legal.find(c => c.ability === 'melee') ?? legal.find(c => c.ability === 'ranged')
        ?? this.keyed(legal, key);
    }
    return battle.chosen();
  }
  private static keyed(legal: Command[], key: string): Command {
    let h = 0;
    for (const ch of key) { h = (h * 31 + ch.charCodeAt(0)) >>> 0; }
    return legal[h % legal.length]!;
  }
  static median(xs: number[]): number {
    const s = [...xs].sort((a, b) => a - b);
    return s.length ? s[Math.floor(s.length / 2)]! : 0;
  }
  // Whether the way of fighting moved a band's outcome beyond the dice's spread: the tactics' wins and hurt against
  // the plain blow's, set against the tactics' own two halves of trials (the spread the dice alone make).
  private static score(bs: Bout[]): number {
    return bs.reduce((n, b) => n + (b.end === 'won' ? 1 : 0) - b.lost / 2, 0) / (bs.length || 1);
  }
  private static apart(a: Bout, b: Bout): boolean {
    return (a.end === 'won') !== (b.end === 'won') || Math.abs(a.lost - b.lost) >= 0.2;
  }
  static mattered(s: Studied): { moved: boolean; luck: number; spread: number } {
    const score = this.score.bind(this), t = s.ways.tactics, half = Math.floor(t.length / 2);
    const luck = Math.abs(score(t.slice(0, half)) - score(t.slice(half)));
    const spread = Math.abs(score(t) - score(s.ways.plain));
    return { moved: spread >= Math.max(0.15, luck), luck, spread };
  }
  // Fight by fight, on the same seed: how often the plain blow's fight ended otherwise than the tactics' (won or not,
  // or a fifth of the company's strength apart), against how often the tactics' own fight on the next seed did (luck).
  static differed(all: Studied[]): { plain: number; careful: number; luck: number; n: number } {
    const apart = this.apart.bind(this);
    let plain = 0, careful = 0, luck = 0, n = 0;
    for (const s of all) {
      const t = s.ways.tactics;
      t.forEach((b, i) => {
        n++;
        if (apart(b, s.ways.plain[i]!)) { plain++; }
        if (apart(b, s.ways.careful[i]!)) { careful++; }
        if (apart(b, t[(i + 1) % t.length]!)) { luck++; }
      });
    }
    return { plain: plain / (n || 1), careful: careful / (n || 1), luck: luck / (n || 1), n };
  }
  static quantile(xs: number[], p: number): number {
    return [...xs].sort((a, b) => a - b)[Math.floor(xs.length * p)] ?? 0;
  }
  private static pct(x: number): string { return `${Math.round(x * 100)}%`; }
  private static wins(s: Studied, w: Way): string {
    return `${s.ways[w].filter(b => b.end === 'won').length}/${s.ways[w].length}`;
  }
  static summary(all: Studied[]): Record<string, number | string> {
    const bouts = all.flatMap(s => s.ways.tactics), asks = bouts.flatMap(b => b.told);
    const lost = bouts.filter(b => b.end !== 'undecided').map(b => b.lost);
    const q = this.quantile.bind(this, lost);
    const readable = asks.filter(a => a.exchanges <= 3 && a.words <= 50).length;
    const meant = bouts.reduce((n, b) => n + b.meant, 0), acts = bouts.reduce((n, b) => n + b.foeActs, 0);
    return { fights: bouts.length, bands: all.length,
      roundsMedian: this.median(bouts.map(b => b.rounds)), asksMedian: this.median(bouts.map(b => b.asks)),
      offeredMedian: this.median(bouts.flatMap(b => b.offered)), kindsMedian: this.median(bouts.map(b => b.kinds)),
      won: bouts.filter(b => b.end === 'won').length, lost: bouts.filter(b => b.end === 'lost').length,
      fled: bouts.filter(b => b.end === 'fled').length, fell: bouts.filter(b => b.fell).length,
      unhurt: bouts.filter(b => b.lost === 0).length, lostP25: q(0.25), lostMedian: q(0.5), lostP75: q(0.75),
      lostP90: q(0.9), mattered: all.filter(s => this.mattered(s).moved).length,
      differed: JSON.stringify(this.differed(all)),
      readableAsks: `${readable}/${asks.length}`, exchangesMedian: this.median(asks.map(a => a.exchanges)),
      wordsMedian: this.median(asks.map(a => a.words)), wordsP90: this.quantile(asks.map(a => a.words), 0.9),
      twice: `${bouts.reduce((n, b) => n + b.twice, 0)}/${asks.length}`, intentShown: acts ? Math.round((meant / acts) * 100) : 0,
      intentKept: meant ? Math.round((bouts.reduce((n, b) => n + b.kept, 0) / meant) * 100) : 0,
      comingSaid: `${bouts.reduce((n, b) => n + b.said, 0)}/${asks.length}` };
  }
  static row(s: Studied): string {
    const t = s.ways.tactics, m = this.mattered(s), pct = this.pct.bind(this), wins = this.wins.bind(this, s);
    return [s.calling, s.name.slice(0, 34).padEnd(34), s.where.replace(/^region__s1_ud_/, '').slice(0, 14).padEnd(14),
      s.said.padEnd(6), String(s.members), `r${this.median(t.map(b => b.rounds))}`,
      `won ${wins('tactics')} plain ${wins('plain')} careful ${wins('careful')}`,
      `lost ${pct(this.median(t.map(b => b.lost)))}`, `fell ${t.filter(b => b.fell).length}`,
      m.moved ? 'MATTERED' : 'same', `(${m.spread.toFixed(2)} vs luck ${m.luck.toFixed(2)})`].join('  ');
  }
  static async main(args: string[]): Promise<void> {
    const seed = this.option(args, 'seed', 's0'), trials = Number(this.option(args, 'trials', '8'));
    const callings = this.option(args, 'callings', Object.keys(this.callings).join(',')).split(',');
    const all = await this.study(seed, callings, trials);
    if (args.includes('--json')) { console.log(JSON.stringify(all)); return; }
    for (const s of all) { console.log(this.row(s)); }
    for (const calling of callings) {
      console.log(calling, JSON.stringify(this.summary(all.filter(s => s.calling === calling))));
    }
    for (const said of [...new Set(all.map(s => s.said))]) {
      console.log(`said ${said}`, JSON.stringify(this.summary(all.filter(s => s.said === said))));
    }
    console.log('all', JSON.stringify(this.summary(all)));
  }
}

if (import.meta.main) { await FightStudy.main(process.argv.slice(2)); }
