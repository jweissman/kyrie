import record from '../../data/paintings/company.json';
import { Canon } from '../canon/canon';
import { Likeness } from './likeness';
import { LikenessWords, type Said, type Years } from './likeness-words';

// Someone of a company, or who may come to be: their calling, or the life they were born to; how they present, where
// anything says; what is said of them; a key that is theirs alone; and their people, a human where it is unsaid.
export interface Joining extends Said { classId?: string; backgroundId?: string; sex?: 'man' | 'woman'; key: string;
  raceId?: string }

// Who the owner's sitters stand for in a company (DR-487: "player characters and recruitable party member portraits
// must be drawn from sitters so that we can compose the party cleanly"). Which callings each could be is written down
// by looking at them (data/paintings/company.json). Whoever is of a company is drawn as one of them and as nothing
// else: of their calling, their sex and their years; where nobody is left of all three, of their years before their
// calling, since a talk says how old someone is oftener than what they are; at last whoever is left of their sex.
export class CompanySitters {
  static readonly prefix = 'sitting-';
  static readonly stands: Readonly<Record<string, readonly string[]>> = Object.fromEntries(
    Object.entries(record.stands as Record<string, string>).map(([id, of]) => [`${this.prefix}${id}`, of.split(' ')]));
  // The peoples who have sat for a company, as each sitter was looked at: the only peoples a new life is offered
  // (ReferenceSettlement.offers, OR-12854). The day somebody of another sits, theirs is among them.
  static get peoples(): ReadonlySet<string> { return new Set(Object.keys(this.stands).map(id => Likeness.people(id))); }
  // Backgrounds of birth or the court: one of no calling is painted as the noble or the commoner (CompanyPortraits).
  private static readonly courtly = new Set(['aristocrat', 'noble', 'royalty', 'courtier']);
  // Everyone who fits, the best first, and among those as good by who it is that asks: the first is theirs.
  static fitting(who: Joining, taken: ReadonlySet<string> = new Set()): string[] {
    const calling = this.calling(who), years = this.years(who);
    const sex = who.sex ?? (Likeness.hash(`${who.key}:sex`) % 2 ? 'woman' : 'man');
    const theirs = Object.entries(this.stands).filter(([id]) => Likeness.people(id) === (who.raceId ?? 'human'));
    // Of their sex; of the other while only the other of their people has sat.
    const sexed = theirs.filter(([id]) => Likeness.sitter(id)!.sex === sex);
    return (sexed.length ? sexed : theirs).filter(([id]) => !taken.has(id))
      .map(([id, callings]) => {
        const own = callings.indexOf(calling), aged = !years || Likeness.sitter(id)!.age === years;
        const against = LikenessWords.against(who, Likeness.sittings[id]!.shows);
        return { id, far: (aged ? 0 : 4) + (against ? 3 : 0) + (own < 0 ? 2 : own ? 1 : 0)
          + Likeness.hash(`${who.key}:${id}`) / 2 ** 32 };
      }).sort((a, b) => a.far - b.far).map(f => f.id);
  }
  static of(who: Joining, taken?: ReadonlySet<string>): string | undefined { return this.fitting(who, taken)[0]; }
  // Those of their calling and nobody else, for a life to be given another of them (OR-12619).
  static ofCalling(who: Joining): string[] {
    const calling = this.calling(who);
    return this.fitting(who).filter(id => this.stands[id]!.includes(calling));
  }
  private static calling(who: Pick<Joining, 'classId' | 'backgroundId'>): string {
    const calling = this.called(who);
    return calling === 'commoner' && this.courtly.has(who.backgroundId ?? '') ? 'noble' : calling;
  }
  // Someone's calling by its own name, or none: a commoner.
  static called({ classId }: { classId?: string | undefined }): string {
    return classId ? Canon.resolve('classes', classId) : 'commoner';
  }
  // No child sat for a company: a lad who comes along is painted as the youngest who did; a child of under thirteen is
  // never asked of these (Sittings.joiner, CompanyPortraits.member).
  private static years(who: Said): Years | undefined {
    const years = LikenessWords.years(who) ?? (LikenessWords.parent(who) ? 'adult' : undefined);
    return years === 'child' ? 'young' : years;
  }
}
