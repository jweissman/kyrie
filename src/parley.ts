import type { EffectContext } from './effect-context';
import { ShakingOff } from './rules/shaking-off';
import type { Battle } from './battle';
import { Content } from './content';
import { Effects } from './effects';
import type { CombatEvent, Fighter, Terms } from './model';
import type { ItemCatalog } from './item-catalog';
import { Traits } from './ports/traits';
import { CombatChecks } from './rules/combat-checks';
import { Morale } from './rules/morale';

type ArenaAbility = Battle['repertoire'][number];

// Words in a fight: the company calls on the other side to throw down its arms, once the fight has turned against
// it (the owner, 25 November: combat "doesn't feel dynamic or engaging or fun"; the cold play's fights were mostly
// trivial, fought round by round to the last rat). Only a side that can understand it and has a reason to: every one
// of it standing a thinking creature (not a beast, nor the dead, nor a made thing), and some of it already down or
// fled, or every one of it at half its strength or less. A bout (yields) is over at its first fall already, and is
// not asked. The one whose turn it is makes it, an intimidation check (the stronger of their strength and their
// presence, and their training by their level) against how much fight is left in them: ten, two more for each of
// them standing beyond the company's number, three more while they stand at more than half their strength between
// them, and two more for each time already called and refused. Made, they yield: the fight is over, won, and the band
// is routed (Aftermath), as a band beaten in a bout is, so that its temper begs, gives ground and comes back another
// day (inhabitants.kyr); refused, the turn is spent.
export class Parley {
  // Combat.round: a foe that has turned to flight leaves before anyone rolls, and what it summoned goes with it; and
  // a band that breaks, broken (see Morale).
  static rout(context: EffectContext, departed: Fighter[], at: Parameters<typeof Parley.shaken>[2]) {
    const broken = at.terms.breaks ? Morale.broken(context.fighters, departed)
      : this.shaken(context.fighters, departed, at);
    for (const f of new Set([...context.fighters.filter(x => x.hp > 0 && x.team !== 'fighters' && Effects.modifiers(x).flee),
      ...broken])) {
      this.depart(f, context, departed);
      context.events.push({ type: 'flee', turn: context.turn, actor: f.id, success: true });
    }
    return !!broken.length;
  }
  static depart(f: Fighter, context: EffectContext, departed: Fighter[]) {
    for (const g of [f, ...context.fighters.filter(s => s.summoner === f.id)]) {
      if (!ShakingOff.depart(g, context)) { continue; }
      if (!g.summoner) { departed.push(g); }
    }
  }
  static readonly id = 'demand';
  // The act, a fight's own as waiting is: it uses nothing, and is resolved by Battle, not by AbilityUse.
  static readonly ability: ArenaAbility = { id: Parley.id, name: 'Call on them to yield', effects: [],
    description: 'Call on them to throw down their arms: an intimidation check against how much fight is left in them.' };
  // Whether the other side would hear it: each of them standing a thinking creature, and the fight gone against them.
  static heard(catalog: ItemCatalog, fighters: readonly Fighter[], departed: number, bout: boolean): boolean {
    const foes = fighters.filter(f => f.team !== 'fighters' && !f.summoner), standing = foes.filter(f => f.hp > 0);
    if (bout || !standing.length || !(departed > 0 || standing.length < foes.length
      || standing.every(f => f.hp <= f.maxHp / 2)) || !standing.every(f => this.thinking(catalog, f))) { return false; }
    // And in a tongue they speak: each of them shares one with someone of the company standing (Draconic, to kobolds).
    const speakers = fighters.filter(f => f.team === 'fighters' && f.hp > 0);
    const ours = new Set(speakers.flatMap(f => this.tongues(catalog, f)));
    const any = speakers.some(this.fluent);
    return standing.every(f => (this.fluent(f) && ours.size > 0)
      || this.tongues(catalog, f).some(t => any || ours.has(t)));
  }
  // The tongues a fighter speaks (OR-2632): its people's or its kind's (Ancestry.tongues, Species.tongues: Common where
  // none is said), and any it has learnt (a tongue's trait: tongue_draconic). A tongue is knowledge its holder has.
  static tongues(catalog: ItemCatalog, f: Pick<Fighter, 'raceId' | 'traits'>): string[] {
    const own = (Content.race(catalog, f.raceId) as { tongues?: string[] } | undefined)?.tongues ?? ['common'];
    return [...new Set([...own, ...(f.traits ?? []).flatMap(t => Traits.of(t)?.tongue ?? [])])];
  }
  private static fluent(f: Fighter) { return f.statuses.some(s => s.id === 'all_tongues'); }
  static thinking(catalog: ItemCatalog, f: Fighter): boolean {
    const kind = Content.race(catalog, f.raceId) as { kind?: string; type?: string } | undefined;
    return Effects.scores(f).intelligence >= 6 && !['animal', 'device'].includes(kind?.kind ?? '')
      && !['undead', 'construct', 'ooze', 'elemental', 'plant'].includes(kind?.type ?? '');
  }
  // What heart a band has to lose (see Morale.due): a skittish band of beasts (animals of flesh, not things the dead
  // or a maker drive; wary ones) loses it as beasts do, at the first of it to fall; a thinking band, once half of it is
  // down; any other (the dead, the made, a band of both, beasts that hold) has none.
  static heart(catalog: ItemCatalog, band: readonly Fighter[], skittish: boolean): 'beasts' | 'thinking' | undefined {
    if (!band.length) { return undefined; }
    if (band.every(f => this.beast(catalog, f))) { return skittish ? 'beasts' : undefined; }
    return band.every(f => this.thinking(catalog, f)) ? 'thinking' : undefined;
  }
  // A band no author waits on the fall of, as its heart is tried (Morale.due): a thinking band once half of it is down;
  // a band of beasts at the first of it fallen, and again at half. Each of it standing makes its morale save; who
  // loses heart.
  static shaken(fighters: Fighter[], departed: Fighter[], at: Omit<Parameters<typeof Morale.shaken>[1], 'difficulty'>
    & { terms: Terms; tested: Set<string>; catalog: ItemCatalog }): Fighter[] {
    if (!at.terms.morale || Morale.whole(fighters, departed, at.tested)) { return []; }
    const foes = fighters.filter(f => f.team !== 'fighters' && f.hp > 0 && !f.summoner);
    // A band of beasts loses heart only where it is skittish (wary); a pack set on to guard holds (Bowle's mastiffs).
    const heart = this.heart(at.catalog, foes, !!at.terms.skittish);
    const band = heart ? Morale.due(fighters, departed, { tested: at.tested, beasts: heart === 'beasts' }) : [];
    return !band.length ? [] : Morale.shaken(band.map(f => ({ f, wisdom: Effects.scores(f).wisdom })),
      { ...at, difficulty: heart === 'beasts' ? Morale.wary : Morale.courage });
  }
  // An animal of flesh.
  static beast(catalog: ItemCatalog, f: Fighter): boolean {
    const kind = Content.race(catalog, f.raceId) as { kind?: string; type?: string } | undefined;
    return kind?.kind === 'animal' && !['undead', 'construct', 'ooze', 'elemental', 'plant'].includes(kind.type ?? '');
  }
  // What it is made against, and with.
  static difficulty(fighters: readonly Fighter[], refused: number): number {
    const foes = fighters.filter(f => f.team !== 'fighters' && f.hp > 0 && !f.summoner);
    const ours = fighters.filter(f => f.team === 'fighters' && f.hp > 0);
    const left = foes.reduce((n, f) => n + f.hp, 0) / Math.max(1, foes.reduce((n, f) => n + f.maxHp, 0));
    return 10 + 2 * Math.max(0, foes.length - ours.length) + (left > 0.5 ? 3 : 0) + 2 * refused;
  }
  private static stat(actor: Fighter) {
    const scores = Effects.scores(actor);
    return Math.floor(scores.strength / 2) > Math.floor(scores.charisma / 2) ? 'strength' : 'charisma';
  }
  static odds(actor: Fighter, fighters: readonly Fighter[], refused: number): number {
    return CombatChecks.odds(actor, 'intimidation', this.difficulty(fighters, refused), this.stat(actor));
  }
  static made(actor: Fighter, fighters: readonly Fighter[], at: { refused: number; turn: number; die: number }):
    Extract<CombatEvent, { type: 'check' }> {
    return CombatChecks.made(actor, 'intimidation', { turn: at.turn, die: at.die, stat: this.stat(actor),
      difficulty: this.difficulty(fighters, at.refused) });
  }
}
