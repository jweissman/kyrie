import { ModuleWriter, type Change, type World } from 'kyr-lang';
import { SpareFinds } from './spare-finds';
import type { TickHost } from './campaign-tick';

// What the company found, sold all at once (belongings.kyr's sellsUp, said by sell_finds; OR-13283): each thing a
// buyer takes of it (SpareFinds) changes hands as one sold alone does, given up by whoever carries it, kept by the
// buyer and known for sold, and the coin for them all goes from the one purse to the other. Read as a fact the act has
// said, done at once, and forgotten, in the command that said it (as Searches does), so that its telling is the act's.
export class FindsSold {
  // Whether the act just done has said one.
  static due(world: World): boolean { return world.relates('sellsUp') && world.related('sellsUp').length > 0; }
  static done(host: TickHost): void {
    const { world, module } = host;
    if (!world.relates('sellsUp')) { return; }
    const said = world.related('sellsUp').map(r => r.args as [string, string]);
    if (!said.length) { return; }
    host.commitPaid(world.apply(said.flatMap(([company, buyer]) => this.sold(world, [company, buyer],
      SpareFinds.of({ world, module }, company, buyer)))));
  }
  private static sold(world: World, [company, buyer]: [string, string],
    finds: { item: string; coin: number }[]): Change[] {
    const coin = finds.reduce((sum, f) => sum + f.coin, 0);
    return [{ kind: 'retract', call: ModuleWriter.call('sellsUp', company, buyer) },
      ...finds.flatMap(({ item }) => [this.fact('usesUp', company, item), this.fact('keeps', buyer, item),
        this.fact('realized', item)]),
      ...coin ? [this.purse(world, buyer, -coin), this.purse(world, company, coin)] : []];
  }
  private static purse(world: World, who: string, by: number): Change {
    const held = ModuleWriter.call('quantity', who, 'gold');
    return { kind: 'set', call: held, value: ModuleWriter.number(world.number(held) + by) };
  }
  private static fact(name: string, ...args: string[]): Change {
    return { kind: 'assert', call: ModuleWriter.call(name, ...args) };
  }
}
