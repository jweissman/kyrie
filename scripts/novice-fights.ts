import type { ItemCatalog } from '../src/item-catalog';
import { Battle } from '../src/battle';
import { CreatureStore } from '../src/creature-store';
import type { Creature } from '../src/creature';
import type { CombatEvent, Command, Fighter, Moment } from '../src/model';
import type { World } from 'kyr-lang';
import { Environment } from '../src/campaign/environment';
import { Content } from '../src/content';
import { HarmAhead } from '../src/harm-ahead';
import { Reckoned } from '../src/reckoned';
import { DangerSense, type Danger, type Reckoning } from '../src/presentation/danger-sense';
import { PlainBlows } from '../src/presentation/plain-blows';

// One band against one company, set up as the game sets up the fight (Campaign.encounterBattle): the place's laws,
// weariness and readiness (Environment.encounter), and the moment a fight that came at the company gives it.
export interface Setup {
  seed: string; catalog: ItemCatalog; company: Creature[]; foes: Creature[]; lead: string; prisoners: boolean;
  moment?: Moment;
  place: { environment?: string; laws: string[]; weary?: string[]; ready?: string[] };
}
// What came of a band's trials: won (the band beaten or driven off), escaped (the company got away), died (beaten
// by those who kill), taken (beaten by those who take prisoners: Mercy), undecided (the turn limit), declined (a
// careful company that was given a turn and did not take on a fight it reckoned beyond it). fell: the one who plays
// down at the end; tried: fights in which the company tried to get away; attempts and away: its tries, and those
// that came off.
export interface Tally {
  trials: number; won: number; escaped: number; died: number; taken: number; undecided: number; declined: number;
  fell: number; tried: number; attempts: number; away: number;
}
export type Policy = 'stand' | 'careful' | 'plain';

// The fights, both sides by the game's own choice (Campaign.autofight: battle.chosen()), for three companies:
//   stand: fights every band to the end, as PT-11's investigation and the page's reckoning (DangerSense) did;
//   careful: a novice who does what the page tells it to stay alive. Given a turn (a warning, or a band that holds
//     off), it takes on no fight the page reckons grave or deadly. In a fight, it runs on its own turn in the moment
//     before one that came at it closes (sure, PT-10) if the page's word then is grave or deadly, whenever the one who
//     plays is at half their hit points or fewer, and whenever a blow is gathered against them that could put them
//     down, as its card says a turn ahead (OR-11142: a leap for 11 to 26 at a thief of seven, which had come at her
//     whole, so that the half was never reached). That last is the instrument learning to play, and no change to the
//     fights: since there have been blows a turn in the gathering, a novice who reads the page runs from one (the
//     lead's call, 25 December), and a reading of this company's before then is not to be set beside one after;
//   plain: to the end too, every turn the plain blow of a player who only presses Attack (PlainBlows).
export class NoviceFights {
  static readonly maxTurns = 150;
  static readonly beyond: ReadonlySet<Danger> = new Set<Danger>(['grave', 'deadly']);
  // Where a band is fought: where it stands, as the page's own forecast has it (DangerSense.setup), and by no light of
  // where the company stood when it was read. Every band had been fought where the read life begins: in the dark at the
  // foot of the oubliette's stair (OR-12230), on the road into the first town (OR-12168).
  static placed(world: World, party: string, company: string[], band: string):
    Omit<ReturnType<typeof Environment.encounter>, 'dark'> {
    const there = Environment.encounter(Environment.where(world, party, band), party, company, band);
    delete there.dark;
    return there;
  }
  static empty(): Tally {
    return { trials: 0, won: 0, escaped: 0, died: 0, taken: 0, undecided: 0, declined: 0, fell: 0, tried: 0,
      attempts: 0, away: 0 };
  }
  // The page's reckoning before a fight the company is given a turn to choose: DangerSense.reckon plays the fight
  // out from where everyone stands, both sides by the game's tactics, as the trials standing do, and reads the odds
  // first (more than the company can take under a quarter, could be lost under three in five); the rest of its
  // reading (hard, fair, slight) is by who falls and how hurt, and is not needed here.
  static odds(stand: Tally): Danger {
    const won = stand.won / (stand.trials || 1);
    return won < 0.25 ? 'deadly' : won < 0.6 ? 'grave' : won < 0.9 ? 'hard' : 'fair';
  }
  // What the page says in the moment before a fight that came at the company closes (DangerSense.of, shown with the
  // fight's opening by CombatModel), as it says it when the company acts first.
  static said(setup: Setup): Danger { return this.reckoned(setup).danger; }
  static reckoned(setup: Setup): Reckoning { return DangerSense.of(this.battle(setup, `${setup.seed}:said`)); }
  static trials(setup: Setup, policy: Policy, n: number): Tally {
    const tally = this.empty();
    for (let t = 0; t < n; t++) { this.fight(setup, policy, `${setup.seed}:${policy}:${t}`, tally); }
    return tally;
  }
  static declined(n: number): Tally { return { ...this.empty(), trials: n, declined: n }; }
  static battle(setup: Setup, seed: string): Battle {
    const store = new CreatureStore(setup.catalog, structuredClone([...setup.company, ...setup.foes]));
    return Battle.encounter(store, [...setup.company.map(c => ({ creatureId: c.id, team: 'fighters' as const })),
      ...setup.foes.map(c => ({ creatureId: c.id, team: 'goblins' as const }))],
    { seed, maxTurns: this.maxTurns, ...setup.place, ...setup.moment ? { moment: setup.moment } : {} });
  }
  private static fight(setup: Setup, policy: Policy, seed: string, tally: Tally) {
    const battle = this.battle(setup, seed), ours = new Set(setup.company.map(c => c.id));
    const told: CombatEvent[] = [];
    while (!battle.state.outcome) { told.push(...battle.step(this.next(battle, setup, policy))); }
    const flights = told.filter(e => e.type === 'flee' && ours.has(e.actor));
    tally.trials++;
    tally.attempts += flights.length;
    tally.away += flights.filter(e => e.type === 'flee' && e.success).length;
    if (flights.length) { tally.tried++; }
    const end = told.find(e => e.type === 'end'), outcome = battle.state.outcome;
    const routed = end?.type === 'end' && end.fled?.team === 'goblins';
    if (outcome === 'fighters' || (outcome === 'escaped' && routed)) { tally.won++; }
    else if (outcome === 'escaped') { tally.escaped++; }
    else if (outcome === 'goblins') { tally[setup.prisoners ? 'taken' : 'died']++; }
    else { tally.undecided++; }
    if ((battle.state.combatants.find(f => f.id === setup.lead)?.hp ?? 0) === 0) { tally.fell++; }
  }
  static next(battle: Battle, setup: Setup, policy: Policy): Command {
    const chosen = battle.chosen();
    if (policy === 'plain' && battle.playerControls(battle.state.actor)) {
      return PlainBlows.turn(battle, battle.legalCommands()) ?? chosen;
    }
    if (policy === 'stand' || !battle.playerControls(battle.state.actor) || !this.backs(battle, setup)) {
      return chosen;
    }
    return battle.legalCommands().find(c => c.ability === 'flee') ?? chosen;
  }
  private static backs(battle: Battle, setup: Setup): boolean {
    if (battle.opening && this.beyond.has(DangerSense.of(battle).danger)) { return true; }
    const { combatants } = battle.view, lead = combatants.find(f => f.id === setup.lead);
    return !!lead && (lead.hp * 2 <= lead.maxHp || combatants.some(f => this.fells(f, lead)));
  }
  // Whether a blow gathered could put them down: the most its card says it will cost them (HarmAhead).
  private static fells(f: Fighter, lead: Fighter): boolean {
    const blow = f.hp > 0 && f.windup?.target === lead.id
      && Content.abilities.find(a => a.id === f.windup?.ability);
    return !!blow && (HarmAhead.of(blow, new Reckoned(f), lead)?.[1] ?? 0) >= lead.hp;
  }
}
