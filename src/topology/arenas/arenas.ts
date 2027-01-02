import type { PlaceBook, PropPatterns } from 'kyr-cartographer';
import { ArenaSheets } from './arena-sheets';
import type { Arena, Laid } from './arena-types';
import { BridgeWard } from '../city/bridge-ward';
import { CanalAndCastle } from '../city/canal-and-castle';
import { GroveCorner } from '../city/grove-corner';
import { HarbourBay } from '../city/harbour-bay';
import { GateTown } from '../city/gate-town';
import { GreatWard } from '../city/great-ward';
import { KingsGardens } from '../city/kings-gardens';
import { KingsCourt } from '../city/kings-court';
import { PalaceCourt } from '../city/palace-court';
import { DrownedWheel } from './drowned-wheel';
import { GatehouseFloors } from './gatehouse-floors';
import { GreatHall } from './great-hall';
import { HallOfTheTree } from './hall-of-the-tree';
import { KingsRoad } from './kings-road';
import { OverTheGate } from './over-the-gate';
import { StandingStones } from './standing-stones';
import { TheUndercroft } from './the-undercroft';
import { UnderTheHall } from './under-the-hall';

// Every place there is to fight in, by its kind: each is laid out from a key, and another key gives another of it.
// props: the patterns of the great things that stand in them, which whoever asks for one hands in.
export class Arenas {
  private static readonly by: Readonly<Record<string,
    { of(key: string, props: PropPatterns): Arena }>> = { 'great-hall': GreatHall,
    'drowned-wheel': DrownedWheel, 'standing-stones': StandingStones, 'hall-of-the-tree': HallOfTheTree };
  // Those that are arenas from one end to the other; the floors under the hall are besides (UnderTheHall).
  static readonly kinds: readonly string[] = Object.keys(this.by);
  // And the places between, or over or under another, which are not such.
  static readonly others: readonly string[] = [TheUndercroft.kind, UnderTheHall.kind, OverTheGate.kind, KingsRoad.kind,
    ...GatehouseFloors.kinds, ...BridgeWard.kinds, ...CanalAndCastle.kinds,
    ...GateTown.kinds, ...HarbourBay.kinds,
    ...PalaceCourt.kinds, ...KingsCourt.kinds, ...GroveCorner.kinds, ...KingsGardens.kinds, ...GreatWard.kinds];
  private wards: CanalAndCastle | undefined;
  // city: what one is made of, for the wards that are made by rule.
  constructor(private readonly props: PropPatterns, private readonly city: PlaceBook) {}
  of(kind: string, key: string): Arena {
    const one = Object.hasOwn(Arenas.by, kind) ? Arenas.by[kind] : undefined;
    if (!one) { throw new Error(`There is no arena called ${kind}: there are ${Arenas.kinds.join(', ')}`); }
    return one.of(key, this.props);
  }
  // Any of them with its floor laid, and any floor under the hall, by what that is called (UnderTheHall.named).
  laid(kind: string, key: string): Laid {
    const deep = UnderTheHall.deep(kind);
    if (kind === OverTheGate.kind) { return OverTheGate.laid(key, this.props); }
    if (GatehouseFloors.kinds.includes(kind)) { return GatehouseFloors.laid(key, kind); }
    if (BridgeWard.kinds.includes(kind)) { return BridgeWard.laid(key, kind); }
    if (HarbourBay.kinds.includes(kind)) { return HarbourBay.laid(key, kind); }
    if (PalaceCourt.kinds.includes(kind)) { return PalaceCourt.laid(key, kind); }
    if (KingsCourt.kinds.includes(kind)) { return KingsCourt.laid(key, kind); }
    if (GroveCorner.kinds.includes(kind)) { return GroveCorner.laid(key, kind); }
    if (GreatWard.kinds.includes(kind)) { return GreatWard.laid(key, kind); }
    if (KingsGardens.kinds.includes(kind)) { return KingsGardens.laid(key, kind); }
    if (GateTown.kinds.includes(kind)) { return GateTown.laid(key, kind); }
    if (CanalAndCastle.kinds.includes(kind)) {
      return (this.wards ??= new CanalAndCastle(this.city)).laid(key, kind);
    }
    if (kind === KingsRoad.kind) { return ArenaSheets.laid(KingsRoad.of(key)); }
    if (kind === TheUndercroft.kind) { return ArenaSheets.laid(TheUndercroft.of(key)); }
    return deep ? UnderTheHall.laid(key, deep) : ArenaSheets.laid(this.of(kind, key));
  }
}
