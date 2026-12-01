import { RuleConstants } from '../ports/rule-constants';
import { Lasting } from '../rules/lasting';
import { Tended } from '../rules/tended';
import { Canon } from '../canon/canon';
import { Spellcasting } from '../rules/spellcasting';
import type { ItemCatalog } from '../item-catalog';
import { Fighting } from '../rules/fighting';
import { Creation } from '../rules/creation';
import { Content } from '../content';
import { FieldUse } from './field-use';
import type { CreatureStore } from '../creature-store';
import { Effects } from '../effects';
import { ModuleWriter, type Change, type Module, type ArenaAbility, World, Earned, EntityIndex } from 'kyr-lang';
import { Burden } from '../rules/burden';
import type { CampaignActor } from './definition';
import type { Creature } from '../creature';
import { PartyCapabilities, type Bearing } from './party-capabilities';
import { Advancement } from '../rules/advancement';
import { Perks, type PerkContext } from '../rules/perks';
import { Environment } from './environment';
import { LevelDrain } from '../rules/level-drain';
import { Conditions as ConditionSense } from '../ports/conditions';

type Entity = Module['entities'][number];
export interface Declared {
  has: Set<string>; measures: Set<string>; abilityIds: Set<string>; declared: ArenaAbility[]; field: ArenaAbility[];
  hostile: ArenaAbility[];
  capabilities: Entity[]; items: Entity[]; kinds: Entity[]; references: Map<string, string>; itemIds: Set<string>;
  callings: Map<string, string[]>; ancestries: Map<string, string[]>;
}
// What the module declares, with the world the projection reads what holds now from (see `set`).
interface Scope extends Declared { world: World; catalog: ItemCatalog; at?: PerkContext }
// The player's company read again only for where it has come (see project).
export interface Partly { actor: CampaignActor; moved: boolean; environment: boolean }
// A materialized planning view. CreatureStore remains authoritative for health and personal currency.
export class CreatureFacts {
  // Every relation or measure `project` writes.
  static readonly written = ['capable', 'memberOf', 'companion', 'awake', 'needsCare', 'ownedItem', 'wearing', 'proficient', 'canTrain',
    'treatable', 'relieves', 'canCast', 'able', 'dead', 'quantity', 'swappable', 'company', 'improvable', 'learnable',
    'brings', 'featOpen', 'skillOpen', 'temperament', 'fallen', 'slain', 'craft', 'levelOf', 'hasCalling', 'learned', 'levelDrained',
    'hasAncestry', 'earned'];
  static readonly crafts = ['wild', 'roads', 'mechanisms', 'shadows', 'healing', 'faith', 'learning', 'earth', 'arms',
    'water', 'stage', 'trade', 'court', 'margins'];
  // Every relation or measure a projection writes or reads besides the creatures (see Projection).
  static readonly reads = [...CreatureFacts.written, 'carried', 'capacity', 'peaceable', 'state', 'warning', 'onslaught',
    'flinch', 'granted', 'library'];
  // partly: the player's company where only where it has come is read again (see Projection): the surfaces it earns
  // there, where it has moved, and what it can do and who brings it, where its ground is other (its environment); of
  // all its facts nothing else reads where it stands. Its changes are those the whole would make, in their order.
  static project(world: World, actors: CampaignActor[], store: CreatureStore, partly?: Partly): World {
    const different = this.changes(world, actors, store, partly);
    return different.length ? world.apply(different) : world;
  }
  // What a save from an earlier build may hold otherwise, its projection since corrected: needing care had held of a
  // lit torch (PL-09). A save that differs only in these is brought up to date, not refused.
  // So too what everyone outside the company could wield, which is no longer said (Mission 21).
  // So too the surfaces a company has earned (Earned), which a save from before them never said.
  static readonly revised: ReadonlySet<string> = new Set(['needsCare', 'proficient', 'earned']);
  // A saved world's creature facts as the creatures project them: the same, or stale; anything else is refused.
  static saved(world: World, actors: CampaignActor[], store: CreatureStore): 'same' | 'stale' {
    const different = this.changes(world, actors, store);
    if (!different.length) { return 'same'; }
    if (different.every(c => this.revised.has(c.call.name))) { return 'stale'; }
    throw new Error('Inconsistent saved creature facts');
  }
  private static changes(world: World, actors: CampaignActor[], store: CreatureStore, partly?: Partly): Change[] {
    const scope = this.scope(world, store.catalog), changes: Change[] = [];
    for (const actor of actors) {
      const members = actor.members.map(id => store.peek(id)), environment = Environment.of(world, actor.id);
      const placed: Scope = { ...scope, ...environment ? { at: { environment } } : {} };
      const part = actor === partly?.actor ? [...partly.environment ? this.capabilities(actor, members, placed) : [],
        ...partly.moved ? this.earning(actor, members, scope) : []] : undefined;
      if (part) { changes.push(...part); continue; }
      changes.push(...this.group(actor, members, placed));
      if (scope.has.has('memberOf')) {
        for (const c of members) { changes.push(...this.member(c, actor.id, scope, !!actor.player)); }
      }
      // The player's company, the one who plays first: everyone else in it a companion.
      if (actor.player && scope.has.has('companion')) { changes.push(...this.companions(world, members, scope)); }
      if (scope.has.has('swappable')) { changes.push(...this.swaps(world, members, scope.references, scope.abilityIds)); }
      if (scope.has.has('learnable')) { changes.push(...this.lessons(world, members, scope.references)); }
      if (scope.has.has('featOpen')) { changes.push(...this.feats(world, members, scope.references)); }
      if (scope.has.has('skillOpen')) { changes.push(...this.schooling(world, members, scope)); }
      if (scope.has.has('temperament')) { changes.push(...this.temperament(world, actor.id, members, scope.catalog)); }
    }
    return changes.filter(c => c.kind === 'assert' ? !world.holds(World.key(c.call)) :
      c.kind === 'retract' ? world.holds(World.key(c.call)) :
        'value' in c && (c.value.kind === 'number' || c.value.kind === 'deem')
          && World.literal(c.value) !== world.number(c.call));
  }
  // A group of one species takes its species' temperament, unless the place has given it one; and a group the place
  // has given no words of its own (and whose meeting with the company it has not scripted in states) speaks in the
  // plain words of its temperament.
  private static temperament(world: World, group: string, members: Creature[], catalog: ItemCatalog): Change[] {
    // Of its kind as it is made: a starving rat "will not wait to be sure of you" (BP-04), a rat is wary.
    const kinds = new Set(members.map(c => catalog.temperament([c.raceId, ...c.variations ?? []].join('/'))));
    const kind = [...kinds][0] ? `temper_${[...kinds][0]!}` : undefined, words = this.words(world.module);
    const given = world.one('temperament', group);
    // One the place has made peaceable keeps the peace, whatever its kind would do; a tame kind is peaceable anyway.
    const peaceable = world.holds(World.key(ModuleWriter.call('peaceable', group))) && kind !== 'temper_tame';
    const own = kinds.size === 1 && kind && words.has(kind) && !peaceable;
    const temper = given ?? (own ? kind : undefined);
    if (!temper) { return []; }
    const scripted = world.related('state', group).length > 0;
    // Many by number, or by name: one great rat called "the rats under the corn-store" is spoken of as they are named
    // ("the rats … is here … stands its ground": M19-149).
    const many = members.length > 1
      || this.plural(EntityIndex.of(world.module.entities).byId.get(group)?.name ?? '');
    // One who is of a people is someone, not something: not "it stands its ground" (a robbers' captain).
    const person = !many && members.some(c => !!Canon.ancestries[c.raceId]);
    const said = scripted ? [] : (['warning', 'onslaught', 'flinch', 'withdraw', 'sign'] as const).flatMap(name => {
      // The shared words live in whichever installation joined the inhabitants rules first. A band of more than one
      // is spoken of as many ("the wolves come at you"), where the words differ.
      const plain = `${temper.replace(/^temper_/, 'temper_words_')}_${name}`;
      const entity = (many ? words.get(`${plain}_many`) : person ? words.get(`${plain}_person`) : undefined)
        ?? words.get(plain);
      return world.related(name, group).length || !entity ? [] : [ModuleWriter.call(name, group, entity)];
    });
    return [...given ? [] : [ModuleWriter.call('temperament', group, temper)], ...said]
      .map(call => ({ kind: 'assert' as const, call }));
  }
  // A name whose head word, before any preposition, is plural ("the rats under the corn-store", "the hounds", "the
  // barrow-dead").
  static plural(name: string): boolean {
    const head = name.toLowerCase().split(/\s+(?:under|in|of|at|from|by|on|beneath|behind|near)\s+/)[0]!
      .split(/\s+/).at(-1)?.split('-').at(-1) ?? '';
    return /[^su]s$/.test(head) || ['men', 'folk', 'people', 'mice', 'geese', 'children', 'dead'].includes(head);
  }
  // The temperaments a module declares, and the plain words of each, by their unprefixed ids.
  private static readonly worded = new WeakMap<Module, Map<string, string>>();
  static words(module: Module): Map<string, string> {
    let words = this.worded.get(module);
    if (!words) {
      words = new Map();
      for (const e of module.entities) {
        const plain = e.id.replace(/^.*__/, '');
        if (e.type === 'temperament' && e.id === plain) { words.set(e.id, e.id); }
        if (plain.startsWith('temper_words_') && !words.has(plain)) { words.set(plain, e.id); }
      }
      this.worded.set(module, words);
    }
    return words;
  }
  // What the world declares that the projection writes about: which relations it has, and its capabilities,
  // items, item kinds, member bindings and abilities. Read once for a module while its lists are as long as they were
  // (a frontier adds to them).
  private static readonly declarations = new WeakMap<Module, { lengths: string; declared: Declared }>();
  static declared(module: Module): Declared {
    const { entities, relations, measures } = module, lengths = `${entities.length}:${relations.length}:${measures.length}`;
    const kept = this.declarations.get(module);
    if (kept?.lengths === lengths) { return kept.declared; }
    const abilityIds = new Set(entities.filter(e => e.type === 'ability').map(e => e.id));
    const declared = Content.abilities.filter(a => abilityIds.has(a.id)), items = entities.filter(e => e.type === 'item');
    const made = { has: new Set(relations.map(r => r.name)), measures: new Set(measures.map(m => m.name)),
      abilityIds, declared, field: declared.filter(a => FieldUse.safe(a.id)),
      hostile: declared.filter(a => FieldUse.hostile(a.id) || FieldUse.carries(a.id) || FieldUse.looses(a.id)),
      capabilities: entities.filter(e => e.type === 'capability'), items, itemIds: new Set(items.map(e => e.id)),
      kinds: entities.filter(e => e.type === 'itemkind'),
      // Each calling by its class, under every id an installation gave it (canon__calling_mage,
      // plongman__calling_mage): a world of many modules has one of each module's, and a module's rules ask for its own
      // (the Imbar author's calling-portability audit: only the last installed had been given, so every module's voices
      // but one were silent).
      callings: CreatureFacts.callings(entities, 'callingkind', 'calling'),
      ancestries: CreatureFacts.callings(entities, 'ancestrykind', 'ancestry'),
      references: new Map(entities.filter(e => e.creatureId).map(e => [e.creatureId!, e.id])) };
    this.declarations.set(module, { lengths, declared: made });
    return made;
  }
  private static scope(world: World, catalog: ItemCatalog): Scope {
    return { ...this.declared(world.module), world, catalog }; }
  // What the company as a whole can do and is: its skills, who brings each, whether it can act, and its coin.
  private static group(actor: CampaignActor, members: Creature[], scope: Scope): Change[] {
    const changes: Change[] = this.capabilities(actor, members, scope), { has, references } = scope;
    for (const c of has.has('improvable') ? members : []) {
      const open = c.state.hp > 0 && (c.state.advances?.qualities ?? 0) > 0;
      changes.push({ kind: open ? 'assert' : 'retract', call: ModuleWriter.call('improvable', references.get(c.id)!) });
    }
    if (has.has('company')) {
      changes.push({ kind: actor.player ? 'assert' : 'retract', call: ModuleWriter.call('company', actor.id) });
    }
    // The kinds of work the company's people have done, for those who do the same work to know them by.
    const done = this.done(members);
    if (has.has('craft') && actor.player) {
      for (const kind of CreatureFacts.crafts) {
        changes.push({ kind: done.has(kind) ? 'assert' : 'retract', call: ModuleWriter.call('craft', actor.id, `craft_${kind}`) });
      }
    }
    changes.push(...this.earning(actor, members, scope));
    const alive = members.some(c => c.state.hp > 0);
    const able = members.some(c => c.state.hp > 0 && !c.state.conditions.some(s => Effects.skips(s.id)));
    for (const [name, active] of [['able', able], ['dead', !alive]] as const) {
      changes.push({ kind: active ? 'assert' : 'retract', call: ModuleWriter.call(name, actor.id) });
    }
    changes.push({ kind: 'set', call: ModuleWriter.call('quantity', actor.id, 'gold'),
      value: ModuleWriter.number(members.reduce((sum, c) => sum + c.state.gold, 0)) });
    return changes;
  }
  // Its skills, and who of it brings each: what it carries and is, on the ground it stands on (at).
  private static capabilities(actor: CampaignActor, members: Creature[], scope: Scope): Change[] {
    const changes: Change[] = [], { has, capabilities, references, at, world, catalog } = scope;
    // What each member brings, read once for all the capabilities (OR-5000), and only where one is asked.
    const bearings: [Creature, Bearing][] = capabilities.length && (has.has('capable') || has.has('brings'))
      ? members.map(c => [c, PartyCapabilities.bearing(catalog, c)]) : [];
    if (has.has('capable')) {
      // What it carries, or what it has been granted for a while (see core.kyr's granted).
      const granted = has.has('granted') ? new Set(world.related('granted').filter(r => r.args[0] === actor.id)
        .map(r => r.args[1]!)) : new Set<string>();
      for (const capability of capabilities) {
        const held = PartyCapabilities.hasBy(catalog, capability.id, bearings, at) || granted.has(capability.id);
        changes.push({ kind: held ? 'assert' : 'retract', call: ModuleWriter.call('capable', actor.id, capability.id) });
      }
    }
    for (const c of has.has('brings') ? bearings : []) {
      for (const capability of capabilities) {
        changes.push({ kind: PartyCapabilities.bringsBy(catalog, capability.id, c, at) ? 'assert' : 'retract',
          call: ModuleWriter.call('brings', references.get(c[0].id)!, capability.id) });
      }
    }
    return changes;
  }
  private static done(members: Creature[]): Set<unknown> {
    return new Set(members.map(c => c.backgroundId && Canon.backgrounds[c.backgroundId]?.kind).filter(Boolean)); }
  // The surfaces the player's company has earned (Earned): asserted once earned, never retracted.
  private static earning(actor: CampaignActor, members: Creature[], { has, world }: Scope): Change[] {
    if (!has.has('earned') || !actor.player) { return []; }
    const mapped = members.some(c => (c.state.inventory ?? []).some(i => Earned.maps.has(i.definition)));
    const level = Math.max(0, ...members.map(c => c.base.level)), perks = members.flatMap(c => c.traits ?? []);
    return Earned.now(world, actor.id, { learning: this.done(members).has('learning'), mapped, level, perks })
      .map(s => ({ kind: 'assert' as const, call: ModuleWriter.call('earned', actor.id, s) }));
  }
  // Who of the player's company is a companion: everyone but the one who plays (the first); one who has left is not.
  private static companions(world: World, members: Creature[], scope: Scope): Change[] {
    const refs = members.map(c => scope.references.get(c.id)).filter((r): r is string => !!r);
    return [...refs.map((ref, i) => ({ kind: i ? 'assert' as const : 'retract' as const,
      call: ModuleWriter.call('companion', ref) })),
    ...world.related('companion').filter(r => !refs.includes(r.args[0]!))
      .map(r => ({ kind: 'retract' as const, call: ModuleWriter.call('companion', r.args[0]!) }))];
  }
  // One companion: whose they are, whether awake or hurt, what they own and wear and can wield, and what they could
  // be taught, could treat, and could cast now.
  private static member(c: Creature, actor: string, scope: Scope, company: boolean): Change[] {
    const { has, kinds, references } = scope, changes: Change[] = [];
    const reference = references.get(c.id);
    if (!reference) { throw new Error(`Missing canonical member binding for ${c.id}`); }
    const ready = c.state.hp > 0 && !c.state.conditions.some(s => Effects.skips(s.id));
    changes.push({ kind: 'assert', call: ModuleWriter.call('memberOf', reference, actor) });
    changes.push({ kind: ready ? 'assert' : 'retract', call: ModuleWriter.call('awake', reference) });
    if (scope.measures.has('levelOf')) {
      changes.push({ kind: 'set', call: ModuleWriter.call('levelOf', reference), value: ModuleWriter.number(c.base.level) });
    }
    // Hurt, or under something that does not help them: a torch's light is no wound (Odo had bound "the hurt" of a
    // company with nothing wrong but a lit torch: M21's playability list, PL-09).
    const ailing = c.state.hp < c.base.maxHp || c.state.conditions.some(k => !ConditionSense.helps(k.id));
    if (has.has('needsCare')) { changes.push({ kind: ailing ? 'assert' : 'retract', call: ModuleWriter.call('needsCare', reference) }); }
    if (has.has('fallen')) { changes.push({ kind: c.state.hp === 0 ? 'assert' : 'retract', call: ModuleWriter.call('fallen', reference) }); }
    if (has.has('levelDrained')) {
      changes.push({ kind: LevelDrain.levels(c.state.conditions) ? 'assert' : 'retract',
        call: ModuleWriter.call('levelDrained', reference) });
    }
    if (has.has('slain')) {
      const slain = c.state.hp === 0 && c.state.conditions.some(s => s.id === 'slain');
      changes.push({ kind: slain ? 'assert' : 'retract', call: ModuleWriter.call('slain', reference) });
    }
    // What a member owns and wears; the kinds they can use; what they could be taught; what they could treat, and
    // cast now. Each is written as the whole set: what holds now, and the end of what held and no longer does.
    if (has.has('ownedItem')) {
      const mine = (c.state.inventory ?? []).filter(i => scope.itemIds.has(i.id));
      changes.push(...this.set(scope, 'ownedItem', reference, mine.map(i => i.id)),
        ...has.has('wearing') ? this.set(scope, 'wearing', reference, mine.filter(i => i.equipped).map(i => i.id)) : []);
    }
    // What a member could wield, for the company alone, which equips what it carries (belongings.kyr's equip_item, the
    // only reader): said of everyone, it had been three facts in four of a world (construction.md §6).
    if (has.has('proficient')) {
      changes.push(...this.set(scope, 'proficient', reference, company
        ? kinds.filter(k => Creation.canEquip(scope.catalog, c.classId, k.id)).map(k => k.id) : []));
    }
    const learned = [...c.base.abilities, ...c.state.learnedAbilities];
    if (has.has('canTrain')) {
      // A spell only by one who casts spells of its tradition: a ranger is not taught a wizard's bolt.
      const tradition = Advancement.specialist(c)?.spellAccess?.tradition;
      changes.push(...this.set(scope, 'canTrain', reference, ready && c.state.experience >= 20
        ? scope.declared.filter(a => !learned.includes(a.id) && (!a.spell || a.spell.tradition === tradition))
          .map(a => a.id) : []));
    }
    for (const item of c.state.inventory ?? []) { scope.catalog.get(item.definition); }
    changes.push(...this.burden(scope, reference, c));
    changes.push(...this.calling(c, reference, scope, learned));
    const known = new Set([...learned, ...Object.keys(scope.catalog.abilities(c))]);
    const useful = scope.field.filter(a => CreatureFacts.helps(a, c) && !Tended.blocks(a, c));
    if (has.has('relieves')) {
      changes.push(...this.set(scope, 'relieves', reference, this.relievers(scope)
        .filter(r => !r.remedy || this.helps(r.remedy, c)).map(r => r.id)));
    }
    // Orsino's gate outside combat too: a spell or levelled skill above ⌈level / 2⌉ cannot be used yet.
    // And, for the company alone, a spell it could cast at a band outside a fight (CF-03: FieldUse.cast).
    const usable = (company ? [...scope.field, ...scope.hostile] : scope.field)
      .filter(a => ready && known.has(a.id) && Spellcasting.affordable(c.state, a)
      && (a.spell?.level ?? a.level ?? 0) <= Fighting.maxSpellLevel(LevelDrain.level(c)));
    // Each only where the world declares it (care's: a world of the shared rules' kernel alone has neither, BX-02).
    if (has.has('treatable')) { changes.push(...this.set(scope, 'treatable', reference, useful.map(a => a.id))); }
    if (has.has('canCast')) { changes.push(...this.set(scope, 'canCast', reference, usable.map(a => a.id))); }
    return changes;
  }
  // What a member carries against what they can (see Burden).
  private static burden(scope: Scope, reference: string, c: Creature): Change[] {
    if (!scope.measures.has('carried')) { return []; }
    return [{ kind: 'set', call: ModuleWriter.call('carried', reference),
      value: ModuleWriter.number(Burden.load(scope.catalog, c)) },
    { kind: 'set', call: ModuleWriter.call('capacity', reference),
      value: ModuleWriter.number(Burden.capacity(scope.catalog, c)) }];
  }
  // Each calling (or ancestry) by its class (or race), under every id an installation gave it.
  private static callings(entities: Entity[], type: string, prefix: string): Map<string, string[]> {
    const out = new Map<string, string[]>(), named = new RegExp(`^.*__${prefix}_|^${prefix}_`);
    for (const e of entities.filter(x => x.type === type)) {
      const id = e.id.replace(named, '');
      out.set(id, [...out.get(id) ?? [], e.id]);
    }
    return out;
  }
  // A member's calling, and what they have learned of the abilities the world names (the Book of Faces' BOF-13).
  private static calling(c: Creature, reference: string, scope: Scope, learned: string[]): Change[] {
    const callings = (c.classId && scope.callings.get(c.classId)) || [];
    const ancestries = scope.ancestries.get(c.raceId) ?? [];
    // And their people, for whoever would notice (an elf met by an elf: Mission 20's second round, B §6).
    return [...scope.has.has('hasCalling') ? this.set(scope, 'hasCalling', reference, callings) : [],
      ...scope.has.has('hasAncestry') ? this.set(scope, 'hasAncestry', reference, ancestries) : [],
      ...scope.has.has('learned') ? this.set(scope, 'learned', reference, learned.filter(id => scope.abilityIds.has(id)))
        : []];
  }
  // Whether an ability would do anything for someone: heal a hurt, lift something they have, or lay on something
  // they have not, or renew it once half of it is spent (a lantern topped up before going down).
  // What would do them good: for the dead, only a raising (a healing does not mend the dead); for the living, a
  // healing where they are hurt, a cleansing of what they carry, a ward they have not got.
  static helps(a: ArenaAbility, c: Creature): boolean {
    if (c.state.conditions.some(s => s.id === RuleConstants.combat.ids.slain)) { return a.effects.some(e => e.kind === 'revive'); }
    return a.effects.some(e => (e.kind === 'heal' && c.state.hp < c.base.maxHp)
      || (e.kind === 'remove' && c.state.conditions.some(s => s.id === e.status))
      || (e.kind === 'apply' && !c.state.conditions.some(s => s.id === e.status && s.remaining * 2 > Lasting.at(e.duration, Lasting.nominal))));
  }
  // A kind of thing used up on someone relieves them if it would help them; one that is no remedy (it does what it
  // does, whoever takes it) always does, but one aimed at a foe (a flask of fire to throw) is for a fight, not for one
  // of the company. Kept by the kind's use as well as its id (see ItemCatalog.use).
  // The kinds that relieve anyone, in the kinds' order, each with the remedy it gives where only some it helps: found
  // once for a projection, not for each member over every kind (the lead's profile of 27 November: a member's facts had
  // been most of a world's first projection).
  private static readonly relieving = new WeakMap<Scope, { id: string; remedy?: ArenaAbility }[]>();
  private static relievers(scope: Scope): { id: string; remedy?: ArenaAbility }[] {
    const kept = this.relieving.get(scope);
    if (kept) { return kept; }
    const found = scope.kinds.flatMap(k => {
      const ability = this.relief(scope.catalog, k.id);
      if (!ability) { return []; }
      return [{ id: k.id, ...this.remedy(ability) ? { remedy: ability } : {} }];
    });
    this.relieving.set(scope, found);
    return found;
  }
  // What a kind of thing does used up on one of the company, where it is for them and not for a foe.
  static relief(catalog: ItemCatalog, kind: string): ArenaAbility | undefined {
    const a = catalog.use(kind); return a && !a.effects.every(e => /enem/.test(e.target)) ? a : undefined; }
  // One that relieves only those it would help (see helps), not whoever takes it.
  static remedy(a: ArenaAbility): boolean { return a.effects.some(e => ['heal', 'remove', 'apply'].includes(e.kind)); }
  // The relations the projection writes from a member to many things: item first for what a member owns or wears,
  // the member first for the rest.
  static readonly sets: Record<string, 0 | 1> = { ownedItem: 1, wearing: 1, proficient: 0, canTrain: 0, treatable: 0,
    relieves: 0, canCast: 0, hasCalling: 0, learned: 0, hasAncestry: 0 };
  private static set(scope: Scope, name: string, reference: string, now: string[]): Change[] {
    const want = new Set(now), item = this.sets[name]!;
    // What holds now of this member, read by the member's place among the relation's arguments.
    const held = item ? scope.world.relatedTo(name, reference) : scope.world.related(name, reference);
    return [...[...want].map(x => ({ kind: 'assert' as const, call: this.pair(name, reference, x) })),
      ...[...new Set(held.map(r => r.args[1 - item]!))].filter(x => !want.has(x))
        .map(x => ({ kind: 'retract' as const, call: this.pair(name, reference, x) }))];
  }
  private static pair(name: string, reference: string, other: string) {
    return this.sets[name] ? ModuleWriter.call(name, other, reference) : ModuleWriter.call(name, reference, other);
  }
  // The spells each caster could prepare in place of one it has prepared: a known spell, castable at its level,
  // of the slot's level or lower. Written as the whole set, so a swap no longer possible is retracted.
  private static swaps(world: World, members: Creature[], references: Map<string, string>,
    abilities: Set<string>): Change[] {
    const refs = new Set(members.map(c => references.get(c.id)!)), desired = new Map<string, string[]>();
    for (const c of members) {
      const reference = references.get(c.id)!;
      const known = Spellcasting.known(c).filter(id => abilities.has(id)
        && Spellcasting.levelOf(id) <= Fighting.maxSpellLevel(c.base.level));
      (c.state.prepared ?? []).forEach((slots, i) => {
        for (const outgoing of new Set(slots)) {
          for (const incoming of known.filter(id => id !== outgoing && Spellcasting.levelOf(id) <= i + 1)) {
            const args = [reference, `circle_${i + 1}`, outgoing, incoming];
            desired.set(args.join('|'), args);
          }
        }
      });
    }
    const present = [...refs].flatMap(ref => world.related('swappable', ref));
    return [...present.filter(r => !desired.has(r.args.join('|')))
      .map(r => ({ kind: 'retract' as const, call: ModuleWriter.call('swappable', ...r.args) })),
    ...[...desired.values()].map(args => ({ kind: 'assert' as const, call: ModuleWriter.call('swappable', ...args) }))];
  }
  // The spells each caster with a level's spell to spend may learn, written as the whole set.
  private static lessons(world: World, members: Creature[], references: Map<string, string>): Change[] {
    return this.choices(world, 'learnable', members.map(c => [references.get(c.id)!, Advancement.learnable(c)]));
  }
  // The feats each companion with one to take may choose.
  private static feats(world: World, members: Creature[], references: Map<string, string>): Change[] {
    return this.choices(world, 'featOpen', members.map(c => [references.get(c.id)!, Advancement.feats(c)]));
  }
  // The skills each companion with a development to spend could take up, of those the world names.
  private static schooling(world: World, members: Creature[], scope: Scope): Change[] {
    const named = new Set(scope.capabilities.map(e => e.id));
    return this.choices(world, 'skillOpen', members.map(c => [scope.references.get(c.id)!,
      Advancement.teachable(scope.catalog, c).filter(id => named.has(id))]));
  }
  // The skills a member could take up, as schooling reads them (for Redeclared, which may not read the rules itself).
  static teachable(catalog: ItemCatalog, c: Creature): string[] { return Advancement.teachable(catalog, c); }
  private static choices(world: World, relation: string, open: [string, string[]][]): Change[] {
    const refs = new Set(open.map(([ref]) => ref));
    const desired = new Set(open.flatMap(([ref, ids]) => ids.map(id => `${ref}|${id}`)));
    const present = [...refs].flatMap(ref => world.related(relation, ref));
    return [...present.filter(r => !desired.has(r.args.join('|')))
      .map(r => ({ kind: 'retract' as const, call: ModuleWriter.call(relation, ...r.args) })),
    ...[...desired].map(key => ({ kind: 'assert' as const, call: ModuleWriter.call(relation, ...key.split('|')) }))];
  }
  static initialize(world: World, actors: CampaignActor[], store: CreatureStore) {
    for (const actor of actors) {
      const lease = store.acquire(actor.members);
      try {
        const amount = world.number(ModuleWriter.call('quantity', actor.id, 'gold'));
        lease.creatures[0]!.state.gold += amount;
        lease.commit(lease.creatures);
      } finally { lease.release(); }
    }
  }
  // Only the actors whose gold the world has written are read (a rule's firing writes none, most often).
  static commitMoney(before: World, after: World, actors: CampaignActor[], store: CreatureStore) {
    const written = new Set(after.differing(before, ['quantity']).filter(c => c.args[1] === 'gold').map(c => c.args[0]));
    if (!written.size) { return; }
    const changed = actors.filter(actor => written.has(actor.id)).map(actor => ({ actor,
      delta: after.number(ModuleWriter.call('quantity', actor.id, 'gold'))
        - before.number(ModuleWriter.call('quantity', actor.id, 'gold')),
    })).filter(change => change.delta !== 0);
    if (!changed.length) { return; }
    const lease = store.acquire(changed.flatMap(c => c.actor.members));
    try {
      for (const { actor, delta } of changed) {
        const members = actor.members.map(id => lease.creatures.find(c => c.id === id)!);
        // More gold from every source for a company with a perk for it (a thieves' guild's).
        if (delta > 0) { members[0]!.state.gold += Math.floor(delta * Perks.bonus(members[0]!.traits, 'goldMultiplier')); }
        else {
          let remaining = -delta;
          for (const c of members) {
            const amount = Math.min(c.state.gold, remaining);
            c.state.gold -= amount; remaining -= amount;
          }
          if (remaining) { throw new Error('Insufficient canonical currency'); }
        }
      }
      lease.commit(lease.creatures);
    } finally { lease.release(); }
  }
}
