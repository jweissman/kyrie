import type { Cast, Crowd, Standing } from '../../effects/figure-sheet';
import type { Body, Stood } from '../arena-painter';
import { BeastMade } from '../beasts/beast-made';
import { BeastPlayed } from '../beasts/beast-played';
import { Beasts } from '../beasts/beasts';
import { PeopleMesh } from '../beasts/people-mesh';
import { Peoples } from '../beasts/peoples';
import { Callings } from './callings';
import { Carriage } from './carriage';
import { FigureCrowd, type Sight, type Somebody } from './figure-crowd';
import { FigureMesh } from './figure-mesh';
import { Looks, type Look } from './inks';
import { PersonPlayed, type Played } from './played';
import type { Mesh } from './mesh';
import { SpearHeld } from './spear-held';
import { Tailor } from './tailor';
import { Loose } from './loose';
import { Poses, type Between } from './poses';
import { RatMesh } from './rat-mesh';
import { RatPoses } from './rat-poses';

// looks: how each of those of this name is clad, one or many; n: the place of the first of them among all looks.
interface Worn { n: number; looks: readonly Look[]; played: Played }

// Everybody who is played, drawn by the card in the round wherever a painter has a sheet for them (Crowd): how they go
// is told by plain values (Body), and is here made the moments of a movement, and the clothes of a calling.
export class FigurePlayed implements Crowd {
  private readonly poses = new Poses();
  private readonly worn = new Map<string, Worn>();
  // Of whoever is played, where whoever sends them keeps none.
  private readonly carriage = new Carriage();
  // Those of them who are thrown.
  private readonly loose = new Loose(this.poses);
  private crowd?: FigureCrowd;
  private making?: Promise<void>;
  // wanted: who there may be there, the first of them whoever plays; and all there are, where it is not told.
  constructor(private readonly gl: WebGL2RenderingContext, private readonly wanted?: readonly string[]) {}
  // The mesh, the movements of whoever plays, one to a turn of the page's, and the card's programs: until then nobody
  // is drawn here. It is waited for no longer than that, and the others come in after them, one by one (OR-14311).
  async ahead(wait: () => Promise<unknown>, onto: (drawn: () => void) => void): Promise<void> {
    return this.making ??= this.made(wait, onto);
  }
  private async made(wait: () => Promise<unknown>, onto: (drawn: () => void) => void): Promise<void> {
    const { gl } = this, program = FigureCrowd.asked(gl);
    await wait();
    const mesh = FigureMesh.mesh();
    await wait();
    const all = this.all(mesh), [first, ...others] = all;
    await wait();
    const made = mesh.made();
    await this.wears(first!, wait);
    do { await wait(); } while (!FigureCrowd.made(gl, program));
    if (gl.isContextLost()) { return; }
    const crowd = new FigureCrowd(gl, { mesh: made, program }, this.poses, all.flatMap(([, { looks }]) => looks));
    await wait();
    // A card does the last of its making at the first use, and so they are all drawn once where nobody sees them.
    onto(() => { crowd.draw(FigurePlayed.sight(1, [8, 8], 0), all.map(([, { n }]): Somebody =>
      ({ at: [4, 4], facing: 0, pose: [0, 0, 0], look: n }))); });
    this.crowd = crowd;
    void this.follow(others, wait);
  }
  private async wears([of, worn]: readonly [string, Worn], wait: () => Promise<unknown>): Promise<void> {
    await worn.played.ready(wait);
    this.worn.set(of, worn);
  }
  private async follow(others: readonly (readonly [string, Worn])[], wait: () => Promise<unknown>): Promise<void> {
    try { for (const one of others) { await this.wears(one, wait); } } catch (e) { console.error('Not all are drawn',
      e); }
  }
  // Everybody there may be: a person of each calling, a rat, and the beasts.
  private all(mesh: Mesh): (readonly [string, Worn])[] {
    const { poses } = this, people = Object.entries(Callings.drawn).map(([calling, { wears }]) => {
      const { look, stance } = Callings.dressed(calling, wears);
      return [calling, { looks: [look], played: new PersonPlayed(poses, stance) }] as const;
    });
    const all: Record<string, Omit<Worn, 'n'>> = { ...Object.fromEntries(people),
      // A rat, and a dire one.
      rat: { looks: [FigurePlayed.rat, { ...FigurePlayed.rat, size: [1.6, 1.6] }], played: new RatPoses(poses) },
      ...this.beasts(mesh), ...this.met(mesh) };
    let n = 0;
    return (this.wanted ?? Object.keys(all)).map(of => {
      const own = all[of]!, first = n;
      n += own.looks.length;
      return [of, { n: first, ...own }] as const;
    });
  }
  // The beasts of the hall, each made in the same mesh as everybody else, and told of by its own name (Body.of).
  private static readonly foes = ['ogre', 'kobold', 'slinger', 'trapper', 'archer', 'goblin', 'skeleton', 'wolf',
    'dead', 'gnoll', 'adept', 'bear', 'great_boar'] as const;
  private beasts(mesh: Mesh): Record<string, Omit<Worn, 'n'>> {
    return Object.fromEntries(FigurePlayed.foes.filter(name => this.wanted?.includes(name) ?? true).map(name => {
      const beast = Beasts.all[name], played = new BeastPlayed(this.poses, name, BeastMade.into(mesh, name, beast));
      return [name, { looks: [BeastMade.look(name, beast.colours)], played }];
    }));
  }
  // The people who may be met there, on the body that everybody has; a captain once more without their spear, and that
  // spear by itself; what they alone wear and hold is made only where
  // one of them is wanted.
  private met(mesh: Mesh): Record<string, Omit<Worn, 'n'>> {
    const names = [...Object.keys(Peoples.met), SpearHeld.unarmed]
      .filter(name => this.wanted?.includes(name) ?? true);
    if (names.length) { new PeopleMesh(mesh, new Tailor(mesh)); }
    const spear: Record<string, Omit<Worn, 'n'>> = names.includes('captain') ? { spear: { looks: [{ parts: ['pike'], inks: Looks.plain }],
      played: new PersonPlayed(this.poses, 'easy free staff empty') } } : {};
    return { ...spear, ...Object.fromEntries(names.map(name => {
      const bare = name === SpearHeld.unarmed, all = Peoples.crowd(bare ? 'captain' : name, bare);
      return [name, { looks: all.map(({ look }) => look), played: new PersonPlayed(this.poses, all[0]!.stance) }];
    })) };
  }
  private static readonly rat: Look = { parts: RatMesh.parts, inks: { ...Looks.plain, hair: [92, 74, 62],
    skin: [150, 116, 104], eye: [13, 10, 9] } };
  draws({ body }: Pick<Stood, 'body'>): boolean { return !!this.crowd && !!body && this.worn.has(body.of); }
  draw(all: readonly Cast[], [wide, tall]: readonly [number, number], seconds: number): void {
    const { unit } = all[0]!.one;
    this.crowd!.draw(FigurePlayed.sight(unit, [wide, tall], seconds), this.moved(all.map(({ one, feet: [x, y] }) =>
      [one, [x / unit, y / unit]] as const), seconds));
  }
  // On the floor itself, and not on a sheet, for whoever sees them from their own eyes. from: the first square of the
  // place that the eyes are told by.
  stand(all: readonly Stood[], { from: [x, y], up, ground, canvas, seconds, eyed, light }: Standing): void {
    const who = all.filter(one => this.draws(one));
    if (!who.length) { return; }
    const people = this.moved(who.map(one => [one, [one.at[0] - x, one.at[1] - y]] as const), seconds);
    this.crowd!.draw({ ...FigurePlayed.sight(1, canvas, seconds), eyed },
      people.map((p, i) => ({ ...p, up: ground?.at(who[i]!.at) ?? up, light: light(who[i]!) })));
  }
  private moved(all: readonly (readonly [Stood, readonly [number, number]])[], seconds: number): Somebody[] {
    this.loose.begins();
    return all.map(([{ id, at, body }, put]): Somebody => {
      const { n, looks, played } = this.worn.get(body!.of)!, by = id === 'walker' ? body!.borne ?? this.carriage
        : undefined, who = (body!.who ?? 0) % looks.length;
      by?.on(body!, at, seconds);
      return { at: put, facing: by?.facing ?? body!.facing, pose: by ? played.pose(body!, seconds, by)
        : this.posed(body!, played, [seconds, looks[who]!.size?.[0] ?? 1]),
        look: n + who, leans: by?.leans };
    });
  }
  private posed(body: Body, played: Played, [seconds, size]: readonly [number, number]): Between {
    const { thrown } = body, { joints } = played;
    return thrown && joints && this.loose.pose(body, thrown, { joints, size, played, seconds })
      || played.pose(body, seconds);
  }
  // Its rows go past the sheet's: a beast is as near as its floor and its height together (crowd-words).
  private static sight(unit: number, [wide, tall]: readonly [number, number], time: number): Sight {
    return { left: 0, top: 0, unit, canvas: [wide, tall], rows: [-1, tall / unit + 3], time, over: true };
  }
}
