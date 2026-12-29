import { Persona } from '../../src/ports/persona';
import type { Creature } from '../../src/creature';
import type { CreatureStore } from '../../src/creature-store';
import type { Act } from '../../src/presentation/screen-types';
import type { Tiny } from './tiny';

// A hero at the end of a word, and the lines the page has for them by it (DR-550; HeroWord).
export class HeroWords {
  // One of the company by name, changed or read.
  static held<T>(t: Tiny, name: string, change: (c: Creature) => T): T {
    type Kept = { creatures: CreatureStore; readout: Tiny['campaign']['readout'] };
    const { creatures, readout } = t.campaign as unknown as Kept;
    const lease = creatures.acquire([readout.creatures.find(c => c.name === name)!.id]);
    try {
      const out = change(lease.creatures[0]!);
      lease.commit(lease.creatures);
      return out;
    } finally { lease.release(); }
  }
  // Every word in the middle of its scale, but those given.
  static give(t: Tiny, name: string, persona: Record<string, number>) {
    this.held(t, name, c => { c.persona = Persona.order.map(w => persona[w] ?? 3).join(''); });
    t.campaign.refreshProjection(); t.look();
  }
  // Every act there is with the people here, each under what it is folded under.
  static acts(t: Tiny): Act[] {
    const every = (acts: readonly Act[]): Act[] => acts.flatMap(a => [a, ...every(a.children ?? [])]);
    return every(t.screen.people.flatMap(p => p.acts));
  }
  // The lines tagged with a word, each with its tag.
  static own(t: Tiny): string[] {
    return this.acts(t).filter(a => a.follows).map(a => `${a.label} ${a.follows}`);
  }
}
