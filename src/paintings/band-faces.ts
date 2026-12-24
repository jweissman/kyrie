import { BandNoun } from '../rules/band-noun';
import { CompanyPortraits } from './company-portraits';
import { Likeness, type Asked } from './likeness';
import { Sitters } from './sitters';

// One of a band, as the world holds them.
export interface Banded { id: string; raceId: string; classId?: string; backgroundId?: string }

// The faces of a band of people in its fight, one to each of them (the owner, 28 December: "really get to the bottom of
// why there's not an appropriate portrait"): a band had none, a painting being of one person, and two footpads had
// fought as two blank cards. Each is painted by what its role says of them, else what the band is called by, else as
// one of the working people, the same in every frame of the fight: a footpad by a sitter for a robber, a levyman by a
// soldier's. No two of a band in one painting, nor in one of `near` (the faces of whoever the company has with them or
// before them) while another is left; one of somebody far off is lent, a foe being looked at for what they are.
export class BandFaces {
  static of(band: { name: string; called?: string }, members: readonly Banded[], seed: string,
    near: readonly string[]): Map<string, string> {
    const [name = '', ...role] = band.name.split(', '), said = role.join(', '), out = new Map<string, string>();
    // A word for no trade ("a hard-faced man") says who they are, not what: another's trade is not guessed from it.
    const words = [BandNoun.one(said), band.called ?? BandNoun.one(name)]
      .flatMap(w => w && !/\b(?:man|woman|hand|person|fellow)$/i.test(w) ? [w] : []);
    for (const m of members) {
      const key = `${seed}:${m.id}`;
      const sex = this.sex(`${words.join(' ')} ${said}`) ?? (Likeness.hash(key) % 2 ? 'woman' : 'man');
      const face = this.face(m, { words, sex, key }, new Set([...out.values(), ...near]))
        ?? this.face(m, { words, sex, key }, new Set(out.values()));
      if (face) { out.set(m.id, face); }
    }
    return out;
  }
  private static sex(said: string): Asked['sex'] {
    return /\b(?:\w+-?)?(?:women|woman|daughters?|sisters?|widows?|girls?)\b/i.test(said) ? 'woman'
      : /\b(?:\w+-?)?(?:men|man|sons?|brothers?|lads?|monks?)\b/i.test(said) ? 'man' : undefined;
  }
  private static face(m: Banded, at: { words: string[]; sex: Asked['sex']; key: string }, taken: Set<string>):
    string | undefined {
    if (m.raceId !== 'human') {
      const prefix = CompanyPortraits.prefix, theirs = new Set([...taken].map(p => p.replace(prefix, '')));
      const own = CompanyPortraits.of({ raceId: m.raceId, ...m.classId ? { classId: m.classId } : {},
        presentation: at.sex!, key: at.key }, theirs, true);
      return own && `${prefix}${own.id}`;
    }
    const sex = at.sex!, { key } = at;
    const sitter = at.words.map(role => Sitters.of({ role, sex, folk: m.raceId, key, taken })).find(Boolean);
    const works = [...at.words.flatMap(w => [w, w.split(/[\s-]/).at(-1)!]), 'peasant'];
    return sitter ?? works.map(w => w.toLowerCase())
      .map(profession => Likeness.of({ profession, sex, key, taken, placed: true })).find(Boolean);
  }
}
