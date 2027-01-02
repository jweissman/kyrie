import { ArmsMesh } from './arms-mesh';
import { Bone } from './bones';
import { Looks } from './inks';
import type { Corner } from './mesh';
import type { V } from './space';
import { BodyMesh } from './body-mesh';
import { CloaksMesh } from './cloaks-mesh';
import { ClothesMesh } from './clothes-mesh';
import { HumanMesh } from './human-mesh';
import { HeadsMesh } from './heads-mesh';
import { Mesh, type Made } from './mesh';
import { RatMesh } from './rat-mesh';
import { Tailor } from './tailor';

// Everything a figure may be made of, in one mesh: the body, and what is worn on it, each part under its name.
export class FigureMesh {
  static mesh(): Mesh {
    const mesh = new Mesh(), to = new Tailor(mesh);
    new BodyMesh(mesh, to);
    new ClothesMesh(mesh, to);
    new ClothesMesh(mesh, new Tailor(mesh, true));
    new CloaksMesh(mesh, to);
    new HumanMesh(mesh, to);
    for (const corner of mesh.corners) {
      const move = this.fit(corner);
      if (move) { corner.traits = [[Looks.build, move]]; }
    }
    new HeadsMesh(mesh, to);
    new ArmsMesh(mesh, to);
    new RatMesh(mesh);
    return mesh;
  }
  // The same displacement on skin, cloth and armour. It dies away before the wrists, neck and knees,
  // leaving the head, the grip of a weapon and the planted feet on the common rig.
  private static fit({ at: [x, y, z], bones: [bone], on, traits }: Corner): V | undefined {
    if (traits || bone === Bone.head || z <= 39 || z >= 91 || bone === Bone.hand || bone === Bone.hand + 1) { return; }
    if (Math.abs(on[1]) > 13) {
      const t = Math.min(1, Math.max(0, (on[2] - 55) / 25));
      if (!t) { return; }
      return [-0.14 * (x - on[0]) * t, -(Math.sign(y) * 2.2 + 0.12 * (y - on[1])) * t, 0];
    }
    const hip = Math.max(0, 1 - Math.abs(z - 50) / 11), waist = Math.max(0, 1 - Math.abs(z - 62) / 9);
    const chest = Math.max(0, 1 - Math.abs(z - 78) / 11), shoulder = Math.max(0, 1 - Math.abs(z - 83) / 9);
    return [Math.max(0, x) * chest * 0.15 - x * waist * 0.1,
      y * (0.13 * hip - 0.12 * waist - 0.13 * shoulder), 0];
  }
  static made(): Made { return this.mesh().made(); }
  // How many faces somebody is who has these parts on.
  static many({ parts }: Made, on: readonly string[]): number {
    return on.reduce((sum, name) => sum + (parts[name]?.[1] ?? 0), 0);
  }
}
