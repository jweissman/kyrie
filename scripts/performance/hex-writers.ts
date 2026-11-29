// The region's writers whose lines the hex census keeps (scripts/performance/hex-census.ts), as RegionWriter.parts
// calls them; the company's (and the undertown's within it) by RegionWriter's own.
import { RegionRoads } from '../../src/world/region-roads';
import { RegionZones } from '../../src/world/region-zones';
import { RegionSights } from '../../src/world/region-sights';
import { RegionGrowth } from '../../src/world/region-growth';
import { RegionMarvels } from '../../src/world/region-marvels';
import { RegionBorders } from '../../src/world/region-borders';
import { RegionGates } from '../../src/world/region-gates';
import { RegionSites } from '../../src/world/region-sites';
import { RegionRumours } from '../../src/world/region-rumours';
import { RegionWorks } from '../../src/world/region-works';
import { RegionBooks } from '../../src/world/region-books';
import { RegionFellows } from '../../src/world/region-fellows';
import { RegionTraffic } from '../../src/world/region-traffic';
import { RegionWeather } from '../../src/world/region-weather';
import { RegionTracts } from '../../src/world/region-tracts';
import { RegionMeetings } from '../../src/world/region-meetings';
import { RegionAnimals } from '../../src/world/region-animals';
import { RegionRovers } from '../../src/world/region-rovers';
import { StrategicAtlas } from '../../src/world/strategic-atlas';
import { GeneralStores } from '../../src/world/general-stores';
import { RegionQuarters } from '../../src/world/region-quarters';
export const lines: Record<string, Record<string, unknown>> = Object.fromEntries(Object.entries({
  RegionRoads, RegionZones, RegionSights, RegionGrowth, RegionMarvels, RegionBorders, RegionGates, RegionSites,
  RegionRumours, RegionWorks, RegionBooks, RegionFellows, RegionTraffic, RegionWeather, RegionTracts, RegionMeetings,
  RegionAnimals, RegionRovers, StrategicAtlas, GeneralStores, RegionQuarters,
}).map(([name, c]) => [name, c as unknown as Record<string, unknown>]));
