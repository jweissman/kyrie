import { BodyMesh } from './body-mesh';
import { ClothesMesh } from './clothes-mesh';
import { Mesh, type Made } from './mesh';

// Everything a figure may be made of, in one mesh: the body, and what is worn on it, each part under its name.
export class FigureMesh {
  static made(): Made {
    const mesh = new Mesh();
    new BodyMesh(mesh);
    new ClothesMesh(mesh);
    return mesh.made();
  }
  // How many faces somebody is who has these parts on.
  static many({ parts }: Made, on: readonly string[]): number {
    return on.reduce((sum, name) => sum + (parts[name]?.[1] ?? 0), 0);
  }
}
