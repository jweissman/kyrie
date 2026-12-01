import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { PortClaims } from './claims';

// An adventure's own support in test/ (test/support/lull.ts: Lull.start, its fixtures), read for what a spec says of
// it (scripts/spec-port.ts): how its start begins a journey (its parameters and the Journey.start it calls), and the
// folder its fixtures are in.
export interface SupportStart { params: string; journey: string }
export class PortSupport {
  readonly starts = new Map<string, SupportStart>();
  fixtures?: string;
  // Whether its play walks to a room named go:<room> (Pellam.play), as the page's own > walks to a place.
  goes = false;
  // Whether its until(watch) is the page's own wait to that watch (Sennet.until: play(`=${watch}`)).
  waits = false;
  // The test file's own classes, and those of each support it imports.
  constructor(file: string, text: string) {
    const sources = [text, ...[...text.matchAll(/^import\s+[^;]*?from\s+'(\.\/support\/[^']+)';/gm)]
      .map(m => resolve(dirname(file), `${m[1]!}.ts`)).filter(p => existsSync(p)).map(p => readFileSync(p, 'utf8'))];
    for (const source of sources) { this.read(source); }
  }
  private read(source: string): void {
    this.fixtures ??= /test\/fixtures\/([\w-]+)\//.exec(source)?.[1];
    this.goes ||= source.includes('startsWith(\'go:\')');
    this.waits ||= /async until\(watch: number\) \{\s*try \{ await this\.j\.play\(`=\$\{watch\}`\)/.test(source);
    for (const c of source.matchAll(/^(?:export )?class (\w+)/gm)) {
      const rest = source.slice(c.index);
      const start = /^ {2}static (?:async )?start\(([^)]*)\)(?:\s*:\s*[^{]+)?\s*\{/m.exec(rest);
      if (!start || start.index > (rest.slice(1).search(/^(?:export )?class /m) + 1 || Infinity)) { continue; }
      const body = PortSupport.braced(rest, start.index + start[0].length);
      const at = body.indexOf('Journey.start(');
      if (at < 0) { continue; }
      const args = PortSupport.parened(body, at + 'Journey.start('.length);
      // Shorthand properties written out ({ party } is { party: party }), so that a parameter put in stays a value.
      const written = args.replace(/\{([^{}]*)\}/g, (_o, inner: string) => `{${inner.replace(/(^|,)(\s*)(\w+)(?=\s*(,|$))/g, '$1$2$3: $3')}}`);
      this.starts.set(c[1]!, { params: start[1]!, journey: written });
    }
  }
  // A support's start, its arguments put in for its parameters: the arguments of the Journey.start it calls.
  journey(how: string, args: string[]): string[] | undefined {
    const s = this.starts.get(/^(\w+)\.start$/.exec(how)?.[1] ?? '');
    if (!s) { return undefined; }
    let call = s.journey;
    PortClaims.split(s.params).forEach((p, i) => {
      const [, name, fallback] = /^(\w+)\??(?:\s*:\s*[^=]+)?(?:\s*=\s*(.+))?$/.exec(p.trim()) ?? [];
      if (!name) { return; }
      const given = args[i] === 'undefined' ? undefined : args[i];
      call = call.replace(new RegExp(`\\b${name}\\b(?!\\s*:)`, 'g'), given ?? fallback?.trim() ?? 'undefined');
    });
    return PortClaims.split(call);
  }
  private static braced(text: string, from: number): string {
    let depth = 1, i = from;
    for (; i < text.length && depth; i++) { depth += text[i] === '{' ? 1 : text[i] === '}' ? -1 : 0; }
    return text.slice(from, i - 1);
  }
  private static parened(text: string, from: number): string {
    let depth = 1, i = from;
    for (; i < text.length && depth; i++) { depth += text[i] === '(' ? 1 : text[i] === ')' ? -1 : 0; }
    return text.slice(from, i - 1);
  }
}
