import { BeastMade } from '../../web/arenas/beasts/beast-made';
import { BeastPlayed } from '../../web/arenas/beasts/beast-played';
import { Beasts } from '../../web/arenas/beasts/beasts';
import { BirdBone } from '../../web/arenas/beasts/bird-frame';
import { FourBone } from '../../web/arenas/beasts/four-frame';
import { Likenesses } from '../../web/arenas/beasts/likenesses';
import { PeopleMesh } from '../../web/arenas/beasts/people-mesh';
import { Peoples } from '../../web/arenas/beasts/peoples';
import { Rig } from '../../web/arenas/beasts/rig';
import { SnakeBone } from '../../web/arenas/beasts/snake-frame';
import { TwoBone } from '../../web/arenas/beasts/two-frame';
import { Bone, Bones } from '../../web/arenas/figure/bones';
import { Callings } from '../../web/arenas/figure/callings';
import { FigureMesh } from '../../web/arenas/figure/figure-mesh';
import { Ink, Looks, type Face, type Look } from '../../web/arenas/figure/inks';
import { Mesh, type Made } from '../../web/arenas/figure/mesh';
import { PersonPlayed, type Played } from '../../web/arenas/figure/played';
import { Poses } from '../../web/arenas/figure/poses';
import { RatMesh, RatBone } from '../../web/arenas/figure/rat-mesh';
import { RatPoses } from '../../web/arenas/figure/rat-poses';
import { Space, type V } from '../../web/arenas/figure/space';
import { Stature } from '../../web/arenas/figure/stature';
import { Tailor } from '../../web/arenas/figure/tailor';

export type Pose = 'stand' | 'walk' | 'run' | 'strike' | 'hurt' | 'fall';
export type Focus = 'whole' | 'head' | 'left' | 'right' | 'chest' | 'feet';
export interface Point { grip?: boolean; at: V; normal: V; ink: V; bone: number }
export interface Study { points: Point[]; faces: number[][]; head: number }

export class Sitter {
  static readonly groups = {
    Sittings: Object.keys(Likenesses.all),
    People: ['woman', ...Peoples.names],
    'Four legs': ['hall_rat', ...this.kind('four')],
    'Birds & bats': this.kind('bird'), 'Serpents & kin': this.kind('snake'), 'Two legs': this.kind('two'),
  };
  private static kind(kind: string): string[] {
    return Object.keys(Beasts.all).filter(key => Beasts.all[key as keyof typeof Beasts.all].kind === kind);
  }
  private static readonly people = FigureMesh.mesh();
  static { new PeopleMesh(this.people, new Tailor(this.people)); }
  private static readonly person = this.people.made();
  private static readonly poses = new Poses();
  private readonly played: Played;
  private readonly head: number;
  private readonly strides: readonly number[];
  private readonly mesh: Made;
  private readonly row: number[];
  private readonly indices: number[];
  private readonly faces: number[][] = [];
  readonly limit: number;
  readonly parts: Record<string, number> = {};
  readonly human: boolean;
  readonly look: Look;
  constructor(readonly id: string, dress = 'Tunic', face?: Face) {
    const beast = Object.hasOwn(Beasts.all, id) ? Beasts.all[id as keyof typeof Beasts.all] : undefined;
    const rat = id === 'hall_rat', poses = Sitter.poses;
    let look: Look;
    this.human = !beast && !rat;
    if (beast) {
      const mesh = new Mesh(), goes = BeastMade.into(mesh, id, beast);
      this.mesh = mesh.made();
      this.head = { four: FourBone, two: TwoBone, bird: BirdBone, snake: SnakeBone }[beast.kind].head;
      this.played = new BeastPlayed(poses, `study ${id}`, goes);
      this.strides = goes.strides;
      this.limit = beast.wing ? 600 : 499;
      look = BeastMade.look(id, beast.colours);
    } else {
      this.mesh = Sitter.person;
      this.head = rat ? RatBone.head : Bone.head;
      this.strides = rat ? [RatPoses.bound, RatPoses.bound] : [1, 1];
      this.limit = rat ? 249 : id === 'woman' || id === 'human' || Likenesses.find(id) ? 1200 : 950;
      if (rat) {
        look = { parts: RatMesh.parts, inks: { ...Looks.plain, hair: [92, 74, 62],
          skin: [150, 116, 104], eye: [13, 10, 9] } };
        this.played = new RatPoses(poses);
      } else {
        const dressed = Likenesses.find(id) ? Peoples.dressed('human', { sitting: id })
          : Peoples.dressed(id === 'woman' ? 'human' : id, { n: id === 'woman' ? 2 : 0,
          ...id === 'woman' && { build: 'woman' },
          ...dress === 'Robe' && { robe: true },
          ...dress === 'Guard' && { soldier: true, arms: 'blade', body: 'leather' } });
        look = dressed.look;
        this.played = new PersonPlayed(poses, dressed.stance);
      }
    }
    this.look = face ? { ...look, face } : look;
    this.row = Looks.row(this.look);
    for (const name of look.parts) {
      const [first, count] = this.mesh.parts[name]!;
      this.parts[name] = count;
      for (let i = first * 3; i < (first + count) * 3; i += 3) {
        this.faces.push([...this.mesh.faces.subarray(i, i + 3)]);
      }
    }
    this.indices = [...new Set(this.faces.flat())];
  }
  private point(n: number, bones: number[][], adult: boolean): Point {
    const p = this.mesh.corners.subarray(n * Mesh.wide), { row } = this;
    const bone = p[9]!, a = bones[bone]!, b = bones[p[10]!]!, k = p[11]!;
    const m = k ? a.map((x, i) => x + (b[i]! - x) * k) : a;
    let raw: V = [p[0]!, p[1]!, p[2]!];
    for (const i of [14, 18]) {
      const t = row[Looks.colours * 4 + p[i + 3]!]! / 127.5 - 1;
      raw = Space.plus(raw, [p[i]!, p[i + 1]!, p[i + 2]!], t);
    }
    const fixed = adult ? Stature.fixed(bone, p[12]!) : undefined;
    if (adult && (!fixed || bone === Bone.head)) { raw = Stature.rest(raw, bone, p[3]!, m[0]!); }
    const [x, side, z] = Rig.put(m, raw), wide = row[Looks.beast * 4 + 1]! / 64, tall = row[Looks.beast * 4 + 2]! / 64;
    const axis = fixed ? Rig.put(m, fixed)[1] : side;
    const y = adult ? side - axis * (1 - Stature.across) : side;
    const normal = Space.unit(Space.from([m[3]!, m[7]!, m[11]!], Rig.put(m, [p[6]!, p[7]!, p[8]!])));
    const i = p[12]! * 4, ink: V = [row[i]! * p[13]!, row[i + 1]! * p[13]!, row[i + 2]! * p[13]!];
    const grip = adult && bone === Bone.right && p[12] === Ink.skin;
    return { at: [x * wide, y * wide, z * tall], bone, normal, ink, grip };
  }
  // The shared rest pose keeps the eyes level across stances.
  bust(): Study {
    const study = this.posed(Bones.of(Bones.rest));
    // Omit the held spear from the profile. Leave the neck and shoulders in frame.
    if (this.parts.spear) {
      const [first, count] = this.mesh.parts.spear!;
      const spear = new Set(this.mesh.faces.subarray(first * 3, (first + count) * 3));
      study.faces = study.faces.filter(face => !spear.has(face[0]!));
    }
    return study;
  }
  study(pose: Pose, part: number): Study {
    const pace = pose === 'run' ? 1 : pose === 'walk' ? 0.3 : 0, swing = pose === 'strike' ? part : 0;
    const [i, j, t] = this.played.pose({ of: this.id, facing: 0, pace, gone: part * this.strides[pace === 1 ? 1 : 0]!,
      swing, bites: swing, hurt: pose === 'hurt' ? part : 0, lies: pose === 'fall' ? part : 0 }, part * 3.2);
    const a = Sitter.poses.row(i), b = Sitter.poses.row(j);
    return this.posed(a, b, t);
  }
  // Strip off boots, hair, weapons and hats for the anatomical landmarks. Keep the same face and build.
  neutral(plain = false, original = false): Study {
    const rest = Bones.of(Bones.rest);
    if (!plain && !this.parts['right grip']) { return this.posed(rest, rest, 0, { adult: !original }); }
    const faces: number[][] = [];
    const parts = plain ? ['trunk', 'trunk.under', 'left fingers', 'right fingers', 'legs', 'feet', 'portrait', 'scalp']
      : [...this.look.parts.filter(p =>
        p !== 'right grip' && !Callings.weapons.includes(p)), 'right fingers'];
    for (const part of parts) {
      const [first, count] = this.mesh.parts[part]!;
      for (let i = first * 3; i < (first + count) * 3; i += 3) {
        faces.push([...this.mesh.faces.subarray(i, i + 3)]);
      }
    }
    return this.posed(rest, rest, 0, { adult: !original, faces });
  }
  // Mirror the weapon frame in crowd-words, preserving the wrist through interpolation.
  private static rigid(m: number[]): number[] {
    const pivot = Stature.wrist, at = Rig.put(m, pivot);
    const f = Space.unit([m[0]!, m[4]!, m[8]!]), r = Space.unit(Space.cross([m[2]!, m[6]!, m[10]!], f));
    const u = Space.cross(f, r);
    return at.flatMap((v, i) => {
      const row: V = [f[i]!, r[i]!, u[i]!];
      return [...row, v - Space.dot(row, pivot)];
    });
  }
  private posed(a: Float32Array, b = a, t = 0, options?: { adult: boolean; faces?: number[][] }): Study {
    const { adult = !!this.look.adult, faces = this.faces } = options ?? {};
    const bones = Array.from({ length: a.length / 12 }, (_, k) =>
      Array.from({ length: 12 }, (__, n) => a[k * 12 + n]! * (1 - t) + b[k * 12 + n]! * t));
    if (adult && this.parts['right grip']) { bones[Bone.right] = Sitter.rigid(bones[Bone.right]!); }
    const points: Point[] = [];
    const indices = faces === this.faces ? this.indices : new Set(faces.flat());
    for (const n of indices) { points[n] = this.point(n, bones, adult); }
    return { points, faces, head: this.head };
  }
}
