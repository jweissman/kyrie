import type { Frame } from '../../src/creation/protocol';
import { JustTold } from '../../src/frame/just-told';
import { AimContinuity } from '../../src/presentation/aim-continuity';
import { AimSaid } from '../../src/presentation/aim-said';
import { Typography } from '../../src/presentation/typography';

// What a page as it is drawn has of the aim followed: a row that bears its gold (gold), a line that says why none does
// (said), or neither (silent), which is a stop without a word (impatient-presser-v3-9, P65 to P75). Read of the rows
// and the words every client draws, never of what the engine leads by alone: a reason once told had been let go by the
// next page, its gold as gone as before. None where no aim is followed, where the page is no place at rest, or where it
// asks what is to be learned at a new level, which is asked first.
export type GoldTold = 'gold' | 'said' | 'silent';
export class GoldOnPage {
  static read(frame: Frame): GoldTold | undefined {
    const { screen, leaf, question: q } = frame, place = q?.place;
    if (!place || frame.combat || !screen.running || !screen.aims?.some(a => a.followed)) { return undefined; }
    if (leaf.glance?.offer?.primary.some(o => o.command?.startsWith('take_perk('))) { return undefined; }
    const gold = new Set((leaf.glance?.acts ?? []).filter(a => a.continues).flatMap(a => [a.choice, a.command ?? '']));
    if (place.rows.some(r => gold.has(r.id) || (!!r.command && gold.has(r.command)))) { return 'gold'; }
    const k = leaf.glance?.continuance, said = k && 'said' in k ? k.said ?? '' : '';
    const words = JustTold.words(q.told ?? []);
    return said && said !== AimContinuity.unfollowed
      && [said, AimSaid.waiting(said)].some(s => words.includes(Typography.curl(s))) ? 'said' : 'silent';
  }
}
