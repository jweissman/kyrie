import { type Change, EntityIndex, type Module, ModuleWriter, type Operator, type World, WorldReads } from 'kyr-lang';
import type { ArenaAbility } from 'kyr-lang';
import { Content } from '../content';
import { CreatureStore } from '../creature-store';
import type { Creature } from '../creature';
import type { ItemCatalog } from '../item-catalog';
import { Conditions } from '../ports/conditions';
import { EffectShadows } from '../ports/effects';
import { Checks, type Odds } from '../rules/checks';
import { Targeting } from '../rules/targeting';
import { SpellModes } from '../rules/spell-modes';
import { Spellcasting } from '../rules/spellcasting';
import { CreatureFacts } from './creature-facts';
import type { CampaignActor } from './definition';
import { Exposure } from './exposure';
import { FieldUse } from './field-use';
import type { Operators } from './operators';
import { type Cast, type SpellAct, SpellActs } from '../record/spell-act';

// The creatures as they stand, and the actors after anyone has joined the company (Campaign is one).
export interface Bodies { readonly creatureStore: CreatureStore; readonly live: readonly CampaignActor[] }
interface Company { world: World; creatures: Pick<CreatureStore, 'peek'>; catalog: ItemCatalog; members: readonly string[] }
interface Asking { world: World; actor: string; operators: Operators; bodies: Bodies }
interface After { world: World; company: readonly Creature[] }
// on: whom a healing is for, whose hurt the act it answers must mend.
interface Answer { cast: Cast; spent: number; minimum: number; on?: readonly string[] }

// The acts here that ask for a skill nobody of the company has, and that a spell one of them has ready answers
// (OR-11101, OR-11100; DR-395): one rule, no line a spell and no author's edit at the place. What a spell answers is
// read from what its effects would write to the world (EffectShadows.lower), never from its name or its words: a
// condition that brings the company the skill (Comprehend Languages: capable(party, lore)), or a verb it tries that
// wants the skill of whoever would do it by hand (Knock: tried(it, opening), and needs(opening, lockwork); a cure, for
// one hurt here: tried(brother, treating), and needs(treating, mending)). Each act is
// offered once, with the least a cast would spend, and only where it can be done as the world would stand once the
// spell is cast: tried on a copy of the company, its facts projected as they are after any cast. An act they can do
// already is offered with a spell too where its check may well fail and the spell does it outright (OR-11120).
export class SpellAnswers {
  // Of these schemas alone, where only says (Campaign.offeredOf, or one act asked for by its id).
  static of(at: Asking, only?: ReadonlySet<string>): SpellAct[] {
    const answers = this.ready(at);
    if (!answers.size) { return []; }
    const { world, actor, operators } = at, { asks } = operators, { named, needing, checked } = asks;
    const out: SpellAct[] = [];
    const needs = asks.needs(world, actor), done = new Set<string>(), after = new Map<Cast, After | undefined>();
    for (const [skill, able] of answers) {
      const asking = new Set([...named.get(skill) ?? [], ...needs.some(r => r.args[1] === skill) ? needing : [],
        ...able.some(a => a.cast.tried) ? checked.get(skill) ?? [] : []].filter(id => !only || only.has(id)));
      if (!asking.size) { continue; }
      // What the skill alone would open, supposed as the reading of what is wanted supposes it (SkillReading). A fight
      // is not opened by a cast: it is drawn up before the act that brings it on is done.
      const opened = operators.applicable(this.supposed(world, actor, skill), actor, asking)
        .filter(op => op.resolve?.name !== 'combat' && !done.has(op.id));
      for (const op of opened) {
        const open = world.test(op.requires);
        const answer = able.find(({ cast, on }) => (!on || op.success.some(c => c.call.args.some(a => on.includes(a))))
          && (!open || this.surer(at, op, cast)) && this.does(at, op, cast, after));
        if (answer) { done.add(op.id); out.push(SpellActs.of(op, answer.cast)); }
      }
    }
    return out;
  }
  // Whether the act can be done as the world stands once the spell is cast.
  private static does(at: Asking, op: Operator, cast: Cast, after: Map<Cast, After | undefined>): boolean {
    if (!after.has(cast)) { after.set(cast, this.after(at, cast)); }
    const now = after.get(cast);
    return !!now && now.world.test(op.requires) && now.world.admits(op.success)
      && this.odds(at, SpellActs.of(op, cast), now) !== 'beyond';
  }
  // Whether a spell does outright what the company may well fail at as it is.
  private static surer(at: Asking, op: Operator, cast: Cast): boolean {
    if (!cast.tried || op.resolve?.name !== 'check' || SpellActs.of(op, cast).resolve) { return false; }
    const { bodies: { creatureStore: creatures, live }, world, actor } = at;
    const company = (live.find(a => a.id === actor)?.members ?? []).map(id => creatures.peek(id));
    return ['even', 'unlikely', 'beyond'].includes(this.odds(at, op, { world, company }) ?? '');
  }
  // How an act's check looks to the company, where it makes one.
  private static odds({ bodies }: Asking, act: Operator, { world, company }: After): Odds | undefined {
    if (act.resolve?.name !== 'check') { return undefined; }
    const { catalog, live: creatures } = bodies.creatureStore, { live: actors } = bodies;
    const [, skill, hard] = act.resolve.args as [string, string, string];
    const difficulty = Checks.known(hard, id => Checks.measured(id, { world, catalog, creatures, actors }));
    return difficulty === undefined ? undefined : Checks.odds(catalog, company, Checks.skill(skill),
      { difficulty, rests: Checks.rests(world, skill) });
  }
  // The world as it would stand with the spell cast: what the company can do projected again. The skill of a verb
  // tried is supposed of the act it is tried for.
  private static after({ world, actor, bodies }: Asking, cast: Cast): After | undefined {
    const company = bodies.live.find(a => a.id === actor), { creatureStore: creatures } = bodies;
    const { catalog } = creatures, members = company?.members ?? [];
    const store = company && this.cast({ world, creatures, catalog, members }, cast);
    if (!store) { return undefined; }
    const now = CreatureFacts.project(world, [company], store);
    return { world: cast.tried ? this.supposed(now, actor, cast.skill) : now, company: store.live };
  }
  // The company alone copied, and the spell cast on it as the field casts it; none where it cannot be cast after all
  // (a caster kept from it).
  static cast({ world, creatures, catalog, members }: Company, cast: Cast): CreatureStore | undefined {
    const store = new CreatureStore(catalog).with(catalog, members.map(id => creatures.peek(id)));
    const caster = EntityIndex.of(world.module.entities).byId.get(cast.caster)?.creatureId ?? cast.caster;
    const options = { ability: cast.ability, caster, seed: 'supposed' };
    try {
      if (cast.tried) { FieldUse.loose(store, options); }
      else { FieldUse.perform(store, [caster], { ...options, target: caster }); }
    } catch { return undefined; }
    return store;
  }
  private static supposed(world: World, actor: string, skill: string): World {
    return world.apply([{ kind: 'assert', call: ModuleWriter.call('capable', actor, skill) }]);
  }
  // What the company's ready spells answer, of the skills it lacks, by skill: each caster and spell, what would be
  // spent the least first (a cantrip, then the lowest slot), then as the company and its spells stand.
  private static ready({ world, actor, bodies }: Asking): Map<string, Answer[]> {
    const out = new Map<string, Answer[]>();
    if (!['capable', 'canCast', 'memberOf'].every(r => world.relates(r))) { return out; }
    const index = EntityIndex.of(world.module.entities), here = world.one('at', actor) ?? '';
    const members = world.relatedTo('memberOf', actor).map(r => r.args[0]!)
      .sort((a, b) => (index.at(a) ?? 0) - (index.at(b) ?? 0));
    for (const caster of members) {
      for (const id of world.related('canCast', caster).map(r => r.args[1]!).sort()) {
        const ability = Content.ability(id);
        if (!ability || !this.answers(ability)) { continue; }
        const on = this.heals(ability) ? { on: this.hurt({ world, actor, here }, ability) } : {};
        for (const cast of this.casts({ world, actor, here }, ability, caster)) {
          // Read of the caster's body, which no reading of the world's names tells.
          WorldReads.all();
          const body = bodies.creatureStore.peek(index.byId.get(caster)?.creatureId ?? caster);
          const spent = Spellcasting.needsSlot(ability) ? (Spellcasting.slotFor(body.state, ability) ?? 0) + 1 : 0;
          const minimum = ability.effects[0]?.targetHitDice?.min ?? 0;
          out.set(cast.skill, [...out.get(cast.skill) ?? [], { cast, spent, minimum, ...on }]);
        }
      }
    }
    for (const list of out.values()) { list.sort((a, b) => a.spent - b.spent || a.minimum - b.minimum); }
    return out;
  }
  // The skills a spell known would answer here, whether or not it can be cast now (SkillReading's word of one not
  // ready): those the company lacks, but for one it renounces, which no spell gives it.
  static skills(at: { world: World; actor: string; here: string }, id: string, caster: string): string[] {
    return [id, ...SpellModes.fieldChoices([id])].flatMap(choice => {
      const ability = Content.ability(choice);
      return ability && this.answers(ability) ? this.casts(at, ability, caster).map(c => c.skill) : [];
    });
  }
  private static casts({ world, actor, here }: { world: World; actor: string; here: string }, ability: ArenaAbility,
    caster: string): Cast[] {
    if (ability.effects.some(e => e.lowering && !world.relates(e.lowering.call.name))) { return []; }
    const tried = this.tries(ability) || this.heals(ability), call = ModuleWriter.call;
    const at = this.tries(ability) ? [here] : tried ? this.hurt({ world, actor, here }, ability) : [caster];
    const skills = at.flatMap(target => EffectShadows.lower(ability.id, { world, actor, target }))
      .flatMap(c => this.gives(world, c, actor));
    return [...new Set(skills)].filter(s => !world.test(call('capable', actor, s))
      && !(world.relates('renounced') && world.test(call('renounced', actor, s))))
      .map(skill => ({ ability: ability.id, caster, skill, ...tried ? { tried: true as const } : {} }));
  }
  // The skills a change a spell would write answers: one brought the company; or those a verb it tries wants.
  private static gives(world: World, change: Change, actor: string): string[] {
    const { name, args } = change.call;
    if (change.kind !== 'assert') { return []; }
    if (name === 'capable') { return args[0] === actor ? [args[1]!] : []; }
    return name === 'tried' && world.relates('needs')
      ? world.related('needs', args[1]).map(r => r.args[1]!).filter(k => this.skill(world.module, k)) : [];
  }
  private static skill(module: Module, id: string): boolean {
    return EntityIndex.of(module.entities).byId.get(id)?.type === 'capability';
  }
  // Whether an ability could answer a skill anywhere, by its effects alone: used outside a fight, sure to take (none of
  // it turns on a save or a condition), it lays a condition that brings one, or tries a verb.
  private static answers(ability: ArenaAbility): boolean {
    if (this.heals(ability)) { return !!ability.spell; }
    if (ability.effects.some(e => e.when ?? e.save)) { return false; }
    return this.tries(ability) ? FieldUse.looses(ability.id) : FieldUse.safe(ability.id)
      && ability.effects.some(e => e.kind === 'apply' && !!Conditions.of(e.status)?.grants?.length);
  }
  private static tries(ability: ArenaAbility): boolean { return ability.effects.some(e => !!Exposure.tried(e)); }
  private static heals(ability: ArenaAbility): boolean {
    // The save on a cure belongs to the attack on undead. A living patient receives the healing branch.
    return Targeting.positive(ability.effects) && ability.effects[0]?.target === 'ally'
      || ability.effects.length > 0 && ability.effects.every(e =>
        e.kind === 'heal' && e.target === 'ally' && !e.save && !e.when);
  }
  // Whoever is here that a healing would do something for (suits(brother, treating)).
  private static hurt({ world, actor, here }: { world: World; actor: string; here: string },
    ability: ArenaAbility): string[] {
    return !world.relates('suits') ? [] : world.relatedTo('at', here).map(r => r.args[0]!)
      .filter(target => EffectShadows.lower(ability.id, { world, actor, target }).length);
  }
}
