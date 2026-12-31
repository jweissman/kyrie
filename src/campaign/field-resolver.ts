import { OutsideFight } from '../rules/outside-fight';
import { RuleConstants } from '../ports/rule-constants';
import { ActionTime } from '../time/action-time';
import { FictionalTime } from '../time/fictional-time';
import type { Recovery } from '../rules/daily-uses';
import type { CampaignActor } from './definition';
import type { CreatureStore } from '../creature-store';
import { Shelf } from './shelf';
import { EntityIndex, type Operator, type Call, type Module, type World, ModuleWriter, ObservationText } from 'kyr-lang';
import type { CombatEvent } from '../model';
import { FieldUse } from './field-use';
import { Items } from './items';
import { Environment } from './environment';
import { Checks } from '../rules/checks';
import { GearWork } from '../rules/gear-work';
import { PersonaFacts } from './persona-facts';
import type { CompanyWords } from '../rules/trait-perks';

// Whom a rest is the better for, by the procedure that betters it.
type Helped = [ability: string, ids: string[]][];
interface FieldHost {
  module: Module; creatures: CreatureStore; actors: CampaignActor[]; world: World; seed: string;
  // A check made to come out so, for a test (see Checks.make).
  forced?: 'pass' | 'fail';
  // The minutes gone of the watch it is done in.
  minutes?: number;
}
// What a resolved command does to the company itself, outside a fight: rest and recovery, rewards and study, a
// spell cast in the field, and what is bought, taken, blessed, used, risked, given or set down.
export class FieldResolver {
  // What recovery an act is (Ability.recharges): a night's, where the rules name it one (an inn's bed, a camp), else a
  // rest's (six hours, a healer's hour); on the day the clock says.
  static recovery(action: Operator, host: FieldHost): Recovery {
    const nights = RuleConstants.combat.recharge.nights, id = action.id.split('__').at(-1)!;
    return { kind: nights.includes(id) ? 'night' : 'rest',
      day: FictionalTime.day(host.world.number(ModuleWriter.call('watch', 'clock'))) };
  }
  // What a member's company makes of their wealth and sway, for a perk offered by either.
  private static company({ actors, creatures, world }: FieldHost, member: string): CompanyWords {
    const actor = actors.find(a => a.members.includes(member));
    return actor ? PersonaFacts.company(world, actor.id, actor.members.map(id => creatures.peek(id))) : {};
  }
  // Whoever of a company can tend the others: up, and not dead.
  private static tender(members: string[], creatures: FieldHost['creatures']): string | undefined {
    return members.find(id => creatures.get(id).state.hp > 0
      && !creatures.get(id).state.conditions.some(s => s.id === RuleConstants.combat.ids.slain));
  }
  // Whom a rest is the better for by what the company carries (GearWork), as they lie down to it: a night in the
  // open, for whoever has something to sleep in, never as much as a bed; and any rest, for whoever's blade it can whet.
  private static helped(rough: boolean, members: string[], { creatures }: FieldHost): Helped {
    const company = members.map(id => creatures.peek(id)), { beddedRest, whetted } = RuleConstants.combat.ids;
    return [[beddedRest, rough ? GearWork.bedded(creatures.catalog, company).map(c => c.id) : []],
      [whetted, GearWork.bladed(creatures.catalog, company).map(c => c.id)]];
  }
  private static further(helped: Helped, { creatures, seed }: FieldHost): CombatEvent[] {
    return helped.flatMap(([ability, ids]) => {
      const caster = this.tender(ids, creatures);
      return caster ? FieldUse.perform(creatures, ids, { ability, caster, target: caster, seed: `${seed}:${ability}`,
        service: 'recover' }) : [];
    });
  }
  static resolve(action: Operator, host: FieldHost): CombatEvent[] {
    const call = structuredClone(action.resolve!), { creatures, seed } = host;
    call.args = call.args.map(id => EntityIndex.of(host.module.entities).byId.get(id)?.creatureId ?? id);
    if (call.name === 'recover' || call.name === 'rough') {
      const actor = host.actors.find(a => a.id === call.args[0])!;
      // Whoever can still tend the others: up, and not dead.
      const caster = this.tender(actor.members, creatures)!;
      const { roughRest, shelteredRest } = RuleConstants.combat.ids;
      const helped = this.helped(call.name === 'rough', actor.members, host);
      const rested = FieldUse.perform(creatures, actor.members, { ability: call.name === 'rough' ? roughRest
        : shelteredRest, caster, target: caster, seed, service: 'recover', recovery: FieldResolver.recovery(action, host) });
      // Whoever has fallen comes round, or does not; a night under a roof is also when a companion takes in what
      // they have learned.
      // Where somebody gives it as their service, a healer's dressing or a host's bed (services.kyr), whoever lies
      // senseless is tended through it, and comes round as if bound (OR-6020; OR-8846, DR-366).
      const bound = action.bindings?.service ? new Set(actor.members) : this.woundsBound(host);
      const shocked = [...rested, ...this.further(helped, host),
        ...FieldUse.shock(creatures, actor.members, seed, bound)];
      return call.name === 'recover' ? [...shocked, ...FieldUse.train(creatures, actor.members, seed)] : shocked;
    }
    // An hour's care, which mends a hurt and is no rest: whoever lies senseless is not brought round by it.
    if (call.name === 'tend') {
      const { members } = host.actors.find(a => a.id === call.args[0])!, caster = this.tender(members, creatures)!;
      return FieldUse.perform(creatures, members, { ability: RuleConstants.combat.ids.care, caster, target: caster,
        seed, service: 'recover' });
    }
    if (call.name === 'raise') { return FieldUse.raise(creatures, call.args[0]!); }
    if (call.name === 'restore') { return FieldUse.restore(creatures, call.args[0]!); }
    if (call.name === 'reward') {
      return FieldUse.perform(creatures, [call.args[1]!], { ability: call.args[0]!, caster: call.args[1]!,
        target: call.args[1]!, seed, service: 'reward' });
    }
    if (['prepare', 'improve', 'endow', 'learn', 'teach', 'feat', 'perk', 'bestow', 'school', 'tutor'].includes(call.name)) {
      return FieldUse.study(creatures, call.name, call.args, call.name === 'perk' ? this.company(host, call.args[0]!) : {});
    }
    if (['rite', 'convey', 'invoke', 'petition'].includes(call.name)) { return this.spell(action, call, host); }
    if (call.name === 'purchase') { this.purchase(call, host); return this.take(call, host); }
    if (call.name === 'purchase_lot') { return this.several(call.args, host); }
    if (call.name === 'acquire') { return this.take(call, host); }
    if (call.name === 'gather_pile') { return this.gather(action.resolve!.args, call.args[1]!, host); }
    if (call.name === 'rummage') {
      const actor = host.actors.find(a => a.id === call.args[0]);
      const environment = actor && Environment.of(host.world, actor.id);
      return actor ? Items.rummage(creatures, actor.members, { seed: `${seed}:rummage`, ...environment ? { at: { environment } } : {} }) : [];
    }
    return this.items(action, call, host);
  }
  private static spell(action: Operator, call: Call, host: FieldHost): CombatEvent[] {
    const { creatures, seed } = host;
    const late = (host.minutes ?? 0) + ActionTime.minutes(action, host.world) >= FictionalTime.minutesPerTick / 2;
    if (call.name === 'rite') {
      const [ability, caster, company] = call.args as [string, string, string];
      const band = host.actors.find(a => a.id === company && a.members.includes(caster));
      if (!band) { throw new Error('A rite needs its own company'); }
      return FieldUse.perform(creatures, band.members, { ability, caster, target: caster, seed, rite: true, late });
    }
    if (call.name === 'convey' || call.name === 'invoke' && FieldUse.carries(call.args[0]!)) {
      const [ability, caster, destination] = call.args as [string, string, string];
      return FieldUse.shift(creatures, { ability, caster, destination, seed, convey: call.name === 'convey' });
    }
    // For a spell aimed at a thing, pay here and let Exposure write the change.
    const petition = call.name === 'petition';
    if (petition || call.name === 'invoke' && !host.actors.some(a => a.id === call.args[2])
      && !host.module.entities.some(e => e.id === action.resolve!.args[2] && e.type === 'member')) {
      return FieldUse.loose(creatures, { ability: call.args[0]!, caster: call.args[1]!, seed, petition });
    }
    if (call.name === 'invoke') {
      const band = host.actors.find(a => a.id === call.args[2]);
      if (band) {
        return FieldUse.cast(creatures, { ability: call.args[0]!, caster: call.args[1]!, foes: band.members, seed });
      }
      const ability = call.args[0]!, caster = call.args[1]!, target = call.args[2]!;
      const company = OutsideFight.group(ability)
        ? host.actors.find(a => a.members.includes(caster) && a.members.includes(target)) : undefined;
      return FieldUse.perform(creatures, company?.members ?? [caster, target], { ability, caster, target, seed, late });
    }
    throw new Error('Unknown spell resolution');
  }
  // The creatures of whoever had their wounds bound where they lay (care.kyr's woundsBound): they come round.
  private static woundsBound(host: FieldHost): Set<string> {
    if (!host.world.relates('woundsBound')) { return new Set(); }
    const refs = new Set(host.world.related('woundsBound').map(f => f.args[0]!));
    return new Set(host.module.entities.filter(e => refs.has(e.id) && e.creatureId).map(e => e.creatureId!));
  }
  private static items(action: Operator, call: Call, host: FieldHost): CombatEvent[] {
    const { creatures, seed } = host, label = ObservationText.label(host.world, call.args[0]!);
    if (call.name === 'bless') { return Items.bless(creatures,
      { source: call.args[0]!, faith: call.args[1]!, target: call.args[2]!, seed, name: label }); }
    if (call.name === 'equip') { return Items.equip(creatures, call.args[1]!, call.args[0]!); }
    if (call.name === 'unequip') { return Items.unequip(creatures, call.args[1]!, call.args[0]!); }
    if (call.name === 'consume') { return Items.consume(creatures,
      { owner: call.args[1]!, target: call.args[2]!, id: call.args[0]!, seed }); }
    if (call.name === 'expose') {
      const source = action.schema === 'risk' ? action.bindings?.trap ?? action.id : action.id;
      return Items.expose(creatures, { target: call.args[1]!, ability: call.args[0]!, entities: host.module.entities,
        source, seed });
    }
    if (call.name === 'train') { return Items.train(creatures, call.args[1]!, call.args[0]!); }
    if (call.name === 'transfer_item') {
      return Items.transfer(creatures, { id: call.args[0]!, label }, call.args[1]!, call.args[2]!);
    }
    if (call.name === 'drop') {
      const spent = action.schema === 'change_thing_spending';
      return Items.drop(creatures, call.args[1]!, call.args[0]!, spent ? 'spend' : 'keep');
    }
    if (call.name === 'douse') { return Items.douse(creatures, call.args[0]!); }
    if (call.name === 'realize') { return this.realize(call, host); }
    if (call.name === 'check') {
      // A band's best, or one member alone (Resolve check(maker, …), maker: member).
      // (a member is named to the host by their creature).
      const one = creatures.live.find(c => c.id === call.args[0])?.id;
      const members = one ? [one] : host.actors.find(a => a.id === call.args[0])?.members ?? [];
      // A difficulty of the world's own, or a band's watch (see Checks.watch).
      const difficulty = Checks.difficulty(call.args[2]!, id => Checks.measured(id,
        { world: host.world, catalog: creatures.catalog, creatures: creatures.live, actors: host.actors }));
      return Checks.make(creatures.catalog, creatures.live.filter(c => members.includes(c.id)),
        { skill: call.args[1]!, difficulty, seed, about: action.id, forced: host.forced,
          rests: Checks.rests(host.world, call.args[1]!), edge: Checks.edged(host.world, call.args[2]!) });
    }
    throw new Error(`Unsupported resolver ${call.name}`);
  }
  // A treasure handed over: coin, and no more (experience is for finding it: see take). A sale had paid coin and
  // experience at once, so one delve made money meaningless (the cold review of 1 November).
  private static realize(call: Call, host: FieldHost): CombatEvent[] {
    const [item, carrier] = call.args as [string, string, string];
    return Items.drop(host.creatures, carrier, item);
  }
  // The buyer's members pay the price between them, and the seller is paid it.
  private static purchase(call: Call, host: FieldHost) {
    const buyer = host.actors.find(a => a.id === call.args[3])!;
    const price = host.world.number(ModuleWriter.call('price', call.args[0]!));
    const seller = host.actors.find(a => a.id === call.args[4])!;
    if (!seller || seller.id === buyer.id) { throw new Error('Purchase needs a distinct merchant'); }
    const lease = host.creatures.acquire([...buyer.members, seller.members[0]!]);
    try {
      let due = price;
      for (const c of lease.creatures.filter(c => buyer.members.includes(c.id))) {
        const paid = Math.min(due, c.state.gold); c.state.gold -= paid; due -= paid;
      }
      if (due || price < 0) { throw new Error('Insufficient currency or invalid item price'); }
      lease.creatures.find(c => c.id === seller.members[0])!.state.gold += price;
      lease.commit(lease.creatures);
    } finally { lease.release(); }
  }
  // So many of a kind bought at once (buy_lights), each off the shelf and at its own price, by the first of the company
  // who is up.
  private static several([form, lot, company, merchant]: string[], host: FieldHost): CombatEvent[] {
    const { world: w, creatures } = host, call = ModuleWriter.call;
    const owner = host.actors.find(a => a.id === company)?.members.find(id => creatures.get(id).state.hp > 0);
    return Shelf.of(w, merchant!, form!).slice(0, w.number(call('many', lot!))).flatMap(item => {
      const one = call('purchase', item, form!, owner!, company!, merchant!);
      this.purchase(one, host);
      return this.take(one, host);
    });
  }
  // A pile taken up in one act (take_pile): each thing that lies loose there (the rules' loose, read as the act's
  // effects will read it) taken up as one taken alone would be, by the one who carries it all.
  private static gather([actor, , site]: string[], owner: string, host: FieldHost): CombatEvent[] {
    const w = host.world, call = ModuleWriter.call;
    return w.related('at').filter(r => r.args[1] === site && w.test(call('loose', r.args[0]!, actor!, site!)))
      .flatMap(r => this.take(call('acquire', r.args[0]!, w.one('itemKind', r.args[0]!) ?? '', owner), host));
  }
  // Something taken up; a treasure, the first time, is a quarter of its worth in experience for each of the company
  // (finding is the deed; selling is only coin).
  private static take(call: Call, host: FieldHost): CombatEvent[] {
    const [id, definition, owner] = call.args as [string, string, string], world = host.world;
    const label = ObservationText.label(world, id);
    const worn = world.relates('restores') && world.test(ModuleWriter.call('restores', id));
    const events = Items.take(host.creatures, owner, { id, definition, label }, worn);
    // Not what is someone else's: the Hall's silver music box, taken off its shelf, had been "found" for 12 experience
    // (cold play 5, CL-39's 33). Theirs as Treasure.theirs has it: owned outside the company, its owner not routed.
    const company = host.actors.find(a => a.members.includes(owner)), mine = [company?.id, ...company?.members ?? []];
    const theirs = world.relates('owns') && world.related('owns').some(r => r.args[1] === id && !mine.includes(r.args[0])
      && !(world.relates('routed') && world.test(ModuleWriter.call('routed', r.args[0]!))));
    const found = world.relates('valuable') && world.test(ModuleWriter.call('valuable', definition)) && !theirs
      && !(world.relates('recovered') && world.test(ModuleWriter.call('recovered', id)));
    if (!found) { return events; }
    const worth = world.number(ModuleWriter.call('worth', definition)), from = events.length;
    FieldUse.grant(host.creatures, company?.members ?? [owner],
      Math.floor(worth / 4), events);
    for (const e of events.slice(from)) {
      if (e.type === 'gain' && e.detail === 'experience') { e.had = `found ${label}`; e.detail = `experience: ${e.had}`; }
    }
    return events;
  }
}
