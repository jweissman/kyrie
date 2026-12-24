import { ModuleWriter, type Change, type World } from 'kyr-lang';
import { CreatureFacts } from './creature-facts';
import type { TickHost } from './campaign-tick';

// A company searched by whoever took it, given its things back, or given up all that was taken (belongings.kyr's
// frisked, givesBack and yieldsUp, OR-10876; DR-045: a present-tense consequence is written to the world). Read as
// facts a scene has said, done at once, and forgotten: what changes hands is then handed over with the rest
// (Consequences.hand), in the command that said it, so that its telling is that act's.
export class Searches {
  static done(host: TickHost) {
    const world = host.world;
    if (!world.relates('frisked')) { return; }
    const changes = [...this.said(world, 'frisked').flatMap(([by, company]) => this.taken(world, by, company)),
      ...this.said(world, 'givesBack').flatMap(([by, company]) => this.returned(world, by, company, false)),
      ...this.said(world, 'yieldsUp').flatMap(([by, company]) => this.returned(world, by, company, true))];
    if (!changes.length) { return; }
    const next = world.apply(changes), { definition, creatures } = host.tickState;
    CreatureFacts.commitMoney(world, next, definition.actors, creatures);
    host.commitWorld(next);
  }
  private static said(world: World, name: string): [string, string][] {
    return world.related(name).map(r => r.args as [string, string]);
  }
  private static taken(world: World, by: string, company: string): Change[] {
    const has = this.owned(world, company), purse = world.number(ModuleWriter.call('quantity', company, 'gold'));
    return [this.gone('frisked', by, company), ...has.flatMap(([item, member]) => [this.fact('takenOff', item, member),
      this.fact('handed', item, by)]), ...purse > 0 ? [this.fact('purseHeld', by, company)] : [],
    ...this.moved(world, 'gold', company, by), ...this.moved(world, 'rations', company, by)];
  }
  // all: what they had kept too, and the purse.
  private static returned(world: World, by: string, company: string, all: boolean): Change[] {
    const has = new Set(this.owned(world, by).map(([item]) => item)), kept = this.kept(world, by);
    const members = this.members(world, company), purse = all && world.test(ModuleWriter.call('purseHeld', by, company));
    const owed = world.related('takenOff').filter(r => members.has(r.args[1]!) && has.has(r.args[0]!))
      .map(r => r.args[0]!).filter(item => all || !kept.has(item));
    return [this.gone(all ? 'yieldsUp' : 'givesBack', by, company),
      ...owed.flatMap(item => [this.fact('handed', item, company), ...kept.has(item) ? [this.gone('keeps', by, item)] : []]),
      ...purse ? [this.gone('purseHeld', by, company), ...this.moved(world, 'gold', by, company)] : [],
      ...this.moved(world, 'rations', by, company)];
  }
  private static moved(world: World, of: string, from: string, to: string): Change[] {
    const held = ModuleWriter.call('quantity', from, of), theirs = ModuleWriter.call('quantity', to, of);
    const n = world.number(held);
    return n > 0 ? [{ kind: 'set', call: held, value: ModuleWriter.number(0) },
      { kind: 'set', call: theirs, value: ModuleWriter.number(world.number(theirs) + n) }] : [];
  }
  private static members(world: World, group: string): Set<string> {
    return new Set(world.related('memberOf').filter(r => r.args[1] === group).map(r => r.args[0]!));
  }
  private static owned(world: World, group: string): [string, string][] {
    const members = this.members(world, group);
    return world.related('ownedItem').filter(r => members.has(r.args[1]!)).map(r => [r.args[0]!, r.args[1]!]);
  }
  private static kept(world: World, by: string): Set<string> {
    return new Set(world.relates('keeps') ? world.related('keeps').filter(r => r.args[0] === by).map(r => r.args[1]!) : []);
  }
  private static fact(name: string, ...args: string[]): Change {
    return { kind: 'assert', call: ModuleWriter.call(name, ...args) };
  }
  private static gone(name: string, ...args: string[]): Change {
    return { kind: 'retract', call: ModuleWriter.call(name, ...args) };
  }
}
