import type { World } from './world';
import type { Change, Module, Predicate, WorldRule } from './module';

// One that goes about a place: the rule that brings it to wherever the company is, the variable that rule binds to
// where the company stands, and its own die for each watch (dice(band) <= n, of a hundred).
// night: one that comes only after dark, by its fortune on that stretch for the day (fortune(band, ?p) <= n), which no
// watch rolls again: whether it is about there, never how likely.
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
    const here = this.goers(world.module).filter(g => !g.night && world.test(g.ready, { [g.where]: place }));
    const watches = Math.ceil(minutes / this.watch);
    return 1 - here.reduce((stay, g) => stay * (1 - g.chance) ** watches, 1);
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
      && !e.call.args[0]!.startsWith('?') && e.call.args[0] !== 'party')?.call.args[0];
    const night = !!band && this.dark(rule.when) && this.die(rule.when, band, false) === undefined;
    const die = band ? this.die(rule.when, band, night) : undefined;
    if (!band || die === undefined) { return undefined; }
    const ready = this.without(rule.when, band, night);
    return { rule, band, where, chance: Math.min(1, Math.max(0, die / 100)), ready, night };
  }
  // The variable a rule binds to where the company stands (at(party, ?p)).
  private static party(p: Predicate): string | undefined {
    switch (p.kind) {
      case 'call': return p.name === 'at' && p.args[0] === 'party' && p.args[1]?.startsWith('?') ? p.args[1] : undefined;
      case 'and': return this.party(p.left) ?? this.party(p.right);
      default: return undefined;
    }
  }
  // Whether a rule asks for the dark, and for nothing else in its place (not dark() is another rule's).
  private static dark(p: Predicate): boolean {
    return p.kind === 'and' ? this.dark(p.left) || this.dark(p.right) : p.kind === 'call' && p.name === 'dark';
  }
  // Its own die: dice(band) <= n; or, by night, its fortune on the stretch for the day: fortune(band, ?p) <= n.
  private static die(p: Predicate, band: string, night: boolean): number | undefined {
    if (p.kind === 'and') { return this.die(p.left, band, night) ?? this.die(p.right, band, night); }
    if (p.kind !== 'compare' || p.operator !== '<=' || p.left.kind !== 'call' || p.left.name !== (night ? 'fortune' : 'dice')
      || p.left.args[0] !== band || p.right.kind !== 'number') { return undefined; }
    return p.right.value;
  }
  private static without(p: Predicate, band: string, night: boolean): Predicate {
    if (p.kind === 'and') { return { ...p, left: this.without(p.left, band, night), right: this.without(p.right, band, night) }; }
    return this.die(p, band, night) !== undefined || (night && this.dark(p)) ? { kind: 'boolean', value: true } : p;
  }
}
