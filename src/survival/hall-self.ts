import { Content } from '../content';
import type { Creature } from '../creature';
import { ItemCatalog } from '../item-catalog';
import { Advancement } from '../rules/advancement';
import { Burden } from '../rules/burden';
import { HallCast } from './hall-cast';
import { HallNames } from './hall-names';
import { HallPack } from './hall-pack';
import type { Body } from './hall-types';

// Whoever plays, as the engine has them (DR-710): one Creature for the whole run, with what they wear and carry
// (pack), and the body of them that fights, which is read again from it at a level and whenever what they wear has
// changed. The hall adds no number of its own to either, but how far an ordinary pace takes one in a second.
export class HallSelf {
  readonly pack = new HallPack(HallSelf.made());
  private level = 1;
  // body: whose hit points, in a fight, are the ones that count.
  constructor(readonly body: Body) { this.reads(); }
  private static made(): Creature {
    return new Content(`hall:${HallNames.you}`).createCreature(ItemCatalog.canon, HallNames.you, HallCast.kind);
  }
  // Whether a level is the last there is.
  static last(level: number): boolean { return !Number.isFinite(Advancement.threshold(level + 1)); }
  // What the creature is now, to the body that fights. Its level there stays the first: each missile is cast by
  // itself, and would else be as many again.
  reads(): void {
    const { body: { fighter }, pack, pack: { creature, catalog } } = this, { maxHp, equipment } = pack.fighter;
    fighter.hp = Math.min(maxHp, fighter.hp + Math.max(0, maxHp - fighter.maxHp));
    Object.assign(fighter, { maxHp, equipment: structuredClone(equipment) });
    this.body.pace = HallCast.pace(this.level, fighter,
      Burden.load(catalog, creature) > Burden.capacity(catalog, creature));
  }
  // The next level, as the engine gives one to whoever has learned enough for it (Advancement).
  rises(): void {
    this.changes(creature => {
      creature.state.experience = Advancement.threshold(++this.level);
      Advancement.train(creature, HallNames.you);
    });
    this.reads();
  }
  // The hit points of the fight, to the creature, for whoever reads it while the fight stands still.
  rests(): void { this.changes(({ state }) => { state.hp = Math.max(1, this.body.fighter.hp); }); }
  private changes(how: (creature: Creature) => void): void {
    const lease = this.pack.store.acquire([HallNames.you]);
    try { how(lease.creatures[0]!); lease.commit(lease.creatures, { advancement: true }); } finally { lease.release(); }
  }
}
