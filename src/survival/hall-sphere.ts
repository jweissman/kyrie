import { Charms, type Step } from '../rules/charms';
import { HallCasting } from './hall-casting';
import { HallClock } from './hall-clock';
import { HallSpace } from './hall-space';
import type { Body, Place, Rolling } from './hall-types';

// One of them on its way: which way it goes, a length of one; how far it has yet to go; what it does when it comes to
// somebody, and with what force; whom it has burned; and whether it is on its way back to whoever sent it.
interface Ball extends Rolling { way: Place; left: number; on: readonly Step[]; force: number; met: Set<string>;
  back?: true }

// A servant in a slot, as Flaming Sphere is: one ball that rolls the way one last went, or at the nearest while one
// stands, over whoever is in its way, and is gone.
export class HallSphere extends HallCasting {
  static readonly round = 0.5;
  // How far each rolls, and how far in a second; how far ahead somebody has to be for it to go off, and how far aside
  // of the way, as part of a turn; how far one goes that has parted; and how many there can be.
  private static readonly goes = { far: 8, pace: 9, ahead: 7, aside: 0.5, parted: 5, most: 12 } as const;
  protected readonly every = 2.6;
  all: Ball[] = [];
  private many = 0;
  protected wants(): boolean {
    const { around: { player: { at }, ground }, around } = this, way = around.way();
    const { ahead, aside } = HallSphere.goes;
    return around.foes().some(foe => {
      const far = HallSpace.far(at, foe.at), [x, y] = HallSpace.way(at, foe.at);
      return far < ahead && x * way[0] + y * way[1] > Math.cos(aside) && ground.clear(at, foe.at);
    });
  }
  protected goes(from: Place, force: number): void {
    const { cast } = this, way = this.around.way();
    for (const turn of Charms.turns(cast)) {
      this.sends({ at: from, way: HallCasting.turned(way, turn), left: HallSphere.goes.far * cast.large, on: cast.on,
        force, met: new Set() });
    }
  }
  private sends(ball: Omit<Ball, 'id'>): void {
    if (this.all.length < HallSphere.goes.most) { this.all.push({ ...ball, id: ++this.many }); }
  }
  protected override moves(tick: number): void {
    for (const ball of [...this.all]) { this.rolls(ball, tick); }
    this.all = this.all.filter(b => b.left > 0);
  }
  private rolls(ball: Ball, tick: number): void {
    const { around, around: { ground, player } } = this, { round, goes: { pace } } = HallSphere;
    const by = pace / HallClock.ticks;
    if (ball.back) { ball.way = HallSpace.way(ball.at, player.at); }
    const to: Place = [ball.at[0] + ball.way[0] * by, ball.at[1] + ball.way[1] * by];
    const at = ground.stood(to, round), held = HallSpace.far(at, to) > by / 2;
    [ball.at, ball.left] = [at, held ? 0 : ball.left - by];
    if (ball.back && HallSpace.far(at, player.at) < 1) { ball.left = 0; return; }
    around.fire(at, round, this.ability);
    for (const foe of around.foes()) {
      const { fighter: { id } } = foe;
      if (ball.met.has(id) || HallSpace.far(foe.at, at) > round + foe.round) { continue; }
      ball.met.add(id);
      around.falls(this.ability, foe, { when: `${ball.id}:${tick}`, force: ball.force, from: at });
      if (this.goesOn(ball, foe)) { return; }
    }
    if (ball.left <= 0 && this.cast.path === 'returns' && !ball.back) {
      Object.assign(ball, { back: true, left: 30, force: ball.force / 2 });
      ball.met.clear();
    }
  }
  // It parts where it has first come to somebody, to either side of its way; or rolls from there at the next of them.
  private goesOn(ball: Ball, { at }: Body): boolean {
    const next = Charms.next(ball.on, ball.force);
    if (!next) { return false; }
    const { parted } = HallSphere.goes, { on, force, does, many } = next, to = { at, left: parted, on, force };
    if (does === 'parts') {
      for (const turn of Charms.turns({ ...Charms.plain, many, spread: 1.3 })) {
        this.sends({ ...to, way: HallCasting.turned(ball.way, turn), met: new Set(ball.met) });
      }
    } else {
      const foe = this.next(ball);
      if (foe) { this.sends({ ...to, way: HallSpace.way(at, foe.at), met: new Set(ball.met) }); }
    }
    ball.left = 0;
    return true;
  }
  private next({ at, met }: Ball): Body | undefined {
    const { around: { foes, ground } } = this, { parted } = HallSphere.goes;
    const all = foes().filter(f => !met.has(f.fighter.id) && HallSpace.far(f.at, at) < parted
      && ground.clear(at, f.at));
    return all.length ? all.reduce((a, b) => HallSpace.far(a.at, at) <= HallSpace.far(b.at, at) ? a : b) : undefined;
  }
}
