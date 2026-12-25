import type { PlaySession } from '../../src/session/play-session';
import { HonestPlayer } from './honest-player';

// One undertaking pursued from the page alone (DR-411: a game "successfully creates an intention in the player's mind,
// then loses the thread of that intention"): the first thing led with, taken again and again (HonestPlayer), and what
// was followed, in order, with every move on which an aim was followed and nothing offered led on toward it (lost), as
// the page said it stood.
export class PursuitWalk {
  readonly aims: string[] = [];
  readonly lost: string[] = [];
  moves = 0;
  private constructor(private readonly session: PlaySession) {}
  // until: what in the world ends it, as the undertaking's author would say it is done.
  static async of(session: PlaySession, until: () => boolean, most: number): Promise<PursuitWalk> {
    const walk = new PursuitWalk(session), player = new HonestPlayer(session);
    for (; walk.moves < most && !until(); walk.moves++) {
      walk.note(player);
      if (!await player.step()) { break; }
    }
    return walk;
  }
  private note(player: HonestPlayer): void {
    const { glance, screen } = player.glanced, aim = screen.aims?.find(a => a.followed)?.id;
    if (!aim) { return; }
    if (!this.aims.includes(aim)) { this.aims.push(aim); }
    if (glance.acts.some(a => a.continues)) { return; }
    const said = glance.continuance && 'said' in glance.continuance ? glance.continuance.said ?? '' : '';
    this.lost.push(`${this.session.campaign.world.one('at', 'party')}: ${said}`);
  }
}
