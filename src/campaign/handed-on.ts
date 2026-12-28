import { ActionIdentities, type Change, ModuleWriter, type Operator, type World } from 'kyr-lang';
import { Witnesses } from './witnesses';

// A thing handed on, kept as it is done (DR-509, OR-11005): dominion.kyr's handedOn(who had it, who has it now, the
// thing, the handing). Read where an act's writes, or a rule's, become the world (Campaign.commitPaid), never from the
// world before a command and after it: a thing passed on twice within one command keeps both hands. A handing is known
// by the act or rule that did it and its number among all there have been, so that no two are one. Both of them have
// heard of it, and whoever was by, awake, and could tell of it (heardOf); from there word of it goes as any other does
// (belief.kyr's passesTo and overhears). The company is told what it is told, and hears of nothing here.
export interface Done { act?: Operator; rule?: string; player?: string | undefined }
type Handing = { from: string; to: string; thing: string };
export class HandedOn {
  private static readonly moved = ['keeps', 'handed'];
  static record(before: World, after: World, done: Done): World {
    const by = done.act ? this.key(done.act) : done.rule;
    if (!by || !after.relates('handedOn') || after.agrees(this.moved, before.stamped(this.moved))) { return after; }
    const come = after.differing(before, this.moved)
      .filter(c => after.test(c)).map(c => c.name === 'keeps' ? [c.args[0]!, c.args[1]!] : [c.args[1]!, c.args[0]!]);
    const handings = come.flatMap(([to, thing]) => {
      const from = this.had(before, thing!, done);
      return from && from !== to ? [{ from, to: to!, thing: thing! }] : [];
    });
    const had = handings.length ? after.related('handedOn').length : 0;
    return handings.length ? after.apply(handings.flatMap((h, i) =>
      this.written(before, after, { ...h, by, n: had + i + 1 }, done.player))) : after;
  }
  // Who had it: whoever kept it, or the company one of whose members carried it.
  private static had(before: World, thing: string, { act }: Done): string | undefined {
    const keeper = before.relatedTo('keeps', thing)[0]?.args[0];
    if (keeper) { return keeper; }
    const carrier = before.relates('ownedItem') ? before.one('ownedItem', thing) : undefined;
    return carrier ? before.one('memberOf', carrier) ?? act?.actor : undefined;
  }
  private static written(before: World, after: World, { from, to, thing, by, n }: Handing & { by: string; n: number },
    player: string | undefined): Change[] {
    const id = `${by}:${n}`;
    const places = [from, to].flatMap(g => before.one('at', g) ?? []);
    const near = places.flatMap(p => Witnesses.by(before, after, p)).filter(g => this.talks(after, g));
    const heard = new Set([from, to, ...near]);
    return [{ kind: 'assert', call: ModuleWriter.call('handedOn', from, to, thing, id) },
      { kind: 'set', call: ModuleWriter.call('handingNumber', id), value: ModuleWriter.number(n) },
      ...after.relates('heardOf') ? [...heard].filter(g => g !== player).map((g): Change =>
        ({ kind: 'assert', call: ModuleWriter.call('heardOf', g, id) })) : []];
  }
  private static talks(world: World, who: string): boolean {
    return !world.relates('talks') || world.test(ModuleWriter.call('talks', who));
  }
  private static key(act: Operator): string { return act.identity ? ActionIdentities.key(act.identity) : act.id; }
}
