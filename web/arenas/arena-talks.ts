import type { ArenaPerson } from './arena-person';
import type { Messenger, Letter, Person } from './arena-types';
import type { Use } from './arena-uses';

// What is said between whoever walks there and those who stand there (DR-689): a letter taken, or given by hand and
// answered with the next; and the way told to whoever is not its bearer's errand. There is no mark over anybody.
export class ArenaTalks {
  static of(to: Person, person: ArenaPerson, game?: Messenger): Use {
    const thing = `person/${to.id}`, title = to.name, letters = game?.letters ?? [];
    const carried = this.carried(person, game), next = letters.find(l => !person.had(l.id));
    if (carried?.to === to.id) {
      const after = letters[letters.indexOf(carried) + 1];
      const says = [...carried.answer, ...after ? [this.given(after)] : []];
      return { title, lines: [to.about], verb: 'Give the letter', act: { does: 'letter', thing, gives: carried.id,
        ...after && { takes: after.id }, held: { title, says } } };
    }
    if (!carried && next?.from === to.id) {
      return { title, lines: [to.about], verb: 'Take the letter', act: { does: 'letter', thing, takes: next.id,
        held: { title, says: [to.says, this.given(next), next.way] } } };
    }
    const had = letters.some(l => l.to === to.id && person.gave(l.id)) || game && !next && !carried;
    const says = [had && to.after || to.says, ...carried ? [this.way(to, carried)] : next && game ? [game.first] : []];
    return { title, lines: [to.about], verb: 'Speak', act: { does: 'read', thing, held: { title, says } } };
  }
  static carried(person: ArenaPerson, game?: Messenger): Letter | undefined {
    return game?.letters.find(l => person.carries(l.id));
  }
  private static given({ cover }: Letter): string { return `You are given a letter. On its cover: ${cover}`; }
  // The way from where somebody stands to whoever a letter is for.
  private static way({ out, near }: Person, { to, way }: Letter): string {
    return near?.[to] ?? (out ? `${out} ${way}` : way);
  }
}
