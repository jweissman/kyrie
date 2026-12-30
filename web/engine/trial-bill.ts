import type { Battle } from '../../src/battle';
import type { Campaign } from '../../src/campaign/campaign';
import { CompanyMirror } from '../../src/campaign/company-mirror';
import { BookOpposition, type BookFoe } from '../../src/canon/book-opposition';
import type { DreamOpponent } from '../../src/model';
import { PresentationResources, type Face } from '../../src/ports/presentation-resources';
import type { Choice } from '../../src/presentation/choice-list';
import { Portraits } from '../../src/ui/portraits';
import { TrialBook } from '../../src/ui/trial-book';
import type { Drawn } from './fight-frame';
import type { Bill } from './rehearsal-bill';

// A trial of the books' (BookHost): one of their entries, against the four heroes, all four in the player's hands. Its
// end leaves nothing.
export class TrialBill implements Bill {
  readonly place = TrialBook.place;
  constructor(readonly foe: BookFoe) {}
  foes(): DreamOpponent[] { return [this.foe]; }
  opening(): string { return TrialBook.opening(this.foe); }
  battle(c: Campaign, foe: DreamOpponent, seed: string): Battle { return CompanyMirror.commanded(c, foe, seed); }
  leaves(): string[] { return []; }
  onward(foe: DreamOpponent): Choice[] { return TrialBook.onward(foe, true); }
  // The heroes in the words each is spoken of by; and a people's or a calling's own drawn as nobody the world holds
  // is: the painted of their kind, no two alike.
  drawn(battle: Battle, party: Drawn['party']): Pick<Drawn, 'faces' | 'said'> {
    const faces = new Map<string, Face>(), taken = new Set(Portraits.company(party).map(([, f]) => f.id));
    for (const { id, raceId, classId, team } of battle.view.combatants) {
      const face = team !== 'fighters' && classId
        ? PresentationResources.companyPortraits().stranger({ id, raceId, classId }, taken) : undefined;
      if (face) { faces.set(id, face); taken.add(face.id); }
    }
    return { faces, said: new Map(BookOpposition.heroes(this.foe.id).map((h, i) => [party[i]!.id, h.pronouns])) };
  }
}
