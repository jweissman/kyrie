import type { Observation } from './module';
import type { World } from './world';
import { EntityIndex } from './entity-index';
import { Spatial } from './spatial';

// What a reading asks of the setting, declared by the host that has it (the language lane's brief, lang6-1201 item 1):
// the things near the company wherever it stands (carried, guarding a way, inside an open box, travelling with
// someone). A relation the reader asks for, never a second reader: without one, a line near a thing is not ruled.
export interface ObservationSetting { near(world: World, actor: string, thing: string): boolean }

// Whether the company stands where a line at a place, by its anchor, is perceived: at it; within it, an area; beside
// it, a way, from either end; near it, a thing, by the setting. Read once a reading, for every line of it.
export class ObservationStands {
  private readonly places: ReadonlySet<string>;
  private areas?: ReadonlySet<string>;
  private ways?: ReadonlySet<string>;
  constructor(private readonly world: World, private readonly actor: string, private readonly here: string | undefined,
    private readonly setting: ObservationSetting | undefined) {
    this.places = new Set(world.related('at', actor).map(r => r.args[1]!));
  }
  // Whether one stands anywhere inside an area: the city, and not under the sea beneath it.
  static within(world: World, actor: string, area: string): boolean {
    const here = world.one('at', actor);
    return !!here && Spatial.ancestry(EntityIndex.of(world.module.entities).byId, here).some(e => e.id === area);
  }
  at(place: string, anchor: Observation['anchor'] = 'at'): boolean {
    if (anchor === 'at') { return this.places.has(place); }
    if (anchor === 'within') {
      return (this.areas ??= new Set(this.here ? Spatial.ancestry(EntityIndex.of(this.world.module.entities).byId,
        this.here).map(e => e.id) : [])).has(place);
    }
    if (anchor === 'near') {
      return !!this.setting && this.setting.near(this.world, this.actor, place);
    }
    // A way from where it stands: connects(way, here, there).
    return (this.ways ??= new Set([...this.places].flatMap(at => this.world.relatedTo('connects', at)
      .map(c => c.args[0]!)))).has(place);
  }
}
