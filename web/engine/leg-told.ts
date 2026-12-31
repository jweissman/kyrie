import type { Campaign } from '../../src/campaign/campaign';
import type { PlayerSnapshot } from '../../src/presentation/player-view';
import { FictionalTime } from '../../src/time/fictional-time';
import { ObservationText } from 'kyr-lang';
import { Passages } from '../../src/presentation/passages';
import { Patience } from '../../src/presentation/patience';
import { PlayerFrame } from '../../src/presentation/player-frame';
import { LedPages } from '../../src/presentation/led-pages';
import { Narrator, type Told } from '../../src/presentation/narrator';
import { Typography } from '../../src/presentation/typography';
import type { Frame, Leaf } from '../../src/creation/protocol';
import type { Travel } from '../../src/session/travel';

// A leg of a journey as the page tells a leg passed (Frame.travel's legs: where it came, when, how the way went, and
// what came of it there), and the country it came into, which the next page's heading reads.
export interface LegPassed {
  place: string; id: string; at: string; journey: string[]; lines: string[]; country?: string;
}

// A journey as it goes: each leg as it was told, and the frame the last one left, if it left one. passed: where the
// last leg was told by its receipt, the host as it was before it (see passed), for the frame built where it ends.
// taught: what each leg taught (Travel.taught), told on the page the journey ends on. read: the last leg's page as the
// narrator read it, shown to the player only where the journey ends there (LedPages).
export interface Trail { legs: NonNullable<Frame['travel']>['legs']; taught: ReturnType<typeof Travel.taught>[]; last?: Frame;
  read?: Leaf;
  passed?: { country?: string; recap: boolean } }

// A journey's leg told from its receipt, not from a frame built for it (AX-05; platform-separation.md, the trust
// thread's second step): the page tells a leg passed by where it came, when, and what came of it, and the place's
// whole screen, its leaf and its glance (most of a leg's time on the page's host) are built only where the journey
// ends. Told as the leaf tells it (Narrator.passed is the leaf's own exchange); and where what is told of a leg would
// read the screen (a warning's wait, said with what came of it; a beast that could be fought, whose name the leaf
// turns to "it" in what came of it: see Introduced), none is given, and the leg's frame is built whole as before.
export class LegTold {
  // A page shown as it is read; but on a journey only where the journey ends, and none of those worked out on the way.
  static shown(trail: Trail | undefined, read: Leaf): Leaf {
    if (!trail) { return LedPages.shown(read); }
    return trail.read = read;
  }
  static of(campaign: Campaign, told: Told, view: PlayerSnapshot): LegPassed | undefined {
    const here = view.location?.id;
    if (!here || !told.moved || this.screened(campaign, view)) { return undefined; }
    const passages = new Passages(ObservationText.presented(campaign.world), campaign.world, view.actor);
    const place = passages.place(here), country = passages.path(here).find(p => p.kind === 'region')?.name;
    const journey = (told.event.voiced ?? []).filter(v => v.kind.startsWith('journey')).map(v => Typography.curl(v.text));
    return { place: place.name, id: place.id, at: FictionalTime.at(view.elapsed, view.minutes), journey,
      lines: Narrator.passed(campaign, { place, observed: view.observations }, told), ...country ? { country } : {} };
  }
  // What came of a leg told by its frame, with what the legs before it taught (OR-13500): said where the journey ends,
  // whatever the room, though the words were said a leg back; and the leg as it is kept, without them.
  static after(trail: Trail, at: number, told: Told): Told {
    const way = trail.taught.slice(0, at).flat();
    return way.length ? { ...told, feedback: { ...told.feedback, way } } : told;
  }
  static framed(trail: Trail, at: number, { screen, leaf }: Frame): Trail['legs'][number] {
    const before = new Set(trail.taught.slice(0, at).flat().map(w => Typography.curl(w.text)));
    return { place: screen.place.name, id: screen.place.id, at: screen.clock, journey: leaf.journey ?? [],
      lines: (leaf.exchange?.lines ?? []).map(l => l.text).filter(t => !before.has(Typography.curl(t))) };
  }
  // Whether what is told of the leg reads the place's screen: a warning here, or anyone here who could be fought.
  // The fights' rows alone (PlayerFrame.only), as Travel reads them: not the whole frame, which a leg told by its
  // receipt never builds (OR-1361).
  private static readonly fights: ReadonlySet<string> = new Set(['attack']);
  private static screened(campaign: Campaign, view: PlayerSnapshot): boolean {
    return PlayerFrame.only(campaign, this.fights)
      .some(r => r.action.schema === 'attack' || /^attack\(/.test(r.choice.id))
      || !!Patience.of(campaign, view.minutes).warned;
  }
}
