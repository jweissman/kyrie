import type { BattleState, Command, Fighter } from './model';
import type { BattleAbilities } from './battle-abilities';
import type { Standing } from './fight-options';
import { HeavyBlow } from './heavy-blow';
import { Tactics } from './tactics';

interface Plans extends Standing {
  kit: BattleAbilities;
  commands(f: Fighter): readonly Command[];
  seen(id: string): BattleState;
  ungathered(legal: readonly Command[]): readonly Command[];
}

// What each creature on the other side means to do this round (Battle.declare), by its id, and the same as a record,
// for whoever reads the fight as it stands: written out again only once one of them has changed.
export class Intents {
  private readonly meant: Map<string, Command>;
  private told?: Readonly<Record<string, Command>>;
  constructor(from?: Iterable<readonly [string, Command]>) { this.meant = new Map(from); }
  declare(at: Plans, round: number, seen: boolean) {
    const theirs = at.fighters.filter(x => x.hp > 0 && x.team !== 'fighters');
    // One of a band gathers a heavy blow at a time, each of those who could in turn; and none where the company, having
    // seen them first, acts before anyone: it would land with no turn between.
    const begins = seen ? undefined : HeavyBlow.next(theirs, at.kit, round);
    for (const f of theirs) {
      const legal = at.commands(f);
      const wound = f.windup && legal.find(c => c.ability === f.windup!.ability && c.target === f.windup!.target);
      if (f.windup && !wound) { delete f.windup; }
      const free = f === begins ? HeavyBlow.worthwhile(legal, f, at.fighters, at.catalog) : at.ungathered(legal);
      if (legal.length) { this.set(f.id, wound ?? Tactics.choose(at.seen(f.id), free)); }
    }
    const gathers = begins && at.kit.get(this.get(begins.id)?.ability ?? '')?.windup ? begins : undefined;
    for (const c of HeavyBlow.screen(gathers, theirs, f => at.commands(f))) { this.set(c.actor, c); }
  }
  revise(at: Plans, stands: (c: Command, f: Fighter) => boolean, plain: Plans['ungathered']) {
    for (const [id, intent] of this) {
      const f = at.fighters.find(x => x.id === id);
      if (f && f.hp > 0 && stands(intent, f)) { continue; }
      const legal = f && f.hp > 0 ? at.commands(f) : [];
      if (legal.some(c => c.ability === intent.ability && c.target === intent.target)) { continue; }
      if (!legal.length) { this.delete(id); continue; }
      this.set(id, Tactics.choose(at.seen(id), at.ungathered(plain(legal))));
    }
  }
  get record(): Readonly<Record<string, Command>> | undefined {
    return this.meant.size ? this.told ??= Object.fromEntries(this.meant) : undefined;
  }
  [Symbol.iterator](): Iterator<[string, Command]> { return this.meant.entries(); }
  get(id: string): Command | undefined { return this.meant.get(id); }
  set(id: string, command: Command): void { this.meant.set(id, command); this.told = undefined; }
  delete(id: string): void { this.meant.delete(id); this.told = undefined; }
}
