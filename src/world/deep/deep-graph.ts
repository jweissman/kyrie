import type { PlaceGraph } from '../../topology/place-graph';
import type { DeepLayout } from './deep-layout';
import type { DeepPurpose } from './deep-purposes';
import { DeepShortcuts } from './deep-shortcuts';

// A deep site as places and ways, its rooms' positions left out (DR-380): every level's rooms, the ways between them,
// and the ways down to a depth reached before, which the company makes (DeepShortcuts).
export class DeepGraph {
  static of(purpose: DeepPurpose, layout: DeepLayout): PlaceGraph {
    const rooms = layout.levels.flatMap(l => l.rooms);
    return { entry: rooms[0]!.id, places: rooms.map(r => ({ id: r.id, depth: r.level + 1 })),
      ways: [...layout.links.map(l => ({ id: l.id, a: l.a, b: l.b, kind: l.kind, minutes: l.minutes,
        ...l.oneWay ? { oneWay: true } : {} })),
      ...DeepShortcuts.ways(layout, purpose.mechanisms.shortcuts ?? []).map(w => ({ ...w, opens: 'made' as const }))] };
  }
}
