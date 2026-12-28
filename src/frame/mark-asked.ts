import { Emphasis } from '../presentation/emphasis';
import type { Aspect } from '../presentation/glance-types';
import type { Leaf } from '../presentation/fold';

// What a marked row answers when the player asks why it is marked (OR-12950; careful-reader-v3-14, P44, P45, P108: the
// key had said again the line that already stood under the row, and so did nothing). Of each colour it bears, what that
// colour says of the act, in the Atlas's own sentence (data/rules/atlas.mercy, `asked`); then how the company knows it,
// whole; then, of a danger, the signs it was read from (Ground.signs). The engine's words, for every client that offers
// the asking; a row that bears no mark has none, and no client offers to ask it.
export interface Asked { aspect: Aspect; said: string }
export class MarkAsked {
  static of(leaves: readonly Leaf[]): Asked[] {
    const witnesses = leaves.flatMap(l => l.witnesses), grounds = witnesses.flatMap(w => w.grounds ?? []);
    const borne = [...new Set(witnesses.flatMap(w => w.aspects))];
    return [...Emphasis.ranked(borne), ...borne.includes('companionship') ? ['companionship'] : []].map(aspect => {
      // The world's own word for the uncanny says no more than the colour does.
      const g = grounds.find(x => x.aspect === aspect && !(aspect === 'wonder' && x.courtesy));
      const said = [Emphasis.asked[aspect], ...g ? [g.said, ...g.signs ?? []] : []];
      return { aspect, said: said.filter((s): s is string => !!s).map(s => this.sentence(s)).join(' ') };
    });
  }
  // The whole answer of a row, the aim's part only where the page shows the way (Guidance).
  static said(asked: readonly Asked[] | undefined, gilded: boolean): string | undefined {
    return asked?.filter(a => gilded || a.aspect !== 'undertaking').map(a => a.said).join(' ') || undefined;
  }
  private static sentence(s: string): string {
    const said = s.trim();
    return `${said.charAt(0).toUpperCase()}${said.slice(1)}${/[.!?…]['’"”]?$/.test(said) ? '' : '.'}`;
  }
}
