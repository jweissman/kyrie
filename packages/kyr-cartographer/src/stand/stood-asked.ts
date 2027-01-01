import type { Box, Point, Side } from '../plan-types';
import type { Piece } from '../use-book';
import type { Glazing, Hanging, StructureFinish, StructureLand, StructureTheme, StructureUse, StructureWay } from '../structure-types';
import type { StandRoom, StandWay } from './stand-types';

// What lies on the floor of a room, in it as it stands: paths that cross in the middle of a garden; those that are
// trodden from the doors that are gone through, to the middle; a pool; a carpet up the middle of a hall; and before the
// altar of a church, its own tiles.
export type Laid = 'cross' | 'trodden' | 'pool' | 'carpet' | 'chancel';
// A room's supports, clear walks and floor laid out together, before its furniture.
export type RoomForm = 'aisle' | 'peristyle' | 'dais' | 'roundel' | 'pass' | 'grove' | 'bank' | 'brook';
export interface AskedStandRoom extends StandRoom {
  forms?: readonly RoomForm[];
  glazing?: Glazing; hanging?: Hanging; name: string; alike?: string; was: StructureUse; finish?: StructureFinish;
  // Which floor it is on: 0 is the ground, -1 is under it.
  floor?: number;
  // What open ground is; whether its ways to what is like it have no doors in them; and what stands in it.
  lies?: 'ground' | 'grass' | 'earth' | 'path'; arched?: true; laid?: readonly Laid[]; pieces: readonly Piece[];
}
export interface AskedStandWay extends StandWay { name: string; crawl?: true; state?: NonNullable<StructureWay['state']>; seen?: string }
// A way that goes down out of the whole place through the floor of a room, and comes to no other: a crawl under the
// wall.
export type AskedStandOut = Pick<AskedStandWay, 'id' | 'a' | 'name' | 'crawl' | 'state' | 'seen'>;
// A whole place to be stood up and told as a record. The first room is the one it is come in by.
export interface StandAsked {
  id: string; kind: string; principle: string; land: StructureLand; theme: StructureTheme; seed: number; tries?: number;
  // How high its walls stand, how thick they are and how far their foot goes down, where they are not as most are.
  wall?: number; thick?: number; foot?: number;
  rooms: readonly AskedStandRoom[]; ways: readonly AskedStandWay[]; outs?: readonly AskedStandOut[];
  // The name of the way in.
  gate: string;
}
// A stair in the floor of a room: where it is, on both its floors, and the side it goes down to.
export interface StoodStair { way: AskedStandOut & { b?: string }; at: Box; down: Side }
// One floor of a place as it stands.
export interface StoodFloor { at: ReadonlyMap<string, Box>;
  lanes: readonly { way: StandWay; squares: readonly Point[] }[];
  yards: readonly { squares: readonly Point[]; by: readonly string[] }[] }
