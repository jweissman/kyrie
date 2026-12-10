// A direction as it is said, from where one stands toward another (north up, as the map has it): the eight bearings,
// east first round to north-east. One for every layer that says one: the country's writers (Vantage, the roads, the
// rovers) and what the player is shown (Headings), so that the player reads no setting module for it (OR-8479).
export class Bearings {
  static readonly said = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];
  static of(dx: number, dy: number): string {
    return this.said[(Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8]!;
  }
}
