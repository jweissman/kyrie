import { Expressions } from './expressions';
import { RandomStreams } from './random-streams';
import { PartyCapabilities } from './party-capabilities';
import { CharacterFacts } from './character-facts';
import type { ItemCatalog } from '../item-catalog';
import type { Attribute, Creature } from '../creature';
import type { CombatEvent } from '../model';
import { Traits } from '../ports/traits';
import { Conditions } from '../ports/conditions';
import { EntityIndex, ModuleWriter, type Call, type World } from 'kyr-lang';

export type Check = Extract<CombatEvent, { type: 'check' }>;
// What a difficulty of the world's own is read from (see Checks.measured).
export interface Measuring {
  world: { number(call: Call): number; one(name: string, arg: string): string | undefined };
  catalog: ItemCatalog; creatures: readonly Creature[]; actors: readonly { id: string; members: readonly string[] }[];
}
export type Odds = 'sure' | 'likely' | 'even' | 'unlikely' | 'beyond';

// A check: something the company tries that could go either way (talking goblins out of a gallery, telling a lie
// that holds, reading a motive in a face). The one of the company best placed to make it speaks or acts: a d20, and
// the modifier of the quality it rests on, and their proficiency when the skill is theirs. It is rolled only when it
// could go either way; when it cannot fail, or cannot succeed, it is not rolled at all, and is told so.
export class Checks {
  // The quality each skill rests on, as the catalog says (skills.json's `rests`), and keen eyes, which no one learns,
  // on wisdom. A new skill had been written in four shared places, one of them here (Wapshott's Circus, WPC-X03).
  private static get skills() { return CharacterFacts.given.skills(); }
  static get qualities(): Record<string, Attribute> {
    return this.rested ??= { perception: 'wisdom', ...Object.fromEntries(
      Object.entries(this.skills).flatMap(([id, s]) => s.rests ? [[id, s.rests]] : [])) };
  }
  private static rested?: Record<string, Attribute>;
  // A skill's name, as the setting has it; none for one it does not have.
  static named(id: string): string | undefined { return this.skills[id]?.name; }
  // How hard, as Kyr names it (Resolve check(actor, persuasion, dc_hard)): the number to meet or beat. Or as the world
  // measures it: a difficulty of a module's own is as hard as its toBeat, which its rules set from what they read (a
  // debt's size, a keeper's temper: OB-11), read by `measured` where it is made and where its odds are told.
  static readonly difficulties: Record<string, number> = { dc_easy: 10, dc_fair: 13, dc_hard: 16, dc_formidable: 19 };
  static difficulty(id: string, measured?: (id: string) => number): number {
    const n = this.known(id, measured);
    if (n === undefined) { throw new Error(`Unknown difficulty ${id}: none of the four, and no toBeat set for it`); }
    return n;
  }
  // The number, if it is one of the four or has been set.
  static known(id: string, measured?: (id: string) => number): number | undefined {
    const found = Object.entries(this.difficulties).find(([k]) => id === k || id.endsWith(`__${k}`));
    const n = found?.[1] ?? measured?.(id) ?? 0;
    return n >= 1 ? n : undefined;
  }
  static skill(id: string): string { return id.replace(/^.*__/, ''); }
  // The watch kept where one would go by unseen (Resolve check(actor, stealth, thruroom): OR-2095): ten and the
  // Perception of the keenest one standing there, the SRD's passive Perception; none where none stands.
  static watch(catalog: ItemCatalog, members: readonly Creature[]): number {
    const able = members.filter(c => c.state.hp > 0);
    return able.length ? Math.max(...able.map(c => 10 + this.total(catalog, c, 'perception'))) : 0;
  }
  // How hard a difficulty of the world's own is (see difficulty): its toBeat, as its rules set it; else, for a place,
  // the watch kept there by everyone in it.
  static measured(id: string, at: Measuring): number {
    const there = at.actors.filter(a => at.world.one('at', a.id) === id).flatMap(a => a.members);
    return at.world.number(ModuleWriter.call('toBeat', id)) || this.watch(at.catalog,
      at.creatures.filter(c => there.includes(c.id)));
  }
  // What a tool adds: the right one to hand does the work better, and no more (the owner, 7 November).
  static readonly toolBonus = 2;
  // What a member adds to the roll: the quality's modifier, as they have it with what they wear; their proficiency
  // where the skill is theirs; and a tool's help, where they have one they can use (see PartyCapabilities.tool):
  // thieves' tools help a thief at a lock, and one who never learnt to pick one not at all.
  // A capability of a campaign's own rests on the quality it names (restsOn, in the world: BX-01's L5), the
  // catalog's skills on theirs, anything else on wisdom.
  static bonus(catalog: ItemCatalog, c: Creature, skill: string, rests?: Attribute): { modifier: number;
    stat: Attribute; trained: number; tool: number; racial: number; using?: string; usingName?: string } {
    const stat = this.qualities[skill] ?? rests ?? 'wisdom';
    const leap = skill === 'jumping' ? c.state.conditions.find(s => s.id === 'leaping')?.amount ?? 0 : 0;
    const modifier = Math.floor((catalog.quality(c, stat) - 10) / 2) + leap;
    const trained = PartyCapabilities.skilled(catalog, skill, c) ? this.proficiency(c.base.level) : 0;
    const using = PartyCapabilities.tool(catalog, skill, c);
    const racial = this.racial(c, skill);
    return { modifier, stat, trained, tool: using ? this.toolBonus : 0, racial, ...using ? { using,
      usingName: catalog.get(using).name } : {} };
  }
  // What knowing a skill adds to its checks, by level: two at the first, one more each four levels.
  static proficiency(level: number): number { return 2 + Math.floor((level - 1) / 4); }
  private static added(b: { modifier: number; trained: number; tool: number; racial: number }): number {
    return b.modifier + b.trained + b.tool + b.racial;
  }
  // What its maker's nature adds to a check of a skill, or of a way's obstacle (Trait.checks: a Small body's stealth).
  static racial(c: Pick<Creature, 'traits'>, check: string): number {
    return (c.traits ?? []).reduce((n, t) => n + (Traits.of(t)?.checks?.[check] ?? 0), 0);
  }
  // What a check event says of how its roll was made up.
  private static parts(b: ReturnType<typeof Checks.bonus>): Partial<Check> {
    const tool = b.using ? { tool: b.tool, using: b.using, usingName: b.usingName } : {};
    return { stat: b.stat, modifier: b.modifier, trained: b.trained, ...b.racial ? { racial: b.racial } : {}, ...tool };
  }
  // Training can change the difficulty as well as the bonus.
  static maker(catalog: ItemCatalog, creatures: readonly Creature[], skill: string,
    at?: Attribute | { rests?: Attribute; difficulty?: number })
    : Creature | undefined {
    const able = creatures.filter(c => c.state.hp > 0 && PartyCapabilities.canAttempt(c, skill)
      && !c.state.conditions.some(s => Conditions.skips(s.id)));
    const proof = able.find(c => this.automatic(c, skill));
    if (proof) { return proof; }
    const basis = typeof at === 'string' ? { rests: at, difficulty: 30 } : { difficulty: 30, ...at };
    return able.reduce<Creature | undefined>((best, c) => !best
      || this.rank(catalog, c, skill, basis) > this.rank(catalog, best, skill, basis) ? c : best, undefined);
  }
  private static rank(catalog: ItemCatalog, c: Creature, skill: string,
    { rests, difficulty }: { rests?: Attribute; difficulty: number }): number {
    const b = this.bonus(catalog, c, skill, rests);
    return this.added(b) - this.threshold(skill, difficulty, b.trained > 0);
  }
  private static lucky(c: Pick<Creature, 'traits'>): boolean {
    return (c.traits ?? []).some(t => !!Traits.of(t)?.modifiers?.rerollNaturalOnes);
  }
  // Whether a check of a skill never fails them (a perk that proves it: Trait.automaticChecks).
  static automatic(c: Pick<Creature, 'traits'> & Partial<Pick<Creature, 'state'>>, skill: string): boolean {
    if (skill === 'climbing' && c.state?.conditions.some(s =>
      ['wall_walker', 'levitating', 'mist_body'].includes(s.id))) { return true; }
    return (c.traits ?? []).some(t => Traits.of(t)?.automaticChecks?.includes(skill));
  }
  private static threshold(skill: string, difficulty: number, trained: boolean): number {
    return skill === 'mathematics' ? Math.max(trained ? 30 : 35, difficulty) : difficulty;
  }
  static total(catalog: ItemCatalog, c: Creature, skill: string, rests?: Attribute): number {
    return this.added(this.bonus(catalog, c, skill, rests));
  }
  // The quality a capability of the world's own rests on, where it says (Initially Assert restsOn(systems,
  // intelligence)).
  static rests(world: { relates(name: string): boolean; one(name: string, arg: string): string | undefined },
    capability: string): Attribute | undefined {
    return world.relates('restsOn') ? world.one('restsOn', capability) as Attribute | undefined : undefined;
  }
  // How it looks before it is tried, to the one who would try it.
  static odds(catalog: ItemCatalog, creatures: readonly Creature[], skill: string,
    at: { difficulty: number; rests?: Attribute; edge?: number }): Odds {
    const chance = this.has(catalog, creatures, skill, at);
    return chance >= 1 ? 'sure' : !chance ? 'beyond' : chance >= 0.65 ? 'likely' : chance >= 0.4 ? 'even' : 'unlikely';
  }
  // What whoever would make it must throw to come off: one or less, it cannot fail; past twenty, it cannot come off.
  static needed(catalog: ItemCatalog, creatures: readonly Creature[], skill: string,
    { difficulty, rests }: { difficulty: number; rests?: Attribute }): number {
    const c = this.maker(catalog, creatures, skill, { rests, difficulty });
    if (!c) { return Infinity; }
    if (this.automatic(c, skill)) { return 1; }
    const b = this.bonus(catalog, c, skill, rests);
    return this.thrownFor(skill, this.threshold(skill, difficulty, b.trained > 0) - this.added(b));
  }
  // A twenty always comes off in mathematics.
  private static thrownFor(skill: string, need: number): number { return skill === 'mathematics' ? Math.min(need, 20) : need; }
  // Its chance, of what must be thrown and an edge (see edged): none past twenty.
  private static chance(need: number, edge = 0): number {
    const once = Math.min(1, Math.max(0, (21 - need) / 20));
    return edge > 0 ? 1 - (1 - once) ** 2 : edge < 0 ? once ** 2 : once;
  }
  // The chance a check had as it was made, and the chance one has as things stand.
  static had(c: Check): number {
    return this.chance(this.thrownFor(c.skill, c.difficulty - (c.rolled - (c.die ?? 20))), c.edge);
  }
  static has(catalog: ItemCatalog, creatures: readonly Creature[], skill: string,
    { edge, ...at }: { difficulty: number; rests?: Attribute; edge?: number }): number {
    return this.chance(this.needed(catalog, creatures, skill, at), edge);
  }
  // The roll turns on who makes it and on what is tried (asking the goblins is not asking their chief). A test may
  // have it come out as it asks (forced: a natural twenty, or a one), whatever the odds: a test of a failed check had
  // been a search over seeds, pinned to the steps before it (Quittance's friction 7, QTC-07).
  static make(catalog: ItemCatalog, creatures: readonly Creature[],
    at: { skill: string; difficulty: string | number; seed: string; about?: string;
    forced?: 'pass' | 'fail'; rests?: Attribute; edge?: number }): CombatEvent[] {
    const skill = this.skill(at.skill);
    const raw = typeof at.difficulty === 'number' ? at.difficulty : this.difficulty(at.difficulty);
    const c = this.maker(catalog, creatures, skill, { rests: at.rests, difficulty: raw });
    const difficulty = this.threshold(skill, raw, !!c && PartyCapabilities.skilled(catalog, skill, c));
    if (!c) { return [{ type: 'check', turn: 0, actor: '', skill, rolled: 0, difficulty, success: false }]; }
    const b = this.bonus(catalog, c, skill, at.rests), add = this.added(b), parts = this.parts(b);
    if (at.forced) {
      const die = at.forced === 'pass' ? 20 : 1;
      return [{ type: 'check', turn: 0, actor: c.id, skill, rolled: die + add, die, difficulty,
        success: at.forced === 'pass', ...parts }];
    }
    if (this.automatic(c, skill)) {
      return [{ type: 'check', turn: 0, actor: c.id, skill, rolled: 20 + add, die: 20, difficulty,
        success: true, unrolled: true, proof: true, ...parts }];
    }
    const sure = 1 + add >= difficulty, beyond = 20 + add < difficulty;
    if (skill !== 'mathematics' && (sure || beyond)) {
      return [{ type: 'check', turn: 0, actor: c.id, skill, rolled: sure ? 1 + add : 20 + add, difficulty,
        success: sure, unrolled: true, ...parts }];
    }
    const key = [at.seed, 'check', skill, c.id, at.about ?? ''], first = this.thrown(c, key);
    // An edge (see edged): a second die from a stream of its own, the higher kept, or the lower.
    const second = at.edge ? this.thrown(c, [...key, 'edge']) : undefined;
    const die = second === undefined ? first : at.edge! > 0 ? Math.max(first, second) : Math.min(first, second);
    return [{ type: 'check', turn: 0, actor: c.id, skill, rolled: die + add, die, difficulty,
      success: die + add >= difficulty || (skill === 'mathematics' && die === 20), ...parts,
      ...second === undefined ? {} : { edge: Math.sign(at.edge!), dice: [first, second] } }];
  }
  // A natural 1 thrown again by one whose luck rerolls it (Modifiers.rerollNaturalOnes), from a stream of its own.
  private static thrown(c: Creature, [seed, domain, ...identity]: string[]): number {
    const key = [seed!, domain!, ...identity] as const;
    const thrown = new Expressions(RandomStreams.key(...key)).number('1d20');
    return thrown === 1 && this.lucky(c) ? new Expressions(RandomStreams.key(...key, 'again')).number('1d20') : thrown;
  }
  // What a difficulty of a module's own says of how its check is made, as the world keeps it (core.kyr): an edge
  // (above zero, the higher of two dice; below, the lower); and whether how far it was beaten is kept, as its margin.
  static edged(world: { measures(name: string): boolean; number(call: Call): number }, difficulty: string): number {
    return world.measures('edge') ? world.number(ModuleWriter.call('edge', difficulty)) : 0;
  }
  // How a check is made, as the world keeps it: by one member alone where it names one (their creature), on what it
  // rests, and with what edge.
  static framed(world: World, check: Call): { one?: string; rests?: Attribute; edge: number } {
    const by = EntityIndex.of(world.module.entities).byId.get(check.args[0]!);
    const one = by?.type === 'member' ? by.creatureId : undefined;
    const rests = this.rests(world, check.args[1]!);
    return { ...one ? { one } : {}, ...rests ? { rests } : {}, edge: this.edged(world, check.args[2]!) };
  }
  // How far a check beat its difficulty (below zero, how far it fell short), kept as the difficulty's margin where it
  // keeps one (keptMargin), before the act's changes are read, for their guards and its words to read: a strong
  // success, a failure by five or more (the SRD's).
  static margin(world: World, resolve: Call | undefined, events: readonly CombatEvent[]): World {
    const check = events.find((e): e is Check => e.type === 'check'), d = resolve?.args[2];
    if (resolve?.name !== 'check' || !check || !d || !world.relates('keptMargin')
      || !world.test(ModuleWriter.call('keptMargin', d))) { return world; }
    return world.apply([{ kind: 'set', call: ModuleWriter.call('margin', d),
      value: ModuleWriter.number(check.rolled - check.difficulty) }]);
  }
  // Whether a command that turns on a check came through it.
  static passed(events: CombatEvent[]): boolean {
    const check = events.find((e): e is Check => e.type === 'check');
    return !check || check.success;
  }
}
