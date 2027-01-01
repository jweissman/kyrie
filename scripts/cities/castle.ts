import type { CastleGiven, GreatPart } from '../../packages/kyr-cartographer/src/index';

// The king's castle as the city sees it: each room of its floor given the walls and the roof that it has from outside.
// A room's box is its own, as the floor lays it, and is measured here from the middle of the great gate.
type Box = readonly [number, number, number, number];
export class Castle {
  private static readonly gate = [148, 200.5] as const;
  // How far its ground goes about the gate of its floor: an outer ward lies before it, to the gatehouse.
  private static readonly ground = [184, 236, 240, 62] as const;
  static given(): CastleGiven {
    return { id: 'the-kings-castle', name: 'The Castle', plan: 'hall-of-the-tree', ground: this.ground,
      from: [-this.gate[0], -this.gate[1]], parts: [...this.hall(), ...this.church(), ...this.wings(), ...this.gatehouse()] };
  }
  private static part([x, y, w, h]: Box, over: number, with_: Omit<GreatPart, 'at'>): GreatPart {
    return { at: [x - this.gate[0] - over, y - this.gate[1] - over, w + over * 2, h + over * 2], ...with_ };
  }
  private static hall(): GreatPart[] {
    const stone = { walls: 'ashlar', covered: 'lead' } as const, spire = { ...stone, round: 8, roof: 'spire', storeys: 7,
      windows: 'tall' } as const;
    return [
      this.part([3, 14, 290, 94], 2, { ...stone, high: 15, windows: 'tall', storeys: 2, buttressed: true }),
      this.part([40, 24, 216, 74], 0, { ...stone, high: 24, roof: 'hip', rise: 12, windows: 'great', storeys: 3, buttressed: true }),
      this.part([118, 34, 60, 54], 0, { ...stone, high: 36, roof: 'hip', rise: 18, covered: 'copper', windows: 'great', storeys: 4 }),
      this.part([138, 50, 20, 20], 0, { ...spire, high: 62, rise: 40, covered: 'copper' }),
      ...[[-3, 8], [281, 8], [-3, 98], [281, 98]].map(([x, y]) => this.part([x!, y!, 16, 16], 0, { ...spire, high: 40, rise: 26,
        covered: 'slate' })),
      ...[[108, 92], [172, 92]].map(([x, y]) => this.part([x!, y!, 16, 16], 0, { ...spire, high: 46, rise: 30, covered: 'slate' }))];
  }
  private static church(): GreatPart[] {
    return [this.part([144, 2, 8, 9], 2, { walls: 'ashlar', covered: 'lead', high: 18, roof: 'hip', rise: 9, windows: 'great',
      buttressed: true })];
  }
  private static wings(): GreatPart[] {
    const wing = { walls: 'ashlar', covered: 'slate', roof: 'hip', windows: 'tall' } as const;
    return [
      this.part([118, 110, 60, 92], 2, { walls: 'ashlar', high: 9, windows: 'tall', storeys: 1, buttressed: true }),
      this.part([136, 110, 24, 90], 0, { ...wing, high: 16, rise: 9, covered: 'lead', windows: 'great' }),
      this.part([127, 192, 13, 9], 1.5, { ...wing, high: 28, roof: 'cone', rise: 12, round: 8, windows: 'slits', storeys: 5 }),
      this.part([156, 192, 13, 9], 1.5, { ...wing, high: 28, roof: 'cone', rise: 12, round: 8, windows: 'slits', storeys: 5 }),
      this.part([291, 37, 12, 4], 1.5, { ...wing, high: 9, rise: 2 }),
      this.part([303, 28, 26, 22], 2, { ...wing, high: 17, rise: 9, storeys: 3, windows: 'great' }),
      this.part([332, 32, 14, 14], 2, { walls: 'ashlar', covered: 'copper', round: 12, high: 24, roof: 'dome', rise: 10, storeys: 3,
        windows: 'tall' }),
      this.part([308, 54, 20, 14], 2, { ...wing, high: 15, rise: 7, storeys: 3 }),
      this.part([302, 79, 19, 14], 2, { ...wing, high: 11, rise: 7, storeys: 2, windows: 'small' }),
      this.part([8, 110, 26, 14], 2, { ...wing, high: 11, rise: 8, storeys: 2 }),
      this.part([10, 128, 42, 21], 1, { ...wing, high: 8, rise: 7, windows: 'small' }),
      this.part([38, 110, 17, 18], 1, { ...wing, high: 10, rise: 6, windows: 'small', storeys: 2 })];
  }
  // Two great towers at the edge of its ground, and over the road between them a bridge with a house on it.
  private static gatehouse(): GreatPart[] {
    const y = this.ground[3], stone = { walls: 'ashlar', covered: 'slate' } as const;
    return [
      { at: [9, y - 11, 22, 22], both: true, ...stone, round: 8, high: 38, roof: 'cone', rise: 24, storeys: 7, windows: 'slits' },
      { at: [-9.5, y - 7, 19, 14], foot: 13, ...stone, high: 11, roof: 'gable', along: 0, rise: 8, storeys: 2, windows: 'tall' },
      { at: [31, y - 5, 14, 10], both: true, ...stone, high: 20, roof: 'battlement', storeys: 3, windows: 'slits' }];
  }
}
