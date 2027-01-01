import { Content } from './content';
import type { Creature } from './creature';
import type { CreatureStore } from './creature-store';
import { Masteries } from './rules/masteries';
import { Shots, type Socket } from './rules/shots';
import { Spellcasting } from './rules/spellcasting';

// The places a creature's spells stand in, and the charm in the socket of each (DR-710, OR-14297): what is put there
// and taken out, as Items has what is worn. What may not be is thrown, in words, and then nothing has changed.
export class Sockets {
  // How many there are, which one who has mastered it has one more of.
  static many({ state: { charms } }: Creature): number { return Masteries.spells(charms, Shots.most); }
  // A spell they know, to a place: out of whichever it stood in, whose charm stays there, and in place of any there.
  static stands(store: CreatureStore, owner: string, spell: string, at: number): void {
    this.changes(store, owner, (of, places) => {
      const known = [...of.base.abilities, ...of.state.learnedAbilities], name = this.spell(spell).name;
      if (!known.includes(spell)) { throw new Error(`${of.name} does not know ${name}`); }
      if (Spellcasting.levelOf(spell) > Spellcasting.table(of.classId, of.base.level, of.base).length) {
        throw new Error(`${of.name} cannot cast ${name} yet`);
      }
      for (const place of places) { if (place.spell === spell) { delete place.spell; } }
      places[at]!.spell = spell;
      this.fits(store, of, places[at]!);
    });
  }
  static leaves(store: CreatureStore, owner: string, at: number): void {
    this.changes(store, owner, (_, places) => { delete places[at]!.spell; });
  }
  // A charm they have, into the socket of a place: out of whichever it was in, and in place of any there.
  static sets(store: CreatureStore, owner: string, charm: string, at: number): void {
    this.changes(store, owner, (of, places) => {
      const item = of.state.inventory?.find(i => i.id === charm), kind = item && store.catalog.get(item.definition);
      if (!kind) { throw new Error('Item is not owned'); }
      if (!kind.socket) { throw new Error(`${kind.name} goes into no socket`); }
      if (!places[at]!.spell) { throw new Error(`No spell stands there for the ${kind.name} to change`); }
      for (const place of places) { if (place.charm === charm) { delete place.charm; } }
      places[at]!.charm = charm;
      this.fits(store, of, places[at]!);
    });
  }
  static draws(store: CreatureStore, owner: string, charm: string): void {
    this.changes(store, owner, (_, places) => {
      for (const place of places) { if (place.charm === charm) { delete place.charm; } }
    });
  }
  private static spell(id: string) {
    const spell = Content.ability(id);
    if (!spell?.spell) { throw new Error('Only a spell stands there'); }
    return spell;
  }
  private static fits({ catalog }: CreatureStore, of: Creature, { spell, charm }: Socket): void {
    const kind = charm && of.state.inventory?.find(i => i.id === charm)?.definition, item = kind && catalog.get(kind);
    const not = spell && item && item.socket ? Shots.cannot(item.name, item.socket, this.spell(spell)) : undefined;
    if (not) { throw new Error(not); }
  }
  private static changes(store: CreatureStore, owner: string, how: (of: Creature, places: Socket[]) => void): void {
    const lease = store.acquire([owner]);
    try {
      const creature = lease.creatures[0]!;
      const places = Array.from({ length: this.many(creature) }, (_, n) => creature.state.sockets?.[n] ?? {});
      how(creature, places);
      creature.state.sockets = places;
      lease.commit(lease.creatures);
    } finally { lease.release(); }
  }
}
