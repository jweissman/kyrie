#!/usr/bin/env bun
// A kept walk's lines restated where the town's ways have moved (ways follow topology, 9 December: a shop's door opens
// off the market street, the boat-sheds off the waterside, not off the green). Played line by line as meant (AsMeant);
// a line refused where the company stands is restated as a player walking it would take it: the ways to where the walk
// had stood for it (`--at`, the places the walk stood at before each line, as the code before the move played it), each
// a line of its own, then the line; a way out to the green that now comes out at its quarter's heart, to there; a walk
// about the town to a place the company has not yet seen the way to (travel:), by its ways. A line refused still, or
// one the walk's play had refused before the move (the --at file's `refused`, by index), is kept as it was. The file
// is written again in place, its comments kept.
//   bun scripts/restate-walk.ts <lines file> --at <{ at: places, refused: indices }.json> [play arguments…]
import '../src/boot/preload';
import { readFileSync, writeFileSync } from 'node:fs';
import { PlayTool } from '../src/cli/play-tool';
import { Runner } from '../src/cli/runner';
import { AsMeant } from '../test/support/as-meant';
import type { PlaySession } from '../src/session/play-session';

class RestateWalk {
  constructor(private readonly s: PlaySession, private readonly r: Runner,
    private readonly walked: { stood: (string | null)[] }) {}
  static go(p: string, to: string): string { return JSON.stringify({ act: `go(${p},${to})` }); }
  private here(): string { return this.s.campaign.world.one('at', 'party') ?? ''; }
  // The shortest way from here to a place, by the world's ways (each passage and the place it goes to): four at most.
  private route(to: string): [string, string][] | undefined {
    const from = this.here(), back = new Map<string, [string, string]>([[from, ['', '']]]), queue = [from];
    const connects = this.s.campaign.world.related('connects');
    while (queue.length && !back.has(to)) {
      const at = queue.shift()!;
      for (const c of connects.filter(x => x.args[1] === at)) {
        const [p, , n] = c.args as [string, string, string];
        if (!back.has(n)) { back.set(n, [at, p]); queue.push(n); }
      }
    }
    if (!back.has(to)) { return undefined; }
    const steps: [string, string][] = [];
    for (let at = to; at !== from; at = back.get(at)![0]) { steps.unshift([back.get(at)![1], at]); }
    return steps.length <= 4 ? steps : undefined;
  }
  // Each line asked in turn; none refused, or the first refusal.
  private async asked(lines: string[]): Promise<boolean> {
    for (const l of lines) { if ('error' in await AsMeant.ask(this.r, l)) { return false; } }
    return true;
  }
  // The first of the restatements the world takes (each tried from where the last left the company).
  async tried(ways: string[][]): Promise<string[] | undefined> {
    for (const way of ways) { if (await this.asked(way)) { return way; } }
    return undefined;
  }
  // How a refused line may be restated, each way its steps, then itself (or what it now is).
  restated(line: string, i: number): string[][] {
    const act = (JSON.parse(line) as { act?: string }).act ?? '', go = RestateWalk.go, stood = this.walked.stood[i];
    const travel = /^travel:(.+)$/.exec(act)?.[1];
    const town = travel && this.route(travel);
    // A walk about the town to the place it opens off, where there is one, then its way: as long as the walk was.
    if (town) {
      return [town.length > 1 ? [JSON.stringify({ act: `travel:${town.at(-2)![1]}` }), go(...town.at(-1)!)] : [],
        town.map(([p, n]) => go(p, n))].filter(x => x.length);
    }
    const way = /^go\(([^,]+),([^)]+)\)$/.exec(act);
    if (way) {
      const [, p, to] = way as unknown as [string, string, string];
      const sides = this.s.campaign.world.related('connects').filter(c => c.args[0] === p).map(c => c.args[1]!);
      const near = stood && sides.includes(stood) ? stood : sides.find(x => x !== to);
      const far = sides.includes(to) ? to : sides.find(x => x !== near);
      const steps = near === this.here() ? [] : near && this.route(near);
      return steps && far ? [[...steps.map(([q, n]) => go(q, n)), go(p, far)]] : [];
    }
    const steps = stood && stood !== this.here() ? this.route(stood) : undefined;
    return steps ? [[...steps.map(([q, n]) => go(q, n)), line]] : [];
  }
  static async main(argv: string[]): Promise<void> {
    const [file, flag, wheres, ...args] = argv;
    if (!file || flag !== '--at' || !wheres) { throw new Error('usage: bun scripts/restate-walk.ts <file> --at <json> [args…]'); }
    const { at: stood, refused } = JSON.parse(readFileSync(wheres, 'utf8')) as { at: (string | null)[]; refused: number[] };
    const { journey } = await PlayTool.start(PlayTool.parse(args));
    const r = new Runner(journey.session), walk = new RestateWalk(journey.session, r, { stood }), out: string[] = [];
    let restated = 0, i = 0;
    for (const line of readFileSync(file, 'utf8').split('\n')) {
      if (!line.trim() || line.startsWith('#')) { out.push(line); continue; }
      const said = await AsMeant.ask(r, line), n = i++;
      if (!('error' in said) || refused.includes(n)) { out.push(line); continue; }
      const lines = await walk.tried(walk.restated(line, n));
      if (lines) {
        out.push(...lines); restated++;
        console.log(`restated ${n} ${line} → ${lines.join(' ')}`);
      } else {
        out.push(line); console.log(`kept, refused: ${n} ${line} (${said.error.slice(0, 80)})`);
      }
    }
    writeFileSync(file, out.join('\n'));
    console.log(`${file}: ${restated} lines restated`);
  }
}
await RestateWalk.main(process.argv.slice(2));
