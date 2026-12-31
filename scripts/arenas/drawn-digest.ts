import '../../src/boot/preload';
import { FloorPlanner, PlanInk, PlanRelief, StructurePlan, type FloorPlan, type Structure } from 'kyr-cartographer';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { Floors } from '../../packages/kyr-cartographer/test/floors';
import { RoomUses } from '../../src/topology/room-uses';
import { FloorPlans } from '../../src/topology/floor-plans';
import { GreatStood } from '../../test/support/great-stood';
import { WrittenFloors } from '../../test/support/written-floors';
import { LaidRecords, type Laying } from '../../src/topology/laid-records';

// Everything the game and the drawer's own tests draw today, as one digest for each, so that a change to the drawer can
// be shown to change nothing: `bun scripts/arenas/drawn-digest.ts <file>` writes them, or says which differ from it.
class Drawn {
  private static readonly unit = 6;
  readonly by: Record<string, string> = {};
  private static hash(...parts: (string | Uint8ClampedArray<ArrayBuffer>)[]): string {
    const hasher = new Bun.CryptoHasher('sha256');
    for (const part of parts) { hasher.update(part); }
    return hasher.digest('hex').slice(0, 16);
  }
  // The plan as plain values, its lines, and, of so many of them, its painting.
  plan(name: string, plan: FloorPlan, painted: boolean): void {
    const rgba = painted && plan.rooms.length ? new PlanRelief(plan, Drawn.unit).picture(plan.rooms[0]!.id).rgba : '';
    const lines = JSON.stringify(PlanInk.marks(plan, { names: {}, size: 12 }));
    // Why a thing stands where it does is told beside it, and is no part of what is drawn.
    const { fixtures } = plan, told = { ...plan, fixtures: fixtures.map(({ why: _, ...f }) => f) };
    this.by[name] = Drawn.hash(JSON.stringify(told), lines, rgba);
  }
  record(name: string, record: Structure, painted: boolean): void {
    this.by[`${name} record`] = Drawn.hash(JSON.stringify(record));
    for (const floor of new Set(record.rooms.map(r => r.floor ?? 0))) {
      this.plan(`${name} ${floor}`, StructurePlan.of(record, { floor }), painted);
    }
  }
  private static file(this: void, path: string): Promise<string> { return Bun.file(path).text(); }
  static async all(): Promise<Record<string, string>> {
    const drawn = new Drawn();
    for (let n = 0; n < 200; n++) { drawn.plan(`floor ${n}`, FloorPlanner.plan(Floors.asked(n, RoomUses.book), RoomUses.book), n < 40); }
    for (const [i, { name, graph, floor, cells }] of WrittenFloors.all().entries()) {
      drawn.plan(`written ${name}`, FloorPlans.of(graph, { seed: name, floor, cells }), i % 12 === 0);
    }
    for (const dir of ['packages/kyr-cartographer/test/structures', 'data/structures']) {
      for (const f of readdirSync(dir).filter(f => f.endsWith('.json')).sort()) {
        drawn.record(`${dir}/${f}`, JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')) as Structure, true);
      }
    }
    for (const kind of ['castle', 'abbey', 'academy']) {
      const laying = JSON.parse(await Drawn.file(`data/structures/laid/${kind}.json`)) as Laying;
      for (let n = 0; n < 6; n++) { drawn.record(`laid ${kind} ${n}`, await LaidRecords.of(laying, `key ${n}`, Drawn.file), n < 3); }
      for (const [i, one] of GreatStood.drawn(kind).entries()) {
        const stood = GreatStood.stood(one, i + 1, { kind, land: 'forest', principle: 'one', theme: 'dungeon' });
        if (stood) { drawn.record(`stood ${kind} ${i}`, stood, i % 50 === 0); }
      }
    }
    return drawn.by;
  }
}
const kept = process.argv[2];
if (!kept) { throw new Error('Say the file the digests are kept in'); }
const now = await Drawn.all(), all = Object.keys(now);
if (existsSync(kept)) {
  const was = JSON.parse(readFileSync(kept, 'utf8')) as Record<string, string>;
  const differ = [...new Set([...all, ...Object.keys(was)])].filter(name => was[name] !== now[name]);
  console.log(`${all.length} drawn, ${differ.length} otherwise than before${differ.length ? `: ${differ.slice(0, 12).join('; ')}` : ''}`);
  process.exitCode = differ.length ? 1 : 0;
} else { writeFileSync(kept, JSON.stringify(now, null, 1)); console.log(`${all.length} drawn, kept in ${kept}`); }
