import { Operators } from './operators';
import type { CampaignActor } from './definition';
import type { Module, Operator, World } from 'kyr-lang';
import { Crossing } from './crossing';
import { Membership } from './membership';
import type { Campaign } from './campaign';
import { type Bodies, SpellAnswers } from './spell-answers';
import { SpellActs } from '../record/spell-act';
import { Costs } from '../costs';

// A campaign's actions grounded on demand: its operators, made again only when its module, its actions, its entities
// or its controllers change; and the actions open to the player, worked out once for each world. A thing given the
// company (Give lantern to actor.; a potion made) is an entity new to the module, and had been in no action's domain:
// it could not be sold, set down or used.
export class CampaignGrounding {
  private grounded?: { module: Module; length: number; entities: number; actors: CampaignActor[] | undefined;
    operators: Operators };
  // bodies: the creatures and the actors as they stand (the campaign), which a spell cast for an act is tried on.
  constructor(private readonly bodies: Bodies) {}
  private applicable?: { world: World; player: CampaignActor | undefined; actions: Operator[] };
  operators(module: Module, actors: CampaignActor[] | undefined): Operators {
    const g = this.grounded;
    if (g?.module === module && g.length === module.actions.length && g.entities === module.entities.length
      && g.actors === actors) { return g.operators; }
    const operators = new Operators(module, actors, g?.operators);
    this.grounded = { module, length: module.actions.length, entities: module.entities.length, actors, operators };
    return operators;
  }
  // The player's: those it may take (all of them, or those its declaration names), less any act that is no way gone
  // by and would put the company in another hex, which is never offered (see Crossing.carried: TR-20).
  // The player's action of this id, as offered would find it among all of them, its schema alone grounded where the
  // world's actions are not worked out already. Under the oracle (checking), held to the whole list.
  one(world: World, player: CampaignActor | undefined, operators: Operators, id: string): Operator | undefined {
    const memo = this.applicable;
    if (memo?.world === world && memo.player === player && !CampaignGrounding.checking) {
      return memo.actions.find(a => a.id === id);
    }
    const at = { module: operators.module, world, ...player ? { playerActor: player.id } : {} };
    const action = SpellActs.read(id) ? this.answered(world, player, operators, new Set([operators.get(id)?.schema ?? '']))
      .find(a => a.id === id) : operators.one(world, id, player?.id);
    const found = action && (!player || player.allActions || player.actions.includes(action.schema ?? action.id))
      && !Crossing.carried(at, action) && !id.startsWith('prepare_spell(') && !id.startsWith('go(region__s1_shop') ? action : undefined;
    if (CampaignGrounding.checking) { CampaignGrounding.check(this.offered(world, player, operators), id, found); }
    return found;
  }
  // The oracle (test/census-walks): each action asked for is also found in the whole list, and any that is not, or that
  // the list has and one did not find, is kept here.
  static checking = false;
  static readonly checked = { asked: 0, differ: [] as string[] };
  private static check(all: readonly Operator[], id: string, found: Operator | undefined) {
    this.checked.asked++;
    const listed = all.find(a => a.id === id);
    if (listed?.id !== found?.id) { this.checked.differ.push(`${id}: listed ${!!listed}, found ${!!found}`); }
  }
  offered(world: World, player: CampaignActor | undefined, operators: Operators): Operator[] {
    const memo = this.applicable;
    if (memo?.world === world && memo.player === player) { return memo.actions; }
    const actions = Costs.time('legal', () => this.open(world, player, operators,
      [...operators.applicable(world, player?.id), ...this.answered(world, player, operators)]));
    this.applicable = { world, player, actions };
    return actions;
  }
  // Those of offered's of these schemas alone, in its order, the rest not grounded where offered is not worked out
  // already: grounded through the line offered asks (Operators.legalOf), so that offered asked after shares it.
  some(world: World, player: CampaignActor | undefined, operators: Operators, only: ReadonlySet<string>): Operator[] {
    const memo = this.applicable;
    if (memo?.world === world && memo.player === player) {
      return memo.actions.filter(a => only.has(a.schema ?? a.id));
    }
    return this.open(world, player, operators, [...operators.legalOf(world, player?.id, only),
      ...this.answered(world, player, operators, only)]);
  }
  // Those a spell of the company's answers, after the rest: each asks for a skill nobody of it has (SpellAnswers).
  private answered(world: World, player: CampaignActor | undefined, operators: Operators, only?: ReadonlySet<string>) {
    return player ? SpellAnswers.of({ world, actor: player.id, operators, bodies: this.bodies }, only) : [];
  }
  // The oracle (OR-10217, test/small/offered-equals-cold): the player's actions as Campaign.offered gives them between
  // commands, worked out cold, by a grounding and operators of their own that keep nothing (every schema grounded
  // afresh, none passed over or held as kept), to hold offered to after every command. Cold across worlds only where
  // nothing read is carried either (each reading said to read everything, as the spec does it: Twins.afresh).
  static cold(c: Pick<Campaign, 'world' | 'module' | 'actors' | 'readout'> & Bodies): readonly Operator[] {
    const actors = c.actors.length ? [...c.actors] : undefined, player = actors?.find(a => a.player);
    const all = new CampaignGrounding(c).offered(c.world, player, new Operators(c.module, actors));
    return Membership.fitted(all, c.readout) ?? [];
  }
  private open(world: World, player: CampaignActor | undefined, operators: Operators, actions: Operator[]): Operator[] {
    const at = { module: operators.module, world, ...player ? { playerActor: player.id } : {} };
    return actions.filter(action => !player || player.allActions || player.actions.includes(action.schema ?? action.id))
      .filter(action => !Crossing.carried(at, action));
  }
}
