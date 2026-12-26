#!/usr/bin/env bun
// What rooms of the play service cost, opened from one generated country (DR-467): the country prepared with the first,
// each room after it, the first command answered in one, and the memory each holds; then the service stopped, and each
// taken up again from its file by a process of its own. The stages beside a room's opening say what was made again for
// it: a country drawn (drawing), its stories placed (kits), its modules installed (install).
//   scripts/machine/heavy.sh bun scripts/performance/rooms.ts [--world s0] [--apart]
//   --apart: each room given a country of its own, as before the service kept them
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { heapStats } from 'bun:jsc';
import { PlayRecord } from '../../src/cli/service/play-record';
import { PlayService } from '../../src/cli/service/play-service';
import { Costs } from '../../src/costs';

export class Rooms {
  private static readonly rooms = ['a', 'b', 'c'];
  private readonly service: PlayService;
  constructor(directory: string, private readonly world: string, private readonly apart: boolean) {
    this.service = PlayService.files(directory);
  }
  private call(operation: string, input: Record<string, unknown>): Promise<unknown> {
    return this.service.call({ operation, input }, { role: 'dm' });
  }
  private static heap(): number { Bun.gc(true); Bun.gc(true); return heapStats().heapSize / 1048576; }
  private static async timed(what: string, work: () => Promise<unknown>): Promise<void> {
    const before = this.heap(), mark = Costs.mark(), began = performance.now();
    await work();
    const ms = performance.now() - began, cost = Costs.since(mark);
    const stages = (['drawing', 'kits', 'install'] as const).map(s => `${s} ${cost[s]?.n ?? 0}`).join(', ');
    console.log(`${what.padEnd(24)} ${ms.toFixed(0).padStart(6)} ms  ${(this.heap() - before).toFixed(0).padStart(4)} MB  ${stages}`);
  }
  async open(): Promise<void> {
    for (const sessionId of Rooms.rooms) {
      if (this.apart) { Reflect.set(this.service, 'countries', undefined); }
      await Rooms.timed(`room ${sessionId} opened`, () => this.call('start_session',
        { sessionId, world: this.world, character: { name: 'Wren', calling: 'warrior' } }));
    }
    await this.hour('b');
  }
  async resume(): Promise<void> {
    for (const sessionId of Rooms.rooms) {
      await Rooms.timed(`room ${sessionId} taken up`, () => this.call('resume_session', { sessionId }));
    }
    await this.hour('a');
  }
  private async hour(sessionId: string): Promise<void> {
    const { revision } = await this.call('observe', { sessionId }) as { revision: number };
    await Rooms.timed(`first command, room ${sessionId}`, () => this.call('command',
      { sessionId, expectedRevision: revision, requestId: `hour-${sessionId}`, actionId: 'wait_hour' }));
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
