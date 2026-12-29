import type { World } from './world';
import { WorldMemo } from './world-memo';
import type { Change, Module, Predicate, WorldRule } from './module';

// One that goes about a place: the rule that brings it to wherever the company is, the variable that rule binds to
// where the company stands, and its own die for each watch (dice(band) <= n, of a hundred).
// night: one that comes after dark, by its fortune on that stretch for the day (fortune(band, ?p) <= n), which no watch
// rolls again: whether it is about there, never how likely; its band may be the rule's variable, one rule for them all.
interface Goer { rule: WorldRule; band: string; where: string; chance: number; ready: Predicate; night: boolean }

// Who may come to wherever the company is while time passes (OR-1857), read from a module's own rules, never from a
// flag an author sets: each that moves a band to wherever the company is (Assert at(band, ?p), where at(party, ?p)) on
// a die of its own each watch, and holds where the company stands but for its die (DeepSites' wanderers: the savage
// and the territorial of a level go about it, one watch in twenty each). The chance that any comes in so many
// minutes is over every watch they take (ten minutes a watch).
export class Goers {
  static readonly watch = 10;
  private static readonly read = new WeakMap<Module, Goer[]>();
  static chance(world: World, place: string, minutes: number): number {
    const watches = Math.ceil(minutes / this.watch);
    return 1 - this.about(world, place).reduce((stay, g) => stay * (1 - g.chance) ** watches, 1);
  }
  // Those that would come to a place in any watch. Asked of it by each act there that takes its time, twenty a turn,
  // and every one that goes about anywhere tried again for each: worked out once, and kept while nothing it read of
  // the world is written (OR-13452).
  private static readonly near = new WorldMemo<Goer[]>(true);
  private static about(world: World, place: string): Goer[] {
    return this.near.of(world, place, () => this.goers(world.module)
      .filter(g => !g.night && world.test(g.ready, { [g.where]: place })));
  }
  // Whether so many minutes at a place go into the dark, with something about there that comes only by night (the
  // country's wolves, its hungry dead): a camp made in the open says so (OR-8543). Its fortune is not read: whether it
  // comes tonight is the night's to tell.
  static abroad(world: World, place: string, minutes: number): boolean {
    return this.goers(world.module).some(g => g.night && world.test(g.ready, { [g.where]: place }))
      && (world.test({ kind: 'call', name: 'dark', args: [] })
        || world.number({ kind: 'call', name: 'untilDark', args: [] }) * this.watch < minutes);
  }
  // Where the company is, as it would name the part of the place it is in: the level it is on.
  static part(world: World, place: string): string | undefined {
    const entities = world.module.entities, at = entities.find(e => e.id === place);
    return at?.space?.parent ? entities.find(e => e.id === at.space!.parent)?.name : undefined;
  }
  private static goers(module: Module): Goer[] {
    let goers = this.read.get(module);
    if (!goers) {
      goers = (module.rules ?? []).flatMap(rule => { const g = this.goer(rule); return g ? [g] : []; });
      this.read.set(module, goers);
    }
    return goers;
  }
  private static goer(rule: WorldRule): Goer | undefined {
    const where = this.party(rule.when);
    if (!where) { return undefined; }
    const band = rule.effects.find((e: Change) => e.kind === 'assert' && e.call.name === 'at' && e.call.args[1] === where
      && e.call.args[0] !== 'party')?.call.args[0];
    if (!band) { return undefined; }
    const die = band.startsWith('?') ? undefined : this.die(rule.when, band);
    const night = die === undefined && this.dark(rule.when) && this.fated(rule.when, band);
    if (die === undefined && !night) { return undefined; }
    const ready = night ? this.darkened(rule.when, band) : this.without(rule.when, band);
    return { rule, band, where, chance: Math.min(1, Math.max(0, (die ?? 0) / 100)), ready, night };
  }
  // The variable a rule binds to where the company stands (at(party, ?p)).
  private static party(p: Predicate): string | undefined {
    switch (p.kind) {
      case 'call': return p.name === 'at' && p.args[0] === 'party' && p.args[1]?.startsWith('?') ? p.args[1] : undefined;
      case 'and': return this.party(p.left) ?? this.party(p.right);
      default: return undefined;
    }
  }
  // Whether a rule asks for the dark (not dark() is the day's).
  private static dark(p: Predicate): boolean {
    return p.kind === 'and' || p.kind === 'or' ? this.dark(p.left) || this.dark(p.right)
      : p.kind === 'call' && p.name === 'dark';
  }
  // Its own die: dice(band) <= n.
  private static die(p: Predicate, band: string): number | undefined {
    if (p.kind === 'and') { return this.die(p.left, band) ?? this.die(p.right, band); }
    return this.odds(p, 'dice', band) && p.kind === 'compare' && p.right.kind === 'number' ? p.right.value : undefined;
  }
  // By its fortune on the stretch for the day: fortune(band, ?p) <= n, whatever n is read from (roamOdds(?r)).
  private static fated(p: Predicate, band: string): boolean {
    return p.kind === 'and' ? this.fated(p.left, band) || this.fated(p.right, band) : this.odds(p, 'fortune', band);
  }
  private static odds(p: Predicate, name: string, band: string): boolean {
    return p.kind === 'compare' && p.operator === '<=' && p.left.kind === 'call' && p.left.name === name
      && p.left.args[0] === band;
  }
  private static without(p: Predicate, band: string): Predicate {
    if (p.kind === 'and') { return { ...p, left: this.without(p.left, band), right: this.without(p.right, band) }; }
    return this.die(p, band) !== undefined ? { kind: 'boolean', value: true } : p;
  }
  // A rule as it would stand were it dark, its fortune left unread: the country's one rule for all its rovers
  // (roams_by), of whom some come by day and some by night, is then of those that come by night.
  private static darkened(p: Predicate, band: string): Predicate {
    if (p.kind === 'and' || p.kind === 'or') {
      return { ...p, left: this.darkened(p.left, band), right: this.darkened(p.right, band) };
    }
    if (p.kind === 'not') { return { ...p, value: this.darkened(p.value, band) }; }
    return this.dark(p) || this.odds(p, 'fortune', band) ? { kind: 'boolean', value: true } : p;
  }
}
