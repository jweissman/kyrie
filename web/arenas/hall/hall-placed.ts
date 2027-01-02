import { ArenaFloors } from '../arena-floors';
import type { ArenaLens } from '../arena-lens';
import { ArenaLevel } from '../arena-level';
import type { ArenaPainter } from '../arena-painter';
import { ArenaPlaced } from '../arena-placed';
import { ArenaPlay } from '../arena-play';
import { ArenaStanding } from '../arena-standing';
import { ArenaStoreys } from '../arena-storeys';
import type { Arena } from '../arena-types';
import type { HallFloor, Laid, Seen } from './hall-floor';

// Any place that is walked, as a fight has it (DR-772): told to whoever draws it as it is when somebody walks there, by
// the same storeys and with the same things and people in it (ArenaPlaced, ArenaStanding).
export class HallPlaced implements HallFloor {
  private readonly floors: ArenaFloors;
  private readonly storeys: ArenaStoreys | undefined;
  private readonly standing: ArenaStanding;
  // Whether a picture may yet be handed to the painter in this frame.
  private room = true;
  private static readonly jar = 'urn';
  constructor(private readonly arena: Arena, private readonly lens: ArenaLens, private readonly painter: ArenaPainter,
    { ceiling, find }: { ceiling: number; find(kind: string): Arena | undefined }) {
    const wake = HallPlaced.wakes;
    this.floors = new ArenaFloors(arena, find, { ceiling, painter, wake, wait: HallPlaced.soon,
      room: this.roomed.bind(this) });
    this.storeys = ArenaStoreys.of(arena, this.floors);
    this.standing = new ArenaStanding(new ArenaPlay(arena), new ArenaLevel(lens), painter, wake);
  }
  private static async soon(this: void): Promise<void> { await new Promise(done => { setTimeout(done, 4); }); }
  // Every frame is drawn here, and none need be asked for.
  private static wakes(this: void): void { /* The next frame is coming. */ }
  private roomed(): boolean { const { room } = this; this.room = false; return room; }
  async ready(): Promise<void> { await this.floors.ready(); }
  drop(): void { this.floors.drop(); this.standing.drop(); }
  laid({ size, points, by, ms, up }: Seen): Laid {
    const { lens, standing, storeys } = this, page: [number, number] = [...size];
    this.room = true;
    const jar = this.painter.rounds?.(this.arena, HallPlaced.jar) ? HallPlaced.jar : undefined;
    const { place } = ArenaPlaced.laid({ storeys, standing }, { lens, size, points, at: by[0]!, up }, ms);
    // Whoever plays is the fight's own, and stands first.
    const [, ...people] = standing.who(points, page);
    return { tiles: [], over: [], ...place && { place }, jar,
      things: [...people, ...standing.loose(page), ...standing.crystals(page)] };
  }
}
