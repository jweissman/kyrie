import { SpellMemory } from '../rules/spell-memory';
import { SpellModes } from '../rules/spell-modes';
import { Abilities } from '../ports/abilities';
import { RuleConstants } from '../ports/rule-constants';
import type { Recovery } from '../rules/daily-uses';
import { Traits } from '../ports/traits';
import { ModifierSet } from '../rules/modifiers';
import { Tended } from '../rules/tended';
import { Advancement } from '../rules/advancement';
import { LevelDrain } from '../rules/level-drain';
import type { CampaignActor } from './definition';
import { ModuleWriter, type World, type ArenaAbility } from 'kyr-lang';
import { Content } from '../content';
import { EffectShadows } from '../ports/effects';
import { WeaponMagic } from '../rules/weapon-magic';
import { Spellcasting } from '../rules/spellcasting';
import { CombatProjection } from '../combat-projection';
import { Effects } from '../effects';
import { Fighting } from '../rules/fighting';
import { AbilityUse } from '../ability-use';
import { AbilityIndex } from '../rules/ability-index';
import { Expressions } from '../rules/expressions';
import { OutsideFight } from '../rules/outside-fight';
import { RandomStreams } from '../rules/random-streams';
import { QuietWatches } from './quiet-watches';
import { Exposure } from './exposure';
import type { CreatureStore } from '../creature-store';
import { EachCreature } from '../each-creature';
import { DeclaredChoices } from './declared-choices';
import type { Battle } from '../battle';
import type { CombatEvent, Fighter } from '../model';
import type { Attribute, Creature } from '../creature';
import type { CompanyWords } from '../rules/trait-perks';

export class FieldUse {
  // Experience for a won encounter, the SRD's (OR-8123): what its creatures are worth to a company of the level of
  // those who took part (Advancement.encounter, by each one's challenge), shared among them; or its authored value for
  // each, where that is more. Half of Orsino's reward each (what its creatures are worth, ten for each of them, and
  // 25) had given about a tenth of it: the race rats 22, so that a second level, at 1,000, came after some eleven
  // outings and no perk was chosen in a first hour (the open-ended playthrough of 8 December). Before that it had been
  // the whole of Orsino's reward shared, and a lone character reached the fifth level in one ruin (PT-02, PT-03).
  static award(store: CreatureStore, party: string[], world: World,
    result: { opponent: string; members: string[]; events: CombatEvent[]; part?: number }) {
    const authored = world.module.measures.some(m => m.name === 'encounterXp')
      ? world.number(ModuleWriter.call('encounterXp', result.opponent)) : 0;
    const fought = this.fought(store, party, result.events);
    const level = fought.reduce((sum, id) => sum + store.get(id).base.level, 0) / Math.max(1, fought.length);
    const won = result.members.reduce(
      (sum, id) => sum + Advancement.encounter(Advancement.challenge(store.catalog, store.get(id)), level), 0);
    const each = Math.floor(won * (result.part ?? 1) / Math.max(1, fought.length));
    this.grant(store, fought, Math.max(authored, each), result.events);
  }
  // The company's own doubles beaten in a glass: half of what beating their like is worth, since nobody can fall by it.
  // It had been worth nothing, and "was anything won by it?" was asked of the best scene of the game (returner-v3-3,
  // P176; OR-12265).
  static doubled(store: CreatureStore, party: string[], world: World,
    { battle: { doubles, upright }, events }: { battle: Battle; events: CombatEvent[] }) {
    const members = [...doubles ?? []].flatMap(([double, whose]) => upright.has(double) ? [whose] : []);
    this.award(store, party, world, { opponent: '', members, events, part: 0.5 });
  }
  // Whoever took part in it and lives, down at its end or not (the SRD's; OR-13018): the one who stood in front and
  // fell had learnt nothing of it, and those behind them everything. The dead learn nothing, nor does whoever was down
  // before it began and took no turn in it.
  private static fought(store: CreatureStore, party: string[], events: readonly CombatEvent[]): string[] {
    const turns = new Set(events.flatMap(e => e.type === 'initiative' ? e.order.map(o => o.id) : []));
    return party.filter(id => {
      const { hp, conditions } = store.get(id).state;
      return hp > 0 || (turns.has(id) && !conditions.some(s => s.id === RuleConstants.combat.ids.slain));
    });
  }
  // Living members whose experience has reached their next level gain it (Advancement.train).
  static train(store: CreatureStore, members: string[], seed: string): CombatEvent[] {
    const events: CombatEvent[] = [];
    const lease = store.acquire(members.filter(id => store.get(id).state.hp > 0));
    try {
      for (const c of lease.creatures) { events.push(...Advancement.train(c, seed)); }
      lease.commit(lease.creatures, { advancement: true });
    } finally { lease.release(); }
    return events;
  }
  // A companion raised from the dead (Orsino's Raise Dead, at a shrine): back with its share of their health, and
  // whatever killed them gone.
  static raise(store: CreatureStore, id: string): CombatEvent[] {
    const lease = store.acquire([id]);
    try {
      const c = lease.creatures[0]!;
      // One already up and not dead needs no raising; one left "slain" with breath in them (raised in a fight before
      // a raising lifted death: the review's A4) is raised whole.
      const dead = c.state.conditions.some(s => s.id === RuleConstants.combat.ids.slain);
      if (c.state.hp > 0 && !dead) { return []; }
      const revive = Content.abilities.find(a => a.id === RuleConstants.combat.ids.raising)?.effects.find(e => e.kind === 'revive');
      const percent = revive && 'percent' in revive ? Math.min(revive.percent ?? 50, 100) : 50;
      c.state.hp = Math.max(c.state.hp, 1, Math.floor(percent / 100 * c.base.maxHp));
      c.state.conditions = c.state.conditions.filter(s => WeaponMagic.carried(s, c));
      lease.commit([c]);
      return [{ type: 'revive', turn: 0, actor: id, target: id, detail: 'returned to life', amount: c.state.hp }];
    } finally { lease.release(); }
  }
  // A companion drained of levels restored at a temple: what the restoration spell does (Remove drained), done by the
  // shrine's priest, whatever the companion could cast: every level taken comes back (see LevelDrain).
  static restore(store: CreatureStore, id: string): CombatEvent[] {
    const lease = store.acquire([id]);
    try {
      const c = lease.creatures[0]!, lifted = c.state.conditions.filter(s => LevelDrain.drains(s.id));
      if (!lifted.length) { return []; }
      c.state.conditions = c.state.conditions.filter(s => !lifted.includes(s));
      lease.commit([c]);
      return lifted.map(s => ({ type: 'remove' as const, turn: 0, actor: id, target: id, detail: s.id }));
    } finally { lease.release(); }
  }
  // Orsino's system shock: at a rest, each who has fallen and not died rolls a d20 and their Constitution against 10.
  // Who makes it comes round with 1 HP; who does not has died where they fell, and only a raising brings them back.
  // It needs someone still on their feet to tend them: a company that has fallen to the last is lost. (Orsino's code
  // adds the Constitution to the difficulty; its own message, as here, adds it to the roll.)
  // steadied: whoever had their wounds bound where they lay (care.kyr's bind_wounds): they come round, unrolled.
  static shock(store: CreatureStore, members: string[], seed: string,
    steadied: ReadonlySet<string> = new Set()): CombatEvent[] {
    const events: CombatEvent[] = [];
    if (!members.some(id => store.get(id).state.hp > 0)) { return events; }
    const lease = store.acquire(members.filter(id => store.get(id).state.hp === 0
      && !store.get(id).state.conditions.some(s => s.id === RuleConstants.combat.ids.slain)));
    try {
      for (const c of lease.creatures) {
        if (steadied.has(c.id)) {
          c.state.hp = 1;
          events.push({ type: 'revive', turn: 0, actor: c.id, target: c.id, detail: 'comes round', amount: 1 });
          continue;
        }
        const die = new Expressions(RandomStreams.key(seed, 'shock', c.id)).number('1d20');
        const modifier = Fighting.statMod(c.base.constitution);
        const success = die + modifier >= RuleConstants.combat.systemShock;
        events.push({ type: 'save', turn: 0, actor: c.id, target: c.id, rolled: die + modifier, difficulty: RuleConstants.combat.systemShock, success,
          die, stat: 'constitution', modifier, kind: 'system shock' });
        if (success) { c.state.hp = 1; } else { c.state.conditions.push({ id: RuleConstants.combat.ids.slain, remaining: 1, clock: 'until-removed' }); }
        events.push(success ? { type: 'revive', turn: 0, actor: c.id, target: c.id, detail: 'comes round', amount: 1 }
          : { type: 'status', turn: 0, actor: c.id, target: c.id, detail: RuleConstants.combat.ids.slain,
            clock: 'until-removed' });
      }
      lease.commit(lease.creatures);
    } finally { lease.release(); }
    return events;
  }
  static grant(store: CreatureStore, party: string[], amount: number, events: CombatEvent[]) {
    if (amount <= 0) { return; }
    const lease = store.acquire(this.fought(store, party, events));
    try {
      for (const c of lease.creatures) {
        const gained = this.learned(c, amount);
        c.state.experience += gained;
        // The level it earns is told from the command's delta (BodyConsequences: level-ready, OR-10210), as it is
        // earned, and when it is taken (impatient-presser-v3-1, P96-P125, OR-10183).
        events.push({ type: 'gain', turn: 0, actor: c.id, target: c.id, detail: 'experience', amount: gained });
      }
      lease.commit(lease.creatures);
    } finally { lease.release(); }
  }
  // Experience as one learns it: multiplied by what their traits say of their learning (Orsino's xpMultiplier: a
  // human's Fast Learner, a tenth more), rounded as Orsino's reward rounds it.
  static learned(c: Pick<Creature, 'traits'>, amount: number): number {
    const multiplier = ModifierSet.sum((c.traits ?? []).map(t => Traits.of(t)?.modifiers ?? {})).xpMultiplier ?? 1;
    return Math.round(amount * multiplier);
  }
  // World-time conditions run down a watch. A company's own flames (a torch, a lantern, a candle; not a conjured
  // light, which runs its course) burn only while they are wanted: where the company is is unlit, and it is not
  // asleep, nor sitting out the hours until light or dark (asleep, here: see WatchLoop). A lantern is put out to sleep,
  // and to wait out a night, and in the day, or in a lit room.
  static advance(store: CreatureStore, elapsed: number, events: CombatEvent[],
    scene?: { world: World; actors: CampaignActor[]; player?: string; asleep?: boolean; seed?: string }) {
    if (store.loose.size) { store.loose.advance(); }
    const timed = this.timed(store);
    if (!timed.length) { return false; }
    const place = scene?.player ? scene.world.one('at', scene.player) : undefined;
    const company = scene?.actors.find(a => a.id === scene.player)?.members ?? [];
    const dark = !!scene && this.wanted(scene.world, scene.player, scene.asleep);
    const held = { company, dark };
    // A watch in which nothing would tick (every condition on the clock a flame held unlit, none run out) leaves every
    // record as it was: none is leased, run down and written back, and nothing is projected again for it (OR-721: the
    // warrior's torch, held through every daylit watch of every journey, had cost a lease and a commit of her record
    // each watch, and a Projection asked again, for no change).
    if (!QuietWatches.afresh && !timed.some(c => c.state.spellHistory || c.state.conditions.some(s => this.ticks(s)
      && (s.remaining <= 0 || !this.held(held, { id: c.id, hp: c.state.hp }, s.id))))) { return false; }
    const lease = store.acquire(timed.map(c => c.id));
    try {
      const fighters = lease.creatures.map(c => CombatProjection.fighter(lease.catalog, c, 'fighters'));
      const visible = scene?.actors.filter(a => a.id === scene.player || (place
        && scene.world.test(ModuleWriter.call('at', a.id, place)))).flatMap(a => a.members);
      for (const target of fighters) {
        const start = events.length;
        // With a fight's dice and what lapses (a countdown's blast) as in a fight, outside one: a tick of dice had
        // thrown, and a death save had been skipped (the architecture review's A23).
        // Keep exact rounds between fights until a watch actually passes. A watch spends a hundred rounds. What had
        // waited for its holder's turn in a fight waits for no watch: a sword's magic lasted a watch over (OR-13495).
        for (const s of target.statuses) {
          if (s.clock || !this.ticks(s)) { continue; }
          s.clock = 'world-time'; s.remaining = Math.ceil(s.remaining / 100); delete s.waits;
        }
        SpellMemory.advance(target);
        Effects.advance(target, 'world-time', { fighters, turn: elapsed, events, field: true,
          expressions: new Expressions(RandomStreams.key(scene?.seed ?? 'field', 'field', elapsed, target.id)),
          lapse: AbilityUse.lapse.bind(AbilityUse),
          content: new Content('clock'), abilities: [], retreat: false, location: null },
        id => this.held(held, target, id));
        if (visible && !visible.includes(target.id)) {
          events.slice(start).forEach(e => { e.visibility = 'private'; });
        }
      }
      lease.commit(lease.creatures.map(c => CombatProjection.creature(fighters.find(f => f.id === c.id)!, c)));
    } finally { lease.release(); }
    return true;
  }
  // Whether a flame of the company's is wanted where it stands: the place is unlit, and nobody is asleep there.
  static wanted(world: World, player: string | undefined, asleep = false): boolean {
    const place = player ? world.one('at', player) : undefined;
    return !!place && !asleep && world.test(ModuleWriter.call('unlit', place));
  }
  // Whether a condition will have run out so many watches on, as advance runs it down: what a page is read ahead by
  // (StandingAhead). burning: whether a flame of the company's is wanted meanwhile (held).
  static spent(s: Creature['state']['conditions'][number], watches: number, burning: boolean): boolean {
    return this.ticks(s) && (burning || !this.burns(s.id))
      && (s.clock ? s.remaining + Number(!!s.waits) : Math.ceil(s.remaining / 100)) <= watches;
  }
  // Those under a condition on the world's clock, each asked again only once it has been written (OR-12938: whose
  // condition runs on had been asked of everyone after any change to anyone).
  static readonly clocked = new EachCreature(c =>
    c.state.spellHistory || c.state.conditions.some(s => FieldUse.ticks(s)) ? c.id : undefined);
  private static ticks(s: Creature['state']['conditions'][number]): boolean {
    return s.clock === 'world-time' || (!s.clock && !!s.dispelGroup && Effects.lasting(s));
  }
  // Read once for each revision of the store, as it was: a watch asks it many times over (the same list, the same
  // creatures).
  private static running?: { of: readonly unknown[]; creatures: readonly Creature[] };
  private static timed(store: CreatureStore): readonly Creature[] {
    const of = this.clocked.of(store);
    if (this.running?.of !== of) {
      this.running = { of, creatures: of.flatMap(id => id === undefined ? [] : [store.peek(id)]) };
    }
    return this.running.creatures;
  }
  // A flame of the company's own, put out where it is not wanted (not in the dark), or fallen with whoever bore it
  // (Conditions.unheld): it does not burn down. A dead light had: "It is pitch dark", its bearer down with half an hour
  // of candle, and twenty minutes on, in the same dark, "Your candle burns down to nothing" (OR-13156).
  private static held(at: { company: readonly string[]; dark: boolean }, owner: { id: string; hp: number }, id: string)
    : boolean {
    return at.company.includes(owner.id) && (!at.dark || owner.hp <= 0) && this.burns(id);
  }
  private static burns(id: string): boolean {
    const grants = Effects.status(id).grants ?? [];
    return grants.includes('light') && grants.includes('flame');
  }
  // What a companion does with study: prepare a spell, or spend a level's advance on a quality, a skill or a spell.
  // company: what a perk offered by a member's wealth or sway is taken by (PersonaFacts.company).
  static study(store: CreatureStore, name: string, args: string[], company?: CompanyWords): CombatEvent[] {
    if (name === 'prepare') { return this.prepare(store, args as [string, string, string, string]); }
    if (name === 'endow') { return this.endow(store, args as [string, string, string]); }
    const [member, declared] = args as [string, string], lease = store.acquire([member]);
    // A perk or feat by its catalog's id, not the one its installation declares it by (DeclaredChoices).
    const choice = name === 'perk' || name === 'feat' ? DeclaredChoices.bare(declared) : declared;
    try {
      const c = lease.creatures[0]!;
      if (name === 'improve') { Advancement.improve(c, choice as Attribute); } else if (name === 'feat') {
        Advancement.feat(c, choice);
      } else if (name === 'perk') { Advancement.perk(c, choice, company); } else if (name === 'school') { Advancement.school(store.catalog, c, choice); } else if (name === 'tutor') {
        if (!Advancement.tutor(store.catalog, c, choice)) { return []; }
      } else if (name === 'bestow') {
        if (!Advancement.bestow(c, choice)) { return []; }
      } else if (name === 'teach') {
        if (!Advancement.teach(c, choice)) { return []; }
      } else { Advancement.learn(c, choice); }
      lease.commit([c], { advancement: true, bestowed: name === 'bestow' ? 1 : 0 });
      // A skill taken up is said by the command's own result ("Tamsin takes up Climbing."), not again as a gain.
      if (name === 'school' || name === 'tutor') { return []; }
      // A perk, a feat or a gift is known by its trait, so that its line says what it changed (OR-10881).
      const trait = name === 'feat' || name === 'perk' || name === 'bestow'
        ? Traits.of(choice) ? choice : DeclaredChoices.bare(choice) : undefined;
      const what = name === 'improve' ? `${choice.charAt(0).toUpperCase()}${choice.slice(1)} is now ${c.base[choice as Attribute]}`
        : trait ? `${Traits.of(trait)?.name ?? choice} taken up`
          : `${Content.abilities.find(a => a.id === choice)?.name ?? choice} learned`;
      return [{ type: 'gain', turn: 0, actor: member, target: member, detail: what,
        ...trait ? { trait } : {} }];
    } finally { lease.release(); }
  }
  // A work that reads its reader back raises a quality outside the level's development (Resolve endow).
  static endow(store: CreatureStore, [member, quality, degree]: [string, string, string]): CombatEvent[] {
    const lease = store.acquire([member]);
    try {
      const c = lease.creatures[0]!, by = Advancement.degree(degree);
      const raised = Advancement.endow(c, quality as Attribute, by);
      lease.commit([c], { advancement: true, endowed: raised });
      const name = `${quality.charAt(0).toUpperCase()}${quality.slice(1)}`;
      return [{ type: 'gain', turn: 0, actor: member, target: member,
        detail: raised ? `${name} is now ${c.base[quality as Attribute]}` : `${name} can rise no further` }];
    } finally { lease.release(); }
  }
  // A caster prepares a different spell in a slot; ready at once if that slot was not yet spent.
  static prepare(store: CreatureStore, args: [string, string, string, string]): CombatEvent[] {
    const [caster, tier, outgoing, incoming] = args;
    const index = Number(tier.split('_')[1]) - 1, lease = store.acquire([caster]);
    try {
      const c = lease.creatures[0]!, [name, was] = [incoming, outgoing]
        .map(id => Content.abilities.find(a => a.id === id)?.name ?? id);
      const now = Spellcasting.prepare(c.state, index, outgoing, incoming);
      lease.commit([c]);
      // Why not at once, where the same act had made a spell ready at once before (cold play 5, CL-38).
      return [{ type: 'gain', turn: 0, actor: caster, target: caster, detail: now ? `${name} is ready`
        : `${name} will be ready after the next rest: ${was} had been cast from that slot` }];
    } finally { lease.release(); }
  }
  // What the field takes, by its effects (OutsideFight): a healing or a lasting ward, and a spell laid on a band.
  static safe(id: string): boolean { return OutsideFight.safe(id); }
  static hostile(id: string): boolean { return OutsideFight.hostile(id); }
  // A hostile spell cast at a band outside a fight (the casting-fiction invariant, CF-03): by a named caster who knows
  // it and can cast it now, for the slot it costs in a fight, each of the band saving as in a fight; what it lays on
  // them lasts as many watches of the world's clock as it would have lasted turns, and wears off as time passes, so a
  // band put to sleep lies asleep (not able) until it wakes. What it leaves able is the author's to rouse (assails).
  static cast(store: CreatureStore, options: { ability: string; caster: string; foes: string[]; seed: string }):
    CombatEvent[] {
    const ability = Content.abilities.find(a => a.id === options.ability);
    if (!ability || !this.hostile(ability.id)) { throw new Error('Unsupported field effect'); }
    const foes = options.foes.filter(id => store.get(id).state.hp > 0);
    const lease = store.acquire([options.caster, ...foes]);
    try {
      const fighters = lease.creatures
        .map(c => CombatProjection.fighter(lease.catalog, c, c.id === options.caster ? 'fighters' : 'goblins'));
      const actor = this.caster(fighters, options.caster, ability);
      const context = { actor, fighters, turn: 0, events: [] as CombatEvent[], field: true,
        spellCastId: `${options.seed}:${options.caster}:${ability.id}`,
        content: new Content(`${options.seed}:content`), abilities: Content.abilities.map(a => a.id),
        retreat: false, location: null };
      AbilityUse.perform(ability, foes[0]!, new Expressions(options.seed), context);
      const committed = lease.creatures.map(c => CombatProjection.creature(fighters.find(f => f.id === c.id)!, c));
      for (const c of committed.filter(x => x.id !== options.caster)) {
        c.state.conditions = c.state.conditions.filter(s => Effects.lasting(s) || Effects.skips(s.id))
          .map(s => Effects.lasting(s) ? s : { ...s, clock: 'world-time' as const });
      }
      lease.commit(committed);
      return context.events;
    } finally { lease.release(); }
  }
  // A spell whose harm lets an element loose where it lands (Fire Bolt's fire: the rules domain's world shadow), which
  // may be cast at a thing between fights where the world says what the element does to it (looses, loose_at).
  static rite(id: string): string | undefined { return Abilities.of(id)?.spell?.rite; }
  static petition(id: string): boolean { return !!Abilities.of(id)?.spell?.petition; }
  static looses(id: string): boolean {
    const ability = AbilityIndex.find(Content.abilities, id);
    return !!ability?.spell && ability.effects.some(e => (e.kind === 'damage' && e.targetTrait !== 'undead'
      && !!EffectShadows.element(e.damageType, ability.spell))
      || Exposure.tried(e) !== undefined);
  }
  // A spell let loose at a thing between fights (OR-1100): by a named caster who knows it and can cast it now, for the
  // slot it costs in a fight, touching no one; what it lets loose is the world's (Exposure, after the command), as what
  // a healing does to one who is none of the company is the act's it is cast for (SpellActs).
  static loose(store: CreatureStore,
    options: { ability: string; caster: string; seed: string; petition?: boolean }): CombatEvent[] {
    const found = Content.abilities.find(a => a.id === options.ability);
    if (!found || !(options.petition ? this.petition(found.id) : this.looses(found.id) || this.safe(found.id))) {
      throw new Error('Unsupported field effect');
    }
    const lease = store.acquire([options.caster]);
    try {
      const fighters = lease.creatures.map(c => CombatProjection.fighter(lease.catalog, c, 'fighters'));
      const actor = this.caster(fighters, options.caster, found);
      const context = { actor, fighters, turn: 0, events: [] as CombatEvent[], field: true,
        content: new Content(`${options.seed}:content`), abilities: Content.abilities.map(a => a.id),
        retreat: false, location: null };
      AbilityUse.perform({ ...found, effects: [] }, options.caster, new Expressions(options.seed), context);
      lease.commit(lease.creatures.map(c => CombatProjection.creature(fighters.find(f => f.id === c.id)!, c)));
      return context.events;
    } finally { lease.release(); }
  }
  // A spell that carries its caster's company and does nothing else (Plane Shift: "Travel to plane"): the company's
  // to cast outside a fight, to the place its act names (GT-02).
  static carries(id: string): boolean {
    const ability = AbilityIndex.find(Content.abilities, id);
    return !!ability?.spell && !!ability.effects.length && ability.effects.every(e => e.kind === 'travel');
  }
  // Cast for the slot it costs in a fight; its travel event says where the company went (see Campaign.carry).
  static shift(store: CreatureStore, options: { ability: string; caster: string; destination: string;
    seed: string; convey?: boolean }): CombatEvent[] {
    const found = Content.abilities.find(a => a.id === options.ability);
    if (!found || !(options.convey ? Abilities.of(found.id)?.spell?.convey : this.carries(found.id))) { throw new Error('Unsupported field effect'); }
    // "Travel to plane" goes to whichever the act names.
    const ability: ArenaAbility = { ...found, effects: options.convey
      ? [{ kind: 'travel', target: 'self', location: options.destination }]
      : found.effects.map(e => e.kind === 'travel' ? { ...e, location: options.destination } : e) };
    const lease = store.acquire([options.caster]);
    try {
      const fighters = lease.creatures.map(c => CombatProjection.fighter(lease.catalog, c, 'fighters'));
      const actor = this.caster(fighters, options.caster, ability);
      const context = { actor, fighters, turn: 0, events: [] as CombatEvent[], field: true,
        content: new Content(`${options.seed}:content`), abilities: Content.abilities.map(a => a.id),
        retreat: false, location: null };
      AbilityUse.perform(ability, options.caster, new Expressions(options.seed), context);
      lease.commit(lease.creatures.map(c => CombatProjection.creature(fighters.find(f => f.id === c.id)!, c)));
      return context.events;
    } finally { lease.release(); }
  }
  // One who can use the ability now: up, acting, knowing it (unless a service does it for them), within the level
  // they can cast at, and not kept from casting.
  private static caster(fighters: Fighter[], id: string, ability: ArenaAbility, service?: string): Fighter {
    const actor = fighters.find(f => f.id === id);
    if (!actor || actor.hp === 0 || actor.statuses.some(s => Effects.skips(s.id))
      || (!service && !actor.abilities.includes(SpellModes.fieldBase(ability.id)))
      || (ability.spell?.level ?? ability.level ?? 0) > Fighting.maxSpellLevel(actor.level)
      || (ability.spell && Effects.modifiers(actor).noSpellcasting)) { throw new Error('Caster cannot use this ability'); }
    return actor;
  }
  static perform(store: CreatureStore, ids: string[], options: {
    ability: string; caster: string; target: string; seed: string; service?: 'recover' | 'reward';
    recovery?: Recovery; rite?: true; late?: boolean;
  }): CombatEvent[] {
    const paid = SpellModes.field(Content.abilities).find(a => a.id === options.ability);
    const id = options.rite && this.rite(options.ability), rite = id && Content.abilities.find(a => a.id === id);
    if (options.rite && (!rite || !rite.world || !rite.effects.every(e => e.target === 'party'))) {
      throw new Error('Unsupported company rite');
    }
    const ability = paid && rite ? { ...paid, effects: rite.effects } : paid;
    if (ability?.effects[0]?.target === 'self' && options.caster !== options.target && !options.service) {
      throw new Error('Personal spells require the caster');
    }
    if (!ability || (!rite && !options.service && !this.safe(ability.id))
      || (options.service === 'reward' && ability.effects.some(e => !['learn', 'gain'].includes(e.kind)))) {
      throw new Error('Unsupported field effect');
    }
    const lease = store.acquire([...new Set(ids)]);
    try {
      if (options.service === 'recover' && lease.creatures.every(c => c.state.hp === 0)) { return []; }
      const fighters = lease.creatures.map(c => CombatProjection.fighter(lease.catalog, c, 'fighters'));
      const actor = this.caster(fighters, options.caster, ability, options.service);
      const context = { actor, fighters, turn: 0, events: [] as CombatEvent[],
        spellCastId: `${options.seed}:${options.caster}:${ability.id}`,
        ...(actor.abilitySources?.[ability.id] ? { source: actor.abilitySources[ability.id] } : {}),
        content: new Content(`${options.seed}:content`), abilities: Content.abilities.map(a => a.id),
        retreat: false, location: null, late: !!options.late,
        ...options.recovery ? { recovery: options.recovery } : {} };
      // Companions travelling together share a rank until a fight arranges them.
      if (OutsideFight.group(ability.id)) { for (const f of fighters) { f.rank = 'press'; } }
      const aim = ability.spell?.centered ? options.caster : options.target;
      AbilityUse.perform(ability, aim, new Expressions(options.seed), context);
      const committed = lease.creatures.map(c => CombatProjection.creature(fighters.find(f => f.id === c.id)!, c));
      // Mended in the field by a healing cantrip, they are tended until the company rests (see Tended).
      if (!options.service && Tended.cantripHeal(ability)) {
        for (const c of committed.filter(x => x.id === options.target)) { Tended.mark(c); }
      }
      lease.commit(committed);
      return context.events;
    } finally { lease.release(); }
  }
}
