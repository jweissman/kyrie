import { Canon } from './canon';
import type { CreatureGenerationContext as Body } from '../content';

// The book draws legal companies and stat blocks from the installed fantasy setting.
export class BookOpposition {
  static readonly party = ['warrior', 'cleric', 'mage', 'thief'];
  private static readonly thieves = [
    ['Ninja', 'shortsword', 'smoke_screen'], ['Pirate', 'scimitar', 'backstab'],
    ['Assassin', 'dagger', 'poison_weapon'], ['Rogue', 'shortbow', 'hide'],
  ] as const;
  static supports(entry: string) {
    const [kind, id] = entry.split(':');
    if (!id) { return false; }
    if (kind === 'species') { return Canon.catalogued.includes(id) && !!Canon.creature(id).statistics; }
    if (kind === 'ancestry') { return !!Canon.ancestries[id]?.playable; }
    return kind === 'class' && !!Canon.classes[id]?.playable;
  }
  static band(kind: string, id: string): { level: number; opponents: Body[]; reference: string } {
    const level = 5;
    if (kind === 'ancestry') {
      const legal = Canon.ancestries[id]!.classes.filter(k => Canon.classes[k]?.playable);
      const roles = [...new Set([...this.party.filter(k => legal.includes(k)), ...legal])].slice(0, 3);
      return { level, opponents: roles.map(classId => ({ raceId: id, classId, name: Canon.classes[classId]!.name })),
        reference: 'A war band drawn from the callings of this people.' };
    }
    const ways = Canon.classes[id]!.specializations ?? [];
    const opponents = id === 'thief'
      ? this.thieves.map(([name, weapon, ability]) => ({ name, weapon, abilities: [ability] }))
      : this.party.map((_, i) => ways[i] ? { name: Canon.traits[ways[i]!]!.name, traits: [ways[i]!] } : {});
    return { level, opponents: opponents.map(f => ({ raceId: 'human', classId: id, ...f })),
      reference: id === 'thief' ? 'Four thieves with different arms and training.' : 'Four of the same calling.' };
  }
  static species(id: string) { return Canon.creature(id); }
  static listed(id: string) { return Canon.isBody(id); }
  static get rules() { return Canon.rules; }
  static heroes() {
    return this.party.map(classId => ({ raceId: 'human', classId, name: Canon.classes[classId]!.name }));
  }
}
