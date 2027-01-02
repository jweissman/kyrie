import type { MemberRow } from '../../src/presentation/screen-types';
import { AsideView } from './aside-view';
import { Pressable } from './pressable';

// The company down the right side of a floor that is walked, a portrait for each, once there are two of them (DR-752,
// OR-14421): a press on one, or its number, and it is that one who is walked.
export function WalkedCompany({ party, plays, turns }: { party: readonly MemberRow[]; plays: number;
  turns: (who: number) => void }) {
  if (party.length < 2) { return null; }
  return <nav className="walked-company" aria-label="Whom you play">
    {party.map((m, n) => <Pressable.View form="mark" key={m.id} data-control="walked-as" aria-pressed={n === plays}
      aria-label={m.name} onClick={turns.bind(undefined, n)}><AsideView.Face m={m} /></Pressable.View>)}
  </nav>;
}
