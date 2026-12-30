import { Canon } from './canon';
import type { CreatureGenerationContext as Body } from '../content';
import type { DreamOpponent } from '../model';

// Whom the books' four heroes face for an entry, and of what level the heroes are.
// alone: what the one hero is who faces them by themself (a sword-dancer), where the four do not.
export interface BookFoe extends DreamOpponent { level: number; cast: NonNullable<DreamOpponent['cast']>; alone?: string }
// The book draws legal companies and stat blocks from the installed fantasy setting.
export class BookOpposition {
  static readonly party = ['warrior', 'cleric', 'mage', 'thief'];
  private static readonly thieves = [
    ['Ninja', 'shortsword', 'smoke_screen'], ['Pirate', 'scimitar', 'backstab'],
    ['Assassin', 'dagger', 'poison_weapon'], ['Rogue', 'shortbow', 'hide'],
  ] as const;
  // What is tried by one alone who has it, since beside others it is hardly seen: who, and what they face (the
  // sword-dancer's figures, OR-13702: a bear in its strength, that
  // one who only strikes loses to more often than not, and one who dances does not). of: its own level.
  private static readonly alone: Readonly<Record<string, { hero: Body & { name: string; pronouns: string };
    against: string; of: number; level: number }>> = { 'trait:sword_dancer': { against: 'bear', of: 7, level: 5,
      hero: { raceId: 'human', classId: 'bard', name: 'Sibyl', pronouns: 'she', traits: ['sword_dancer'] } } };
  static single(entry: string): boolean { return !!this.alone[entry]; }
  static supports(entry: string) {
    if (this.single(entry)) { return true; }
    const [kind, id] = entry.split(':');
    if (!id) { return false; }
    if (kind === 'species') { return Canon.catalogued.includes(id) && !!Canon.creature(id).statistics; }
    if (kind === 'ancestry') { return !!Canon.ancestries[id]?.playable; }
    return kind === 'class' && !!Canon.classes[id]?.playable;
  }
  static band(kind: string, id: string): { level: number; opponents: Body[]; reference: string } {
    const level = 5, own = this.alone[`${kind}:${id}`];
    if (own) {
      return { level: own.level, reference: 'One alone, by the figures of the dance.',
        opponents: [{ raceId: own.against, level: own.of, name: Canon.creature(own.against).name }] };
    }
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
  // The four, or whoever stands against them, as a fight needs them: by the entry the book is open at. level: the
  // heroes', where the book has reckoned one (BookBattle.match, by the SRD's rating, which only the book reads); else
  // the creature's own. many: so many of a kind in words ("four thieves"), which the setting does not say for itself.
  static foe(entry: string, many: (n: number, noun: string) => string, level?: number): BookFoe {
    const [kind, id] = entry.split(':') as [string, string];
    if (!this.supports(entry)) { throw new Error('The book tries no such entry in a fight.'); }
    if (kind === 'species') { return this.beast(entry, id, level); }
    const own = this.alone[entry];
    if (own) {
      return { ...this.beast(entry, own.against), level: own.level, alone: Canon.traits[id]!.name.toLowerCase(),
        cast: this.beast(entry, own.against).cast.map(c => ({ ...c, level: own.of })) };
    }
    const band = this.band(kind, id), people = kind === 'ancestry' ? Canon.ancestries[id]!.name : '';
    const cast = band.opponents.map(o => ({ ...o, raceId: o.raceId!, level: band.level,
      name: `the ${[people, o.name ?? Canon.classes[o.classId!]!.name].filter(Boolean).join(' ').toLowerCase()}` }));
    const said = many(cast.length, (people || Canon.classes[id]!.name).toLowerCase());
    return { id: entry, name: said, said, source: 'Heard of', cast, level: band.level };
  }
  private static beast(entry: string, id: string, asked?: number): BookFoe {
    const kind = Canon.creature(id), said = `the ${kind.name.toLowerCase().replace(/^(?:an?|the) /, '')}`;
    const own = this.dice(id, 1), level = Math.max(1, Math.min(20, Math.round(asked ?? own) || 1));
    return { id: entry, name: kind.name, said, called: said, source: 'Heard of', level,
      cast: [{ raceId: id, level: this.dice(id, level), name: said }] };
  }
  // A creature's own level: its hit dice, as printed.
  static dice(id: string, otherwise: number): number {
    const stats = Canon.creature(id).statistics;
    return Number(stats?.hitDice?.split('d')[0]) || stats?.level || otherwise;
  }
  static species(id: string) { return Canon.creature(id); }
  static listed(id: string) { return Canon.isBody(id); }
  static get rules() { return Canon.rules; }
  // Two men and two women, by names only men or only women are given (CompanyPortraits.presentation), so that each has
  // a sitter's face of their own.
  private static readonly names = [['Aldred', 'he'], ['Sibyl', 'she'], ['Ambrose', 'he'], ['Nan', 'she']] as const;
  static heroes(entry = ''): (Body & { name: string; pronouns: string })[] {
    const own = this.alone[entry];
    return own ? [own.hero] : this.party.map((classId, i) => ({ raceId: 'human', classId, name: this.names[i]![0],
      pronouns: this.names[i]![1] }));
  }
}
