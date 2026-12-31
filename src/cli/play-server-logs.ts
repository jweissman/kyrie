import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createInterface } from 'node:readline';

type Say = (line: string) => void;

// What the play server has logged, a line to a request in words, where the log itself keeps them as data
// (src/service). A line it does not know is printed as it stands.
//   bin/kyrie play-server logs              the game's last forty lines
//   bin/kyrie play-server logs --tail       and each that comes, until it is stopped (Ctrl-C)
//   bin/kyrie play-server logs --tunnel     the tunnel's instead
//   bin/kyrie play-server logs --all        and clients' greetings, memory, sizes and ids
//   bin/kyrie play-server logs -n 200       that many
export class PlayServerLogs {
  static async show(file: string, args: readonly string[], say: Say): Promise<number> {
    const i = args.indexOf('-n'), lines = i < 0 ? '40' : args[i + 1] ?? '', all = args.includes('--all');
    if (!/^\d+$/.test(lines)) { say('-n is followed by how many lines: -n 200'); return 1; }
    if (!existsSync(file)) { say(`Nothing is logged yet: ${file} is not there.`); return 1; }
    // Followed by its name, through a log begun anew, and for no longer than this process stands. The greetings that
    // are left out are most of the log, so more is read than is asked for.
    const follow = args.includes('--tail'), last: string[] = [], more = follow || all ? 1 : 12;
    const tail = spawn('tail', ['-n', String(Number(lines) * more), ...follow ? ['-F', `--pid=${process.pid}`] : [], file],
      { stdio: ['ignore', 'pipe', 'ignore'] });
    for await (const line of createInterface({ input: tail.stdout })) {
      const told = this.said(line, all);
      if (told !== undefined) { if (follow) { say(told); } else { last.push(told); } }
    }
    last.slice(-Number(lines)).forEach(say);
    return 0;
  }
  // Who, what they did in its row's words, where it left them, and how long it took. Nothing for a client's greeting
  // that went well, unless all is asked for, which also tells whatever else was kept.
  static said(line: string, all = false): string | undefined {
    const kept = this.read(line);
    if (!kept || typeof kept.at !== 'string') { return line; }
    const { at, event, method, operation, tool, status, ms, client, as, words, act, refused, room, revision, world,
      life, place, time, fight, rpc, ...rest } = kept;
    if (event !== 'request') { return this.told([this.when(at), event, ...this.pairs(rest)]); }
    const failed = refused !== undefined || Number(status) >= 400;
    if (!all && !tool && !failed && (operation === 'mcp' || !operation)) { return undefined; }
    const did = [tool ?? (operation === 'mcp' ? rpc : operation) ?? method, words ? `"${String(words)}"` : act];
    return this.told([this.when(at), [client, as].filter(Boolean).join(' '), did.filter(Boolean).join(' '),
      failed && `REFUSED ${Number(status) >= 400 ? `${String(status)} ` : ''}${String(refused ?? '')}`,
      room && `${String(room)}${revision === undefined ? '' : ` r${String(revision)}`}`, world, life,
      [place, time, fight && 'in a fight'].filter(Boolean).join(', '), `${String(ms)} ms`, ...all ? this.pairs(rest) : []]);
  }
  private static pairs({ requestId, ...rest }: Record<string, unknown>): string[] {
    return Object.entries(requestId ? { ...rest, request: requestId } : rest)
      .map(([key, value]) => `${key}=${typeof value === 'string' ? value : JSON.stringify(value)}`);
  }
  // One line whatever a client called itself: nothing it sent is let steer the terminal.
  private static told(parts: unknown[]): string {
    return parts.filter(Boolean).map(String).join('  ').replace(/\p{Cc}+/gu, ' ');
  }
  // By this machine's clock, as the tunnel's own log is.
  private static when(at: string): string {
    const d = new Date(at), local = new Date(d.getTime() - d.getTimezoneOffset() * 60_000);
    return Number.isNaN(d.getTime()) ? at : local.toISOString().slice(0, 19).replace('T', ' ');
  }
  private static read(line: string): Record<string, unknown> | undefined {
    if (!line.startsWith('{')) { return undefined; }
    try { return JSON.parse(line) as Record<string, unknown>; } catch { return undefined; }
  }
}
