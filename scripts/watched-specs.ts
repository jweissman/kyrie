import { readFileSync } from 'node:fs';
import { Glob } from 'bun';

// The specs that play: those that start a session, a tiny world or a life; none that wants a browser or pictures, and
// none kept at over a minute and a half, which watched would take three.
export class WatchedSpecs {
  static readonly plays =
    /Tiny\.start|PlaySession|HonestPlayer|FirstHour|Journey|Glanced|EngineHost|ToldWalk|GoldRounds/;
  static readonly longest = 90000;
  static part(n: number, of: number): string[] {
    const kept = JSON.parse(readFileSync('test/timings.json', 'utf8')) as { files?: Record<string, number> };
    const ms = Object.assign({}, ...Object.values(kept).filter(v => typeof v === 'object')) as Record<string, number>;
    const parts = Array.from({ length: of }, () => ({ ms: 0, files: [] as string[] }));
    for (const f of [...new Glob('test/**/*.test.ts').scanSync('.')]
      .filter(x => !/browser|images|webkit/.test(x) && (ms[x] ?? 1000) <= this.longest
        && this.plays.test(readFileSync(x, 'utf8')))
      .sort((a, b) => (ms[b] ?? 1000) - (ms[a] ?? 1000) || a.localeCompare(b))) {
      const least = parts.reduce((a, b) => b.ms < a.ms ? b : a);
      least.ms += ms[f] ?? 1000; least.files.push(f);
    }
    return parts[n - 1]!.files;
  }
}
