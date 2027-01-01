import type { Body } from '../arena-painter';
import { FigureCrowd, type Sight, type Somebody } from '../figure/figure-crowd';
import { FigureMesh } from '../figure/figure-mesh';
import type { Look } from '../figure/inks';
import { Mesh, type Made } from '../figure/mesh';
import { Moves } from '../figure/moves';
import { PersonPlayed, type Played } from '../figure/played';
import { Poses } from '../figure/poses';
import { Tailor } from '../figure/tailor';
import type { Model } from './beast-list';
import { BeastMade, type Goes } from './beast-made';
import { BeastPlayed } from './beast-played';
import { PeopleMesh } from './people-mesh';
import { Peoples } from './peoples';
import { Rig } from './rig';

export type Does = 'stand' | 'walk' | 'run' | 'strike' | 'hurt' | 'fall';
// One of them on the page: how they look and hold themselves, and their room on the floor, in squares. strides: how far
// one round of their walk and of their run takes them; steps: whether that is told to them by the round, as a person's
// is, and not by how far it was. flies: how high over where it stands a bird is, by what it does.
interface Sitter { look: Look; played: Played; room: { tall: number; wide: number }; strides: readonly [number, number];
  steps: boolean; flies: Readonly<Partial<Record<Does, number>>> }

// Those who are on the page together, in one mesh, drawn by the card.
export class BeastCast {
  private readonly poses = new Poses();
  private readonly all: readonly Sitter[];
  private readonly mesh: Made;
  private readonly crowd: FigureCrowd;
  constructor(gl: WebGL2RenderingContext, program: WebGLProgram, models: readonly Model[]) {
    const people = models.some(m => m.people), mesh = people ? FigureMesh.mesh() : new Mesh();
    if (people) { new PeopleMesh(mesh, new Tailor(mesh)); }
    this.all = models.map((m, n) => m.beast ? this.beast(mesh, `beast ${n}`, m.beast) : this.person(m));
    this.mesh = mesh.made();
    this.crowd = new FigureCrowd(gl, { mesh: this.mesh, program }, this.poses, this.all.map(s => s.look));
  }
  private beast(mesh: Mesh, name: string, beast: NonNullable<Model['beast']>): Sitter {
    const goes = BeastMade.into(mesh, name, beast);
    return { look: BeastMade.look(name, beast.colours), played: new BeastPlayed(this.poses, name, goes),
      room: BeastMade.room(beast), strides: goes.strides, steps: false,
      flies: beast.kind === 'bird' ? BeastCast.flies(goes, beast.high * 0.7) : {} };
  }
  private static flies(goes: Goes, high: number): Sitter['flies'] {
    const still = this.over(goes.still(0), high);
    return { stand: still, walk: this.over(goes.walk(0.25), high), run: this.over(goes.run(0.25), high),
      strike: this.over(goes.strike(0.5), high), hurt: still, fall: still / 2 };
  }
  // How far a body is over where it was made, in squares, by the first of its bones.
  private static over(row: Float32Array, high: number): number {
    return (Rig.put([...row.subarray(0, 12)], [0, 0, high])[2] - high) / 100;
  }
  private person({ people = 'human', member }: Model): Sitter {
    const { look, stance } = Peoples.dressed(people, member), { walk, run } = Moves.goes;
    return { look, played: new PersonPlayed(this.poses, stance), room: Peoples.room(people), strides: [walk, run],
      steps: true, flies: {} };
  }
  room(n: number): Sitter['room'] { return this.all[n]!.room; }
  up(n: number, does: Does): number { return this.all[n]!.flies[does] ?? 0; }
  faces(n: number): number { return FigureMesh.many(this.mesh, this.all[n]!.look.parts); }
  // How many seconds one round of what they do takes: the larger they are, the slower.
  lasts(n: number, does: Does): number {
    const slow = Math.max(0.55, Math.sqrt(this.room(n).tall / 1.42));
    return does === 'stand' ? 3.2 : { walk: 0.62, run: 0.5, strike: 0.62, hurt: 0.45, fall: 0.9 }[does] * slow;
  }
  // How far they have gone after so many rounds, in squares.
  gone(n: number, does: Does, rounds: number): number {
    const [walk, run] = this.all[n]!.strides;
    return does === 'walk' ? walk * rounds : does === 'run' ? run * rounds : 0;
  }
  // rounds: how often they have done it, and how far through it they are. After a blow or a hurt they stand for what is
  // left of it, and whoever falls lies there.
  one(n: number, [does, rounds]: readonly [Does, number], { at, facing }: Pick<Somebody, 'at' | 'facing'>): Somebody {
    const { played, steps } = this.all[n]!, part = Math.max(0.001, rounds), once = part < 1 ? part : 0;
    const body: Body = { of: '', facing, gone: steps ? rounds : this.gone(n, does, rounds),
      pace: does === 'walk' ? 0.3 : does === 'run' ? 1 : 0, swing: does === 'strike' ? once : 0,
      hurt: does === 'hurt' ? once : 0, lies: does === 'fall' ? Math.min(1, part) : 0 };
    return { at, facing, pose: played.pose(body, rounds * this.lasts(n, 'stand')), look: n };
  }
  draw(sight: Sight, one: Somebody, how: { wires?: boolean; black?: boolean }): void {
    if (!how.black) { this.crowd.shadows(sight, [one]); }
    this.crowd.draw(sight, [one], how);
  }
  free(): void { this.crowd.free(); }
}
