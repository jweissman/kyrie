#!/usr/bin/env bun
// What rooms of the play service cost, opened from one generated country (DR-467): the country prepared with the first,
// each room after it (the last for another character), what they hold on disk, the first command answered in one and
// those after it, and the memory each holds; then the service stopped, and each taken up again from its file by a
// process of its own. The stages beside a room's opening say what was made again for it: a country drawn (drawing), its
// stories placed (kits), its modules installed (install). The machine's load is said with each.
//   scripts/machine/heavy.sh bun scripts/performance/rooms.ts [--world s0] [--apart]
//   --apart: each room given a country of its own, as before the service kept them
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync, statSync } from 'node:fs';
import { loadavg, tmpdir } from 'node:os';
import { join } from 'node:path';
import { heapStats } from 'bun:jsc';
import { PlayRecord } from '../../src/cli/service/play-record';
import { PlayService } from '../../src/cli/service/play-service';
import { Costs } from '../../src/costs';

export class Rooms {
  private static readonly wren = { name: 'Wren', calling: 'warrior' };
  private static readonly rooms = { a: this.wren, b: this.wren, c: { name: 'Fen', ancestry: 'elf', calling: 'ranger' } };
  private static readonly later = 5;
  private readonly service: PlayService;
  constructor(private readonly directory: string, private readonly world: string, private readonly apart: boolean) {
    this.service = PlayService.files(directory);
  }
  private call(operation: string, input: Record<string, unknown>): Promise<unknown> {
    return this.service.call({ operation, input }, { role: 'dm' });
  }
  private static heap(): number { Bun.gc(true); Bun.gc(true); return heapStats().heapSize / 1048576; }
  private static said(what: string, ms: number, after: string): void {
    console.log(`${what.padEnd(26)} ${ms.toFixed(0).padStart(6)} ms  ${after}  load ${loadavg()[0]!.toFixed(1)}`);
  }
  private static async timed(what: string, work: () => Promise<unknown>): Promise<void> {
    const before = this.heap(), mark = Costs.mark(), began = performance.now();
    await work();
    const ms = performance.now() - began, cost = Costs.since(mark);
    const stages = (['drawing', 'kits', 'install'] as const).map(s => `${s} ${cost[s]?.n ?? 0}`).join(', ');
    this.said(what, ms, `${(this.heap() - before).toFixed(0).padStart(4)} MB  ${stages}`);
  }
  private static mb(bytes: number): string { return (bytes / 1e6).toFixed(2); }
  // What is kept of the rooms so far: every file under their directory.
  private disk(rooms: number): void {
    const files = readdirSync(this.directory, { recursive: true, encoding: 'utf8' })
      .map(f => ({ f, at: statSync(join(this.directory, f)) })).filter(({ at }) => at.isFile());
    const whole = files.reduce((n, { at }) => n + at.size, 0);
    console.log(`  on disk, ${rooms} room${rooms > 1 ? 's' : ''}: ${Rooms.mb(whole)} MB (${files.map(({ f, at }) =>
      `${f.replace(/([0-9a-f]{8})[0-9a-f]{56}/, '$1…')} ${Rooms.mb(at.size)}`).join(', ')})`);
  }
  async open(): Promise<void> {
    for (const [i, [sessionId, character]] of Object.entries(Rooms.rooms).entries()) {
      if (this.apart) { Reflect.set(this.service, 'countries', undefined); }
      await Rooms.timed(`room ${sessionId} opened`, () => this.call('start_session', { sessionId, world: this.world, character }));
      this.disk(i + 1);
    }
    await this.hours('b');
  }
  async resume(): Promise<void> {
    for (const sessionId of Object.keys(Rooms.rooms)) {
      await Rooms.timed(`room ${sessionId} taken up`, () => this.call('resume_session', { sessionId }));
    }
    await this.hours('a');
  }
  // An hour waited, and the same again: the median of those after the first, which has the most to make ready.
  private async hours(sessionId: string): Promise<void> {
    const { revision } = await this.call('observe', { sessionId }) as { revision: number };
    await Rooms.timed(`first command, room ${sessionId}`, () => this.hour(sessionId, revision));
    const took: number[] = [];
    for (let at = 1; at <= Rooms.later; at++) {
      const began = performance.now();
      await this.hour(sessionId, revision + at);
      took.push(performance.now() - began);
    }
    took.sort((a, b) => a - b);
    Rooms.said(`later command, room ${sessionId}`, took[took.length >> 1]!, `median of ${took.length}`);
  }
  private hour(sessionId: string, expectedRevision: number): Promise<unknown> {
    return this.call('command', { sessionId, expectedRevision, requestId: `hour-${sessionId}-${expectedRevision}`,
      actionId: 'wait_hour' });
  }
  static async main(args: string[]): Promise<void> {
    const at = args.indexOf('--world'), world = at < 0 ? 's0' : args[at + 1]!, [again] = /^\//.exec(args[0] ?? '') ? args : [];
    PlayRecord.build();
    if (again) { return new Rooms(again, world, false).resume(); }
    const directory = mkdtempSync(join(tmpdir(), 'kyrie-rooms-'));
    try {
      await new Rooms(directory, world, args.includes('--apart')).open();
      spawnSync('bun', [import.meta.path, directory], { stdio: 'inherit' });
    } finally { rmSync(directory, { recursive: true, force: true }); }
  }
}
if (import.meta.main) { await Rooms.main(process.argv.slice(2)); process.exit(0); }
