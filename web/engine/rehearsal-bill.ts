import type { Battle } from '../../src/battle';
import type { Campaign } from '../../src/campaign/campaign';
import { CompanyMirror } from '../../src/campaign/company-mirror';
import { DreamOpponents } from '../../src/campaign/dream-opponents';
import type { DreamOpponent } from '../../src/model';
import type { Choice } from '../../src/presentation/choice-list';
import type { PlaySession } from '../../src/session/play-session';
import { DreamBook } from '../../src/ui/dream-book';
import type { Drawn } from './fight-frame';

// Whom a rehearsal is fought with, and what is said of it: where it is said to be fought, how it opens, how both sides
// are made ready, how those the world does not hold are drawn, what its end leaves and its ways on.
export interface Bill {
  readonly place: string; foes: (c: Campaign) => DreamOpponent[]; opening: (foe: DreamOpponent) => string;
  battle: (c: Campaign, foe: DreamOpponent, seed: string) => Battle;
  drawn?: (battle: Battle, party: Drawn['party']) => Pick<Drawn, 'faces' | 'said'>;
  leaves: (s: PlaySession, foe: DreamOpponent, battle: Battle) => string[]; onward: (foe: DreamOpponent) => Choice[];
}

// The company's own, out of its memory (DR-482): whom it has met or heard of, the first bout with each leaving the
// dream's lesson. The books try one of theirs (TrialBill).
export class RehearsalBill implements Bill {
  readonly place = DreamBook.place;
  foes(c: Campaign): DreamOpponent[] { return c.within(() => DreamOpponents.of(c)); }
  opening(foe: DreamOpponent): string { return DreamBook.opening(foe); }
  battle(c: Campaign, foe: DreamOpponent, seed: string): Battle { return CompanyMirror.rehearsed(c, foe, seed); }
  leaves(s: PlaySession, foe: DreamOpponent, battle: Battle): string[] {
    return DreamBook.lesson(battle.record, () => s.finishDream(foe.id, battle), () => s.campaign.dreamLessons.length);
  }
  onward(foe: DreamOpponent): Choice[] { return DreamBook.onward(foe); }
}
