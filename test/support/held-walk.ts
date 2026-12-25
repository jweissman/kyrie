import type { PlaySession } from '../../src/session/play-session';
import type { Promoted } from '../../src/presentation/glance-types';
import { Crossings } from './crossings';
import { HonestPlayer } from './honest-player';
import type { Given, Undertaken } from './undertaken';

// One press of a walk: where, what the page gave toward what was undertaken, the rows it showed, and what it said.
export interface Press extends Given { n: number; place: string; follows: string; rows: string[]; said: string;
  pressed: string }

// An undertaking held to from the page alone (OR-11282): whoever took it up presses its own step wherever the page
// shows one, never takes up another in its place, and else does as the page leads (HonestPlayer), until it is over. At
// every press what the page gave toward it is kept, and the first with nothing is the loss (lost). PursuitWalk asks
// the same of whichever aim is followed, and says nothing where none is.
export class HeldWalk {
  readonly presses: Press[] = [];
  readonly crossings: Crossings;
  // Why the walk ended short of the undertaking's end: the page led nowhere, or round.
  stopped?: string;
  private constructor(readonly player: HonestPlayer, readonly undertaken: Undertaken) {
    this.crossings = new Crossings(player.s);
    player.holds = acts => this.held(acts);
  }
  // until: its end as its author would say it, where that is more than its aims let go (Undertaken.over).
  static async of(player: HonestPlayer, undertaken: Undertaken, most: number,
    until: () => boolean = () => undertaken.over): Promise<HeldWalk> {
    const walk = new HeldWalk(player, undertaken);
    while (walk.presses.length < most && player.s.campaign.running && !until()) {
      const need = walk.note();
      try {
        if (!await player.step()) { walk.stopped = 'the page led nowhere'; break; }
      } catch (error) { walk.stopped = String(error).slice(0, 200); break; }
      walk.presses.at(-1)!.pressed = player.log.slice(walk.logged).join(' / ');
      walk.crossings.after(need);
    }
    player.holds = undefined;
    return walk;
  }
  // The first press at which the page gave nothing toward it.
  get lost(): Press | undefined { return this.presses.find(p => p.kept === 'nothing'); }
  // The first at which the page said that it waits, or is beyond them, and an act that would have moved it on stood
  // there.
  get untrue(): Press | undefined { return this.presses.find(p => !!p.passed); }
  private logged = 0;
  private held(acts: readonly Promoted[]): Promoted | undefined {
    const followed = this.player.glanced.screen.aims?.find(a => a.followed)?.id;
    return acts.find(a => this.undertaken.serves(a, followed)) ?? acts.find(a => !a.command?.startsWith('follow:'));
  }
  // Whether the page leads for a bed or a cure.
  private note(): boolean {
    const g = this.player.glanced, { glance, screen } = g, session: PlaySession = this.player.s;
    this.logged = this.player.log.length;
    this.presses.push({ n: this.presses.length, place: session.campaign.world.one('at', 'party') ?? '',
      ...this.undertaken.given(g), follows: screen.aims?.find(a => a.followed)?.id ?? '',
      rows: (glance.offer?.primary ?? glance.acts).map(a => `${a.continues ? '*' : ''}${a.label}`),
      said: glance.continuance?.said ?? '', pressed: '' });
    return ['night', 'hurt', 'exposed', 'hungry'].includes(glance.acts[0]?.why ?? '') || !!screen.expedition.weary;
  }
}
