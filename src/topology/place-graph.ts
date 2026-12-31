// Where one can go and how long it takes, with no position in it (DR-380; DR-315: "authors and tables never write
// coordinates"): the places of a hex or of a deep and the ways between them. A shape is drawn as one of these first
// and given positions afterwards; the page, the map and the compass read ways and minutes from it. Beneath the setting,
// which draws one, and the player, which reads one.
export interface GraphPlace {
  id: string;
  // Storeys below the open ground: 0 is out of doors or a town's rooms, 1 a deep's first level.
  depth: number;
  // What it is for (a cache, a leader's hall), where whoever drew it says: what stands there is told by it.
  role?: string;
  // Where it stands in the whole, by the names of the parts it is in, the greatest first (great.cloister.arm1), where
  // it was drawn as parts within parts: a large floor is laid by them (PartLayout).
  part?: string;
  // How large a room it is, where whoever drew it says: a room, where nobody does.
  size?: RoomSize;
  // The realms it is in, the widest first, where whoever drew it says; of which tradition it was built; and whether it
  // is the heart, the room the rest is for (PlaceTraditions).
  realms?: Realm[];
  tradition?: string; heart?: true;
  // What has befallen it since, in order (PlaceEvents), what it was before it was put to another use, and how it is
  // now: under water, or lost, so that it is come to only by digging.
  since?: string[]; was?: string; now?: 'wet' | 'lost';
}
export type RoomSize = 'closet' | 'room' | 'great' | 'vast';
// Places that are one, called by where they stand in the whole (works_bailey), and who may be there (PlaceRealms).
export interface Realm { id: string; access: Access }
export type Access = 'public' | 'guest' | 'household' | 'guarded' | 'secret';
export interface GraphWay {
  id: string; a: string; b: string; kind: string; minutes: number;
  // From a to b alone.
  oneWay?: boolean;
  // A way that is not open when the world begins: found, by whoever learns of it; made, by the company's own work; or
  // unlocked, by what is had at a place (key: that place's id; a key, a word or a lever), or from outside, with no key.
  opens?: 'found' | 'made' | 'unlocked';
  key?: string;
  // The one end of a way to be made that it can be opened from (a rope let down from above): gone from there at once,
  // and from the other end only after.
  openedAt?: string;
  // What it is as it is by, where something has befallen the place: the event that opened, shut or changed it.
  past?: string;
}
export interface PlaceGraph {
  // The place the others are gone to from: a town's heart, a deep's mouth.
  entry: string;
  places: GraphPlace[]; ways: GraphWay[];
}
