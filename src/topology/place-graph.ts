// Where one can go and how long it takes, with no position in it (DR-380; DR-315: "authors and tables never write
// coordinates"): the places of a hex or of a deep and the ways between them. A shape is drawn as one of these first
// and given positions afterwards; the page, the map and the compass read ways and minutes from it. Beneath the setting,
// which draws one, and the player, which reads one.
export interface GraphPlace {
  id: string;
  // Storeys below the open ground: 0 is out of doors or a town's rooms, 1 a deep's first level.
  depth: number;
}
export interface GraphWay {
  id: string; a: string; b: string; kind: string; minutes: number;
  // From a to b alone.
  oneWay?: boolean;
  // A way that is not open when the world begins: found, by whoever learns of it, or made, by the company's own work.
  opens?: 'found' | 'made';
}
export interface PlaceGraph {
  // The place the others are gone to from: a town's heart, a deep's mouth.
  entry: string;
  places: GraphPlace[]; ways: GraphWay[];
}
