import { CombatProjection } from '../combat-projection';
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
  readonly pack = new HallPack(HallSelf.made(), ItemCatalog.canon, true);
  private level = 1;
  // What they came with; and how many things they have found since that could be put on, and are not.
  private readonly came = new Set(this.pack.things.map(i => i.id));
  found = 0;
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
    const set = pack.sockets.map(s => s.charm);
    this.found = pack.things.filter(i => !i.equipped && !this.came.has(i.id) && !set.includes(i.id)
      && (catalog.get(i.definition).slot ?? catalog.get(i.definition).socket)).length;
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
  // The spells of the hall's slots, to the creature's own places for them, each with the charm that is in its socket.
  stands(spells: readonly (string | undefined)[]): void {
    this.changes(creature => {
      for (const spell of spells) { if (spell) { Advancement.teach(creature, spell); } }
      const was = creature.state.sockets ?? [];
      creature.state.sockets = spells.map((spell, n) => ({ ...spell && { spell },
        ...was[n]?.charm && { charm: was[n].charm } }));
    });
  }
  // Whatever else is changed, their things are first as the fight has left them: a shield as it is worn down, and a
  // suit of wood gone once it has taken its blow (CombatProjection.things).
  private changes(how: (creature: Creature) => void): void {
    const lease = this.pack.store.acquire([HallNames.you]), { state } = lease.creatures[0]!;
    state.inventory = CombatProjection.things(this.body.fighter, state.inventory ?? []);
    try { how(lease.creatures[0]!); lease.commit(lease.creatures, { advancement: true }); } finally { lease.release(); }
  }
}
