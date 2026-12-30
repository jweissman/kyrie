import { existsSync } from 'node:fs';

type Say = (line: string) => void;

// What the play server has logged, a line to a request in words, where the log itself keeps them as data
// (src/service). A line it does not know is printed as it stands.
//   bin/kyrie play-server logs              the game's last forty lines
//   bin/kyrie play-server logs --tail       and each that comes, until it is stopped (Ctrl-C)
//   bin/kyrie play-server logs --tunnel     the tunnel's instead
//   bin/kyrie play-server logs -n 200       that many
export class PlayServerLogs {
  static async show(file: string, args: readonly string[], say: Say): Promise<number> {
    const i = args.indexOf('-n'), lines = i < 0 ? '40' : args[i + 1] ?? '';
    if (!/^\d+$/.test(lines)) { say('-n is followed by how many lines: -n 200'); return 1; }
    if (!existsSync(file)) { say(`Nothing is logged yet: ${file} is not there.`); return 1; }
    // Followed by its name, through a log begun anew, and for no longer than this process stands.
    const follow = args.includes('--tail') ? ['-F', `--pid=${process.pid}`] : [];
    const tail = Bun.spawn(['tail', '-n', lines, ...follow, file], { stdout: 'pipe', stderr: 'ignore' });
    const text = new TextDecoder();
    let rest = '';
    for await (const some of tail.stdout) {
      const whole = (rest + text.decode(some, { stream: true })).split('\n');
      rest = whole.pop()!;
      for (const line of whole) { say(this.said(line)); }
    }
    if (rest) { say(this.said(rest)); }
    return tail.exited;
  }
  static said(line: string): string {
    const kept = this.read(line);
    if (!kept || typeof kept.at !== 'string') { return line; }
    const { at, event, method, operation, tool, status, ms, rssMb, ...more } = kept;
    delete more.requestId;
    const what = event === 'request' ? [tool ?? operation ?? method, status, `${String(ms)} ms`, `${String(rssMb)} MB`] : [event];
    return [this.when(at), ...what, ...Object.entries(more).map(([key, value]) => `${key}=${
      typeof value === 'string' ? value : JSON.stringify(value)}`)].map(String).join('  ');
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
