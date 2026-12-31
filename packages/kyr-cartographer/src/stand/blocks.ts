import { BlockCourts } from './block-courts';
import { BlockQuads } from './block-quads';
import { BlockTowns } from './block-towns';
import { BlockWalks } from './block-walks';
import { BlockWards } from './block-wards';
import { Dice } from '../relief/dice';
import type { StandGraph } from './stand-graph';
import type { Block } from './stand-types';

// Which rooms of a place stand up together, found by how they are joined: rooms in a ring stand about open ground; what
// is come in by has its hall and its guards; and a room with others that are come to from it alone has them in a row.
export class Blocks {
  private readonly used = new Set<string>();
  private readonly found = new Map<string, Block>();
  private constructor(private readonly graph: StandGraph, private readonly seed: number) {
    const castle = BlockWards.of(graph, new Dice(seed * 5003 + 29));
    if (castle) { this.take(castle); }
    const town = BlockTowns.of(graph, new Dice(seed * 4001 + 17));
    if (town) { this.take(town); }
    const quads = this.quads();
    this.rings(); this.terraces(); this.gate(quads ? new Dice(seed * 6007 + 5).next() : 0);
    for (const id of graph.order.slice(1)) { this.suite(id); }
  }
  // Each by the room it is come to by.
  static of(graph: StandGraph, seed: number): ReadonlyMap<string, Block> { return new Blocks(graph, seed).found; }
  private take(block: Block): void {
    this.found.set(block.first, block);
    for (const id of block.at.keys()) { this.used.add(id); }
  }
  // Several courts, each with its ranges, that are come to from one greater or from a walk: they stand as one.
  private quads(): boolean {
    const { graph } = this, rings = graph.rings();
    const own = new Map(rings.filter(r => r.length === 5 && graph.room.get(r[0]!)!.open).map(r => [r[0]!, r] as const));
    const quads = new BlockQuads(graph, own, new Dice(this.seed * 7919 + 13));
    const pair = rings.find(r => r.length === 3 && r.slice(1).every(id => own.has(id)));
    const square = pair && quads.whole(() => quads.square(pair[0]!, [pair[1]!, pair[2]!]));
    if (square) { this.take(square); return true; }
    const walks = graph.order.filter(id => graph.room.get(id)!.walk && graph.kids(id).some(k => own.has(k)));
    const row = walks.length > 1 && quads.whole(() => quads.row(walks));
    if (row) { this.take(row); }
    return !!row;
  }
  private rings(): void {
    const { graph } = this, late = new Map(graph.order.map((id, i) => [id, i]));
    // One within another is built before it.
    for (const ring of graph.rings().sort((p, q) => late.get(q[0]!)! - late.get(p[0]!)!)) {
      if (ring.slice(1).some(id => this.used.has(id)) || this.used.has(ring[0]!)) { continue; }
      const block = this.ring(ring);
      if (block) { this.take(block); }
    }
  }
  private ring(ring: readonly string[]): Block | undefined {
    const { graph } = this, room = graph.room;
    if (ring.length === 4 && ring.every(id => room.get(id)!.walk)) { return BlockWalks.cloister(graph, ring); }
    if (ring.length === 6 && ring.every((id, i) => i === 2 || i === 4 ? room.get(id)!.per : room.get(id)!.walk)) {
      return BlockWalks.houses(graph, ring);
    }
    const roofed = ring.slice(1).filter(id => !room.get(id)!.open).length;
    if (!room.get(ring[0]!)!.open || ring.length < 4 || ring.length > 7 || roofed < 3) { return undefined; }
    const within = new Map(graph.kids(ring[0]!).flatMap(id => this.found.has(id) ? [[id, this.found.get(id)!]] : []));
    for (const id of within.keys()) { this.found.delete(id); }
    return BlockCourts.court(graph, ring, within);
  }
  // Open ground with one walk over it and another over that.
  private terraces(): void {
    const { graph, used } = this;
    for (const g of graph.order.filter(id => graph.room.get(id)!.open)) {
      const m = this.walk(g), h = m && this.walk(m);
      if (m && h && ![g, m, h, ...graph.kids(g)].some(id => used.has(id))) {
        this.take(BlockWalks.terraces(graph, [g, m, h]));
      }
    }
  }
  private walk(from: string): string | undefined {
    return this.graph.kids(from).find(id => this.graph.room.get(id)!.walk);
  }
  private gate(front: number): void {
    const { graph, used } = this, { root } = graph, [hall] = graph.kids(root);
    if (hall === undefined || !graph.alone(root) || used.has(root) || used.has(hall)) { return; }
    const arms = graph.kids(hall).filter(id => graph.alone(id));
    if (arms.length === 2) {
      this.take(BlockCourts.gatehouse(graph, [root, hall, arms[0]!, arms[1]!], Math.floor(front * 4)));
    }
  }
  private suite(hub: string): void {
    const { graph, used } = this, { open, round, apse, walk } = graph.room.get(hub)!;
    if (used.has(hub) || open || round || apse || walk) { return; }
    const ids = graph.kids(hub).filter(id => graph.alone(id) && !used.has(id));
    if (ids.length < 2 || ids.some(id => graph.room.get(id)!.round || graph.room.get(id)!.open)) { return; }
    this.take(BlockCourts.suite(graph, hub, ids));
  }
}
