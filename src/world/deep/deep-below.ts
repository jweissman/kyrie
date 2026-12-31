import below from '../../../data/generation/deep/below.json';
import text from '../../../data/generation/deep/below.kyrt' with { type: 'text' };
import { KyrTemplates } from '../kyr-template';
import { Draw } from '../land/draw';
import type { DeepLayout, DeepLevel, DeepRoom } from './deep-layout';
import type { DeepConnector, DeepGroup, DeepLevelSpec, DeepPurpose, DeepRole } from './deep-purposes';
import { DeepRooms } from './deep-rooms';
import { DeepDanger } from './deep-danger';
import { DeepCarried } from './deep-carried';
import { DeepSounds } from './deep-sounds';

// The levels below the bottom of a deep site's makers' works (data/generation/deep/below.json; OR-1622: the reference
// dungeon had no level below the grave, and was spent by the fourth expedition). The reference game's deep place is
// one dungeon of descents: past its makers' last level, the old dark they dug down to, and below that the floors of
// the deep itself (the owner's play of 5 December: "6+ floors of combat and caches and puzzles and traps"), two drawn
// per world from the file's repertoire of floors, in a drawn order, by the site's key. Each is written as the makers'
// levels are, by the same generator (DeepLayouts, DeepPacing, DeepRooms): its rooms by role, its dwellers and its
// worst drawn for its depth, its treasure of that depth's tier, a riddle and a trap it is sure of. Its den is its
// warden's, a band of serious resistance a level stronger each floor down (DeepDanger), lying on a hoard rolled on
// Deem's `carried` template (DeepCarried, the `hoard` kind), set down where the warden falls; past the den, the
// way down and what is heard from it (the reason to go on); off its spine, a camp no band keeps, with a climb back up
// to the first stair.
// Drawn by keys of their own, apart from the levels above, so that they are as they were.
// A warden: its kind of creature said with it (the sound it makes), as the deep's sounds read it.
export interface Warden extends DeepGroup {
  kind: string; weight?: number; precaution?: { at: string; item: string; sign: string };
}
type Spec = DeepLevelSpec & { warden: string };
interface Floor extends Spec {
  way: { kind: string; minutes: number; names: string[] }; climb: string[]; heard: string;
  roles: Record<string, DeepRole>; dwellers: DeepGroup[]; elites: DeepGroup[]; wardens: Warden[];
}
// A warden as it was drawn for a level: the den it keeps, its id and its level, and the key's part it was drawn by.
interface Kept { spec: Spec; salt: string; level: DeepLevel; den: DeepRoom; warden: Warden; id: string; rank: number }
interface Below {
  level: Spec; roles: Record<string, DeepRole>; lead: string;
  dwellers: DeepGroup[]; elites: DeepGroup[]; wardens: Warden[]; hoard: { seen: string; said: string };
  floors: Floor[];
}
export class DeepBelow {
  static readonly file = below as unknown as Below;
  static readonly q = JSON.stringify;
  static readonly template = KyrTemplates.parse(text);
  // How many of the repertoire's floors lie below the old dark.
  static readonly deeper = 2;
  // The floors below the old dark, for a site's key, in their order down; none without a key.
  static floors(key?: string): Floor[] {
    return key ? new Draw(`${key}:below:floors`).shuffle([...this.file.floors]).slice(0, this.deeper) : [];
  }
  // The purpose with its levels below: the file's level after the makers' last, reached from the room the purpose
  // names, then the site's floors, each reached from the den of the one above; their dwellers and their worst at their
  // depths. A purpose that names no way down is as it was.
  static extend(purpose: DeepPurpose, key?: string): DeepPurpose {
    const way = purpose.below, bottom = purpose.levels.at(-1);
    if (!way || !bottom) { return purpose; }
    const f = this.file, depth = purpose.levels.length, floors = this.floors(key);
    const specs = floors.map(({ shaped, down, safe, assured, ...fl }) => ({ id: fl.id, names: fl.names, spine: fl.spine,
      purpose: fl.purpose, landmark: fl.landmark, gate: fl.gate, warden: fl.warden, ...shaped ? { shaped } : {},
      ...down ? { down } : {}, ...safe ? { safe } : {}, ...assured ? { assured } : {} }));
    const above: Spec[] = [f.level, ...specs];
    const downs: DeepConnector[] = floors.map((fl, n) => ({ kind: fl.way.kind, from: [above[n]!.id, above[n]!.down!],
      to: [fl.id, fl.spine[0]!], minutes: fl.way.minutes, names: fl.way.names }));
    // The climb from each floor's camp back up: one way, up only, a shortcut once found, and one level, as every way
    // below ground goes (OR-9201: it had climbed straight to the foot of the makers' first stair, from four and five
    // levels below it), to the room the floor above goes down to it from.
    const climbs: DeepConnector[] = floors.map((fl, n) => ({ kind: 'climb', from: [fl.id, fl.safe!],
      to: [above[n]!.id, above[n]!.down!], minutes: 30, names: fl.climb, oneWay: true }));
    return { ...purpose, levels: [...purpose.levels, f.level, ...specs],
      connectors: [...purpose.connectors, { kind: way.kind, from: [bottom.id, way.from],
        to: [f.level.id, f.level.spine[0]!], minutes: way.minutes, names: way.names }, ...downs, ...climbs],
      roles: { ...Object.assign({}, ...floors.map(fl => fl.roles)) as Record<string, DeepRole>, ...f.roles,
        ...purpose.roles },
      dwellers: [...purpose.dwellers, { depth, groups: f.dwellers },
        ...floors.map((fl, n) => ({ depth: depth + 1 + n, groups: fl.dwellers }))],
      elites: [...purpose.elites ?? [], { depth, groups: f.elites },
        ...floors.map((fl, n) => ({ depth: depth + 1 + n, groups: fl.elites }))],
      ...floors.length ? { rest: [...purpose.rest ?? [], ...floors.map(fl => fl.safe!)] } : {} };
  }
  // Each level's warden, in its den, the hoard it lies on, and what is heard from its way down.
  static lines(purpose: DeepPurpose, layout: DeepLayout, key: string): string[] {
    if (!purpose.below) { return []; }
    const floors = this.floors(key), specs = [this.file.level, ...floors], kept = this.wardens(purpose, layout, key);
    return specs.flatMap((spec, n) => [
      ...kept.filter(w => w.spec === spec).flatMap(w => this.warden(w, { purpose, layout, key })),
      ...n ? this.lead(layout, specs[n - 1]!, floors[n - 1]!.heard) : []]);
  }
  // The warden drawn for each level below the makers' works, a level stronger each floor down, and the den it keeps.
  static wardens(purpose: DeepPurpose, layout: DeepLayout, key: string): Kept[] {
    if (!purpose.below) { return []; }
    const f = this.file;
    const specs: { spec: Spec; wardens: Warden[]; salt: string }[] = [{ spec: f.level, wardens: f.wardens, salt: 'below' },
      ...this.floors(key).map(fl => ({ spec: fl, wardens: fl.wardens, salt: `below:${fl.id}` }))];
    return specs.flatMap(({ spec, wardens, salt }) => {
      const level = this.level(layout, spec), den = level?.rooms.find(r => r.role === spec.warden);
      if (!level || !den) { return []; }
      // The five dragons share the two chances in three the old dark gave its first two lineages.
      const warden = new Draw(`${key}:${salt}:warden`).weighted(wardens.map(w => [w, w.weight ?? 1] as const));
      return [{ spec, salt, level, den, warden, id: this.keeper(level), rank: DeepDanger.leader(level.index) }];
    });
  }
  // Who keeps a level's den.
  static keeper(level: DeepLevel): string { return `${level.id}_warden`; }
  static level(layout: DeepLayout, spec: DeepLevelSpec): DeepLevel | undefined {
    return layout.levels.find(l => l.id === `${layout.site}_${spec.id}`);
  }
  private static warden(kept: Kept, at: { purpose: DeepPurpose; layout: DeepLayout; key: string }): string[] {
    const { layout, key } = at, { level, den, warden: w, id } = kept;
    const hoard = `${level.id}_hoard`, varied = (w.variations ?? []).map(v => ` Variant ${v}.`).join('');
    return [...KyrTemplates.group(this.template, 'warden', { id, label: w.label, den: den.id, role: w.role,
      species: String(w.species), varied, count: String(w.count),
      rank: String(kept.rank),
      temperament: w.temperament, hoard, within: level.id, seen: this.file.hoard.seen }, 'deep below'),
    ...this.precaution(kept, at.purpose),
    ...DeepSounds.lines(layout, { id, room: den.id, temperament: w.temperament, elite: true, kind: w.kind }),
    ...DeepCarried.lines(this.hoard(kept, at.purpose, key))];
  }
  // What a warden lies on, as it is rolled.
  static hoard({ id, salt, level }: Kept, purpose: DeepPurpose, key: string): Parameters<typeof DeepCarried.lines>[0] {
    return { id, beyond: `${level.id}_hoard`, purpose, key: `${key}:${salt}:hoard`, kind: 'hoard', depth: level.index,
      said: this.file.hoard.said };
  }
  // The sign and the find follow the same draw as the warden. Taking the find retires the directions to it.
  private static precaution({ warden, level, spec, id }: Kept, purpose: DeepPurpose): string[] {
    const clue = warden.precaution;
    if (!clue) { return []; }
    const entry = level.rooms.find(r => r.role === spec.spine[0]), side = level.rooms.find(r => r.role === clue.at);
    if (!entry || !side) { throw new Error(`Missing room for ${id}'s precaution`); }
    return KyrTemplates.group(this.template, 'precaution', { id, entry: entry.id, room: side.id,
      sign: this.q(clue.sign), name: this.q(DeepRooms.called(clue.item, purpose)), kind: clue.item }, 'deep below');
  }
  // What is seen and heard at a level's way down once its warden is fallen: the floor below calling.
  private static lead(layout: DeepLayout, spec: Spec, heard: string): string[] {
    const level = this.level(layout, spec), room = level?.rooms.find(r => r.role === spec.down);
    if (!level || !room) { return []; }
    return KyrTemplates.group(this.template, 'lead', { id: `${level.id}_lead`, room: room.id,
      warden: this.keeper(level), said: this.file.lead.replace('{lead}', heard) }, 'deep below');
  }
}
