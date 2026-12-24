import type { Choice } from '../../../src/presentation/choice-list';
import type { ExitRow, Screen } from '../../../src/presentation/screen-types';
import { Scenery } from '../../../src/ui/scenery';
import type { ReaderApp } from '../reader-app';
import { PlaceStage } from './place-stage';
import { PlaceWays } from '../../../src/frame/place-ways';
import type { Instrument } from '../../../src/presentation/instruments';
import { SkyOpen } from './sky-open';

// A place as it is seen, the play's surface wherever the company is not out in the wild (the owner, 4 November,
// evening: the painting is the place; a graph of rooms is not a map). Its painting, always (the owner, 6 November:
// never words where the picture goes): of the country it stands in (a town, a site above ground), or of a room of its
// kind (a taproom, a crypt, a tower's stair) under a roof or the ground; in the dark, the same barely seen, its shapes
// only. Where no painting is of its kind (a forge, the rat-runs), a dim ground, not a wrong picture (the owner, 7
// November: a dark room is better than a cathedral for a taproom).
// Nothing is set over the picture (it is sacrosanct); what is said of the place is beside it (see Told.Setting), and how
// deep it is at the page's head.
export class SceneSurface {
  // instruments: the engine's. The sky the act just done opened (lying back to watch it: SkyOpen, OR-9700) is the
  // surface for that frame, as the map is when it is open: in place of the painting, never set over it.
  static View({ screen, instruments }: { screen: Screen; instruments?: Instrument[] }) {
    if (SkyOpen.of(instruments)) {
      return <div className="scene-surface sky-up" data-region="scene-surface">
        <SkyOpen.View instruments={instruments} /></div>;
    }
    return <SceneSurface.Painted screen={screen} region="scene-surface" />;
  }
  // The place's painting in the light of its hour, and barely seen in the dark: the play's surface, and what stands
  // behind someone spoken with there (TalkStage.Sitter).
  static Painted({ screen, region }: { screen: Screen; region?: string }) {
    const view = Scenery.seen(screen);
    // Out of doors, the painting goes the way of the day: dimmed at night, warmer and lower toward evening (every round
    // since the ninth: sunny paintings under "night" and "evening" in the heading).
    const out = !screen.place.underground && !screen.place.indoors, when = screen.expedition.daylight;
    const hour = out && when === 'night' ? ' at-night' : out && when === 'evening' ? ' at-evening' : '';
    return (
      <div className={`scene-surface painted${screen.dark ? ' unlit' : ''}${screen.place.underground ? ' under' : ''}${hour}`}
        data-region={region}>
        <div className={`scene-view${view ? '' : ' plain'}`}>{view && <PlaceStage.Country view={view} />}</div>
      </div>
    );
  }
  // The choices that take the company somewhere from here: its ways, and the walks about its town.
  static choices(app: ReaderApp): Choice[] {
    const scene = app.menu.scene!;
    return [...scene.near, ...scene.far, ...app.menu.around ?? []];
  }
  // The ways from here, each its way's own choice, and which way each goes: the engine's (PlaceWays).
  static open(screen: Screen, ways: Choice[], ranked: string[]): { c: Choice; exit?: ExitRow }[] {
    return PlaceWays.open(screen, ways, ranked);
  }
  static whither(exit?: ExitRow): string { return PlaceWays.whither(exit); }
}
