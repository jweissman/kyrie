import { EntityIndex, ModuleWriter } from 'kyr-lang';
import type { Campaign } from '../campaign/campaign';

// What the world holds that cannot all be so (trust, the owner, 13 December: "how do you feel we're doing on
// trust?"): facts that contradict each other, or a creature's state, read from the facts and the creatures alone, never
// a sentence. A telling faithful to a world that contradicts itself still lies: the oubliette's yard told Aled hanged
// from his wheel as he stood in the company, the world holding his group dead while his body lived (JoinedLives).
// A census over walked lives (scripts/census/contradictions.ts), each family its count; held at zero where it is.
export interface Contradiction { kind: 'dead-alive' | 'travels-apart' | 'purse'; message: string }
export class Contradictions {
  static of(c: Campaign): Contradiction[] {
    return [...this.deadAlive(c), ...this.apart(c), ...this.purse(c)];
  }
  // A group held dead whose body lives: its own members, or one it gave the company (Membership: joinedAs).
  private static deadAlive(c: Campaign): Contradiction[] {
    const w = c.world, r = c.readout;
    if (!w.relates('dead')) { return []; }
    const hp = new Map(r.creatures.map(x => [x.id, x.state.hp])), joined = this.joined(c);
    return w.related('dead').flatMap(f => {
      const g = f.args[0]!, bodies = [...r.inhabitants[g] ?? [], ...joined.get(g) ?? []];
      const living = bodies.filter(b => (hp.get(b) ?? 0) > 0);
      return living.length ? [{ kind: 'dead-alive' as const, message: `${g} held dead, ${living.join(', ')} alive` }] : [];
    });
  }
  private static joined(c: Campaign): Map<string, string[]> {
    const w = c.world, out = new Map<string, string[]>();
    if (!w.relates('joinedAs')) { return out; }
    const byId = EntityIndex.of(w.module.entities).byId;
    for (const f of w.related('joinedAs')) {
      const body = byId.get(f.args[0]!)?.creatureId;
      if (body) { out.set(f.args[1]!, [...out.get(f.args[1]!) ?? [], body]); }
    }
    return out;
  }
  // One who travels with the company held somewhere the company is not.
  private static apart(c: Campaign): Contradiction[] {
    const w = c.world, company = c.playerActor;
    if (!company || !w.relates('travelsWith')) { return []; }
    const here = w.one('at', company);
    return w.related('travelsWith').filter(f => f.args[1] === company).flatMap(f => {
      const there = w.one('at', f.args[0]!);
      return here && there && there !== here
        ? [{ kind: 'travels-apart' as const, message: `${f.args[0]} travels with the company at ${here}, held at ${there}` }]
        : [];
    });
  }
  // A purse below nothing.
  private static purse(c: Campaign): Contradiction[] {
    const company = c.playerActor, w = c.world;
    const gold = company ? w.number(ModuleWriter.call('quantity', company, 'gold')) : 0;
    return gold < 0 ? [{ kind: 'purse', message: `the company holds ${gold} gold` }] : [];
  }
}
