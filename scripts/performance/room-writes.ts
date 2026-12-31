#!/usr/bin/env bun
// What a command costs a room of the play service to be kept, and the room to be taken up again (OR-12121): a life at
// the start of a generated country, and one after a march that drew the country beyond it. For each: the hour that has
// the most to make ready and the hours after it, each command's time as its caller waits for it, how long its room took
// to be put into words before the first of them went to the disk, and the bytes of every file written for it; then the
// time a process begun again takes to answer for the room. One line of JSON a process, so that two trees or two ways
// of keeping can be timed in turn.
//   scripts/machine/heavy.sh bun scripts/performance/room-writes.ts [--world s0] [--hours 5] [--runs 1]
import '../../src/boot/preload';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { PlaySession } from '../../src/session/play-session';
import { GeneratedWorld } from '../../test/support/generated';
import { KeptFile } from '../../src/cli/service/kept-file';
import { PlayRecord } from '../../src/cli/service/play-record';
import { PlayService } from '../../src/cli/service/play-service';
import { FileSessionRepository } from '../../src/cli/service/session-repository';
import { Costs } from '../../src/costs';

interface Hour { ms: number; words: number; kB: Record<string, number> }
export class RoomWrites {
  private readonly service: PlayService;
  private hour?: Hour;
  private began = 0;
  private constructor(directory: string) {
    this.service = PlayService.files(directory);
    this.watch(directory);
  }
  private watch(directory: string): void {
    const repository = Reflect.get(this.service, 'repository') as FileSessionRepository;
    KeptFile.write = this.file.bind(this, directory, KeptFile.write.bind(KeptFile));
    repository.write = this.room.bind(this, repository.write.bind(repository));
  }
  private room(write: FileSessionRepository['write'], ...given: Parameters<FileSessionRepository['write']>) {
    this.began = performance.now();
    return write(...given);
  }
  // Each file written, by its kind, and when the first of them was ready to be.
  private file(directory: string, write: typeof KeptFile.write, ...given: Parameters<typeof KeptFile.write>) {
    const [path, text] = given, kind = path.slice(directory.length + 1).replace(/[0-9a-f]{64}/, 'digest');
    if (this.hour) {
      this.hour.words ||= performance.now() - this.began;
      this.hour.kB[kind] = Math.round(Buffer.byteLength(text) / 1e3);
    }
    return write(...given);
  }
  private call(operation: string, input: Record<string, unknown>): Promise<unknown> {
    return this.service.call({ operation, input }, { role: 'dm' });
  }
  private async wait(sessionId: string): Promise<Hour> {
    const { revision } = await this.call('observe', { sessionId }) as { revision: number };
    const hour: Hour = this.hour = { ms: 0, words: 0, kB: {} }, began = performance.now();
    await this.call('command', { sessionId, expectedRevision: revision, requestId: `hour-${revision}`,
      actionId: 'wait_hour' });
    hour.ms = performance.now() - began;
    this.hour = undefined;
    return hour;
  }
  private async hours(sessionId: string, n: number): Promise<{ first: Hour; after: Hour[] }> {
    const first = await this.wait(sessionId), after: Hour[] = [];
    for (let i = 0; i < n; i++) { after.push(await this.wait(sessionId)); }
    return { first, after };
  }
  // The two rooms, one led to the edge of its country.
  private async play(world: string, n: number): Promise<Record<string, unknown>> {
    const read: Record<string, unknown> = {}, character = { name: 'Wren', calling: 'warrior' };
    for (const sessionId of ['start', 'march']) {
      await this.call('start_session', { sessionId, world, character });
      if (sessionId === 'march') {
        await this.wait(sessionId);
        const live = Reflect.get(this.service, 'live') as Map<string, { runner: { session: PlaySession } }>;
        GeneratedWorld.put(live.get(sessionId)!.runner.session, 'edge_north');
      }
      read[sessionId] = await this.hours(sessionId, n);
    }
    return read;
  }
  private async resume(sessionId: string): Promise<Record<string, unknown>> {
    const mark = Costs.mark(), began = performance.now();
    await this.call('resume_session', { sessionId });
    const ms = performance.now() - began, cost = Costs.since(mark);
    return { [`${sessionId} again`]: { ms, ...Object.fromEntries((['room read', 'restored'] as const)
      .map(stage => [stage, cost[stage]?.ms ?? 0])) } };
  }
  private static given(args: string[], flag: string, or: string): string {
    const at = args.indexOf(flag);
    return at < 0 ? or : args[at + 1]!;
  }
  static async main(args: string[]): Promise<void> {
    const [how, directory, what] = args, n = Number(this.given(args, '--hours', '5'));
    const world = this.given(args, '--world', 's0');
    PlayRecord.build();
    if (how === '--play') { return console.log(JSON.stringify(await new RoomWrites(directory!).play(world, n))); }
    if (how === '--again') { return console.log(JSON.stringify(await new RoomWrites(directory!).resume(what!))); }
    for (let run = Number(this.given(args, '--runs', '1')); run > 0; run--) {
      const rooms = mkdtempSync(join(tmpdir(), 'kyrie-room-writes-'));
      try {
        for (const step of [['--play', rooms, ...args], ['--again', rooms, 'start'], ['--again', rooms, 'march']]) {
          spawnSync('bun', [import.meta.path, ...step], { stdio: 'inherit' });
        }
      } finally { rmSync(rooms, { recursive: true, force: true }); }
    }
  }
}
if (import.meta.main) { await RoomWrites.main(process.argv.slice(2)); process.exit(0); }
