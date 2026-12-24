import { type Change, EntityIndex, type Module, ModuleWriter, type Operator, type World, WorldReads } from 'kyr-lang';
import type { ArenaAbility } from 'kyr-lang';
import { Content } from '../content';
import { CreatureStore } from '../creature-store';
import type { Creature } from '../creature';
import type { ItemCatalog } from '../item-catalog';
import { Conditions } from '../ports/conditions';
import { EffectShadows } from '../ports/effects';
import { AbilityIndex } from '../rules/ability-index';
import { Checks } from '../rules/checks';
import { Spellcasting } from '../rules/spellcasting';
import { CreatureFacts } from './creature-facts';
import type { CampaignActor } from './definition';
import { Exposure } from './exposure';
import { FieldUse } from './field-use';
import type { Operators } from './operators';
import { SkillAsks } from './skill-asks';
import { type Cast, type SpellAct, SpellActs } from './spell-act';

// The creatures as they stand, and the actors after anyone has joined the company (Campaign is one).
export interface Bodies { readonly creatureStore: CreatureStore; readonly live: readonly CampaignActor[] }
interface Company { world: World; creatures: Pick<CreatureStore, 'peek'>; catalog: ItemCatalog; members: readonly string[] }
interface Asking { world: World; actor: string; operators: Operators; bodies: Bodies }
interface After { world: World; company: readonly Creature[] }
interface Answer { cast: Cast; spent: number }

// The acts here that ask for a skill nobody of the company has, and that a spell one of them has ready answers
// (OR-11101, OR-11100; DR-395): one rule, no line a spell and no author's edit at the place. What a spell answers is
// read from what its effects would write to the world (EffectShadows.lower), never from its name or its words: a
// condition that brings the company the skill (Comprehend Languages: capable(party, lore)), or a verb it tries that
// wants the skill of whoever would do it by hand (Knock: tried(it, opening), and needs(opening, lockwork)). Each act is
// offered once, with the least a cast would spend, and only where it can be done as the world would stand once the
// spell is cast: tried on a copy of the company, its facts projected as they are after any cast.
export class SpellAnswers {
  // Of these schemas alone, where only says (Campaign.offeredOf, or one act asked for by its id).
  static of(at: Asking, only?: ReadonlySet<string>): SpellAct[] {
    const answers = this.ready(at);
    if (!answers.size) { return []; }
    const { world, actor, operators } = at, { named, needing } = SkillAsks.of(world.module), out: SpellAct[] = [];
    const needs = SkillAsks.needs(world, actor), done = new Set<string>(), after = new Map<Cast, After | undefined>();
    for (const [skill, able] of answers) {
      const asking = new Set([...named.get(skill) ?? [], ...needs.some(r => r.args[1] === skill) ? needing : []]
        .filter(id => !only || only.has(id)));
      if (!asking.size) { continue; }
      // What the skill alone would open, supposed as the reading of what is wanted supposes it (SkillReading). A fight
      // is not opened by a cast: it is drawn up before the act that brings it on is done.
      const opened = operators.applicable(this.supposed(world, actor, skill), actor, asking)
        .filter(op => op.resolve?.name !== 'combat' && !done.has(op.id) && !world.test(op.requires));
      for (const op of opened) {
        const answer = able.find(({ cast }) => this.does(at, op, cast, after));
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
      && !this.beyond(at, SpellActs.of(op, cast), now);
  }
  // Whether its check is beyond the company even so.
  private static beyond({ bodies }: Asking, act: SpellAct, { world, company }: After): boolean {
    if (act.resolve?.name !== 'check') { return false; }
    const { catalog, live: creatures } = bodies.creatureStore, { live: actors } = bodies;
    const [, skill, hard] = act.resolve.args as [string, string, string];
    const difficulty = Checks.known(hard, id => Checks.measured(id, { world, catalog, creatures, actors }));
    return difficulty !== undefined && Checks.odds(catalog, company, Checks.skill(skill),
      { difficulty, rests: Checks.rests(world, skill) }) === 'beyond';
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
        const ability = AbilityIndex.find(Content.abilities, id);
        if (!ability || !this.answers(ability)) { continue; }
        for (const cast of this.casts({ world, actor, here }, ability, caster)) {
          // Read of the caster's body, which no reading of the world's names tells.
          WorldReads.all();
          const body = bodies.creatureStore.peek(index.byId.get(caster)?.creatureId ?? caster);
          const spent = Spellcasting.needsSlot(ability) ? (Spellcasting.slotFor(body.state, ability) ?? 0) + 1 : 0;
          out.set(cast.skill, [...out.get(cast.skill) ?? [], { cast, spent }]);
        }
      }
    }
    for (const list of out.values()) { list.sort((a, b) => a.spent - b.spent); }
    return out;
  }
  // The skills a spell known would answer here, whether or not it can be cast now (SkillReading's word of one not
  // ready): those the company lacks, but for one it renounces, which no spell gives it.
  static skills(at: { world: World; actor: string; here: string }, id: string, caster: string): string[] {
    const ability = AbilityIndex.find(Content.abilities, id);
    return ability && this.answers(ability) ? this.casts(at, ability, caster).map(c => c.skill) : [];
  }
  private static casts({ world, actor, here }: { world: World; actor: string; here: string }, ability: ArenaAbility,
    caster: string): Cast[] {
    if (ability.effects.some(e => e.lowering && !world.relates(e.lowering.call.name))) { return []; }
    const tried = this.tries(ability), call = ModuleWriter.call;
    const skills = EffectShadows.lower(ability.id, { world, actor, target: tried ? here : caster })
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
  // Whether an ability could answer a skill anywhere, by its effects alone, asked once: used outside a fight, sure to
  // take (none of it turns on a save or a condition), it lays a condition that brings one, or tries a verb.
  private static readonly could = new WeakMap<ArenaAbility, boolean>();
  private static answers(ability: ArenaAbility): boolean {
    let could = this.could.get(ability);
    if (could === undefined) {
      could = !ability.effects.some(e => e.when ?? e.save) && (this.tries(ability) ? FieldUse.looses(ability.id)
        : FieldUse.safe(ability.id) && ability.effects.some(e => e.kind === 'apply' && !!Conditions.of(e.status)?.grants?.length));
      this.could.set(ability, could);
    }
    return could;
  }
  private static tries(ability: ArenaAbility): boolean { return ability.effects.some(e => !!Exposure.tried(e)); }
}
