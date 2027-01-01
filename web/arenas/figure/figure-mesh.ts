import { ArmsMesh } from './arms-mesh';
import { BodyMesh } from './body-mesh';
import { CloaksMesh } from './cloaks-mesh';
import { ClothesMesh } from './clothes-mesh';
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
    new CloaksMesh(mesh, to);
    new HeadsMesh(mesh, to);
    new ArmsMesh(mesh, to);
    new RatMesh(mesh);
    return mesh;
  }
  static made(): Made { return this.mesh().made(); }
  // How many faces somebody is who has these parts on.
  static many({ parts }: Made, on: readonly string[]): number {
    return on.reduce((sum, name) => sum + (parts[name]?.[1] ?? 0), 0);
  }
}
