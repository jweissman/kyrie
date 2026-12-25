import { PerspectiveCamera, type Vector2, Vector3 } from 'three';
import type { BoardView } from './board-camera';
import { HexGrid } from './hex-grid';

// The view of one hex of the land (DR-313): the world map's own, looking the way it looks, brought near enough that the
// hex fills it whatever its size, and held there. It is looked at and not moved about in: no drag, wheel or key is its.
export class BoardNearView implements BoardView {
  // Looked down on a little more steeply than the whole country, whose far hexes are seen by the slant.
  private static readonly TILT = 0.66;
  private static readonly FOV = 36;
  // The room kept above the ground for what stands on it (a tower, your mark on its staff), and at the edges.
  private static readonly HEAD = 0.34;
  private static readonly EDGE = 0.94;
  readonly camera: PerspectiveCamera;
  private readonly from = new Vector3(0, Math.cos(BoardNearView.TILT), Math.sin(BoardNearView.TILT));
  distance = 2;
  constructor(element: HTMLElement, private readonly hex: Vector2) {
    this.camera = new PerspectiveCamera(BoardNearView.FOV, 1, 0.05, 300);
    this.fit(element.clientWidth, element.clientHeight);
  }
  // As near as the whole hex is still in view: its corners on the ground, and the head of what stands at its far side.
  fit(width: number, height: number): void {
    this.camera.aspect = width / Math.max(1, height); this.camera.updateProjectionMatrix();
    const at = new Vector3(this.hex.x, BoardNearView.HEAD / 2, this.hex.y), corners = [0, 1, 2, 3, 4, 5]
      .flatMap(i => {
        const [x, z] = HexGrid.corner(i, HexGrid.R);
        return [0.1, z < 0 ? BoardNearView.HEAD : 0.1].map(y => new Vector3(at.x + x, y, at.z + z));
      });
    for (this.distance = 1; this.distance < 8; this.distance *= 1.03) {
      this.camera.position.copy(at).addScaledVector(this.from, this.distance);
      this.camera.lookAt(at); this.camera.updateMatrixWorld();
      if (corners.every(c => this.within(c))) { return; }
    }
  }
  private within(p: Vector3): boolean {
    const v = p.clone().project(this.camera);
    return Math.max(Math.abs(v.x), Math.abs(v.y)) < BoardNearView.EDGE;
  }
  step(): boolean { return false; }
  moved(): void { /* it does not move */ }
  hold(): void { /* it is held already */ }
  show(): void { /* what is chosen on it is in view */ }
  back(): void { /* it has never left */ }
  zoom(): void { /* it is as near as it comes */ }
  dispose(): void { /* it listens to nothing */ }
}
