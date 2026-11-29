import { afterAll, describe, expect, it } from 'bun:test';
import { mkdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { StudioWorktree } from '../src/cli/studio/studio-worktree';

// Studio's MCP server driven as an agentic author drives it (OR-3821; the brief's §3): bin/kyrie studio mcp over
// stdio, one JSON-RPC message a line. A life begun as the page begins one, every line and row of its first frame
// traced (a file and line, or a TypeScript writer's), an act, a line found, a draft seen at once in the scene with the
// source file untouched on disk, a save refused for its target and one refused by a prose ratchet, and a save
// accepted: one clean commit in this session's own scratch Studio worktree, which is taken away after. About forty
// seconds (a drawn world begun, a worktree made): CI's suite and the night's (test/lanes.json).
const session = `spec-${process.pid}`;
class Server {
  private readonly proc = Bun.spawn(['bun', 'src/cli/kyrie.ts', 'studio', 'mcp', '--session', session],
    { stdin: 'pipe', stdout: 'pipe', stderr: 'ignore' });
  private readonly reader = this.proc.stdout.getReader();
  private pending = '';
  private serial = 0;
  async ask(method: string, params: Record<string, unknown> = {}): Promise<Record<string, unknown>> {
    const id = ++this.serial;
    void this.proc.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`);
    void this.proc.stdin.flush();
    for (;;) {
      const at = this.pending.indexOf('\n');
      if (at >= 0) {
        const line = this.pending.slice(0, at); this.pending = this.pending.slice(at + 1);
        const reply = JSON.parse(line) as { id: number; result?: Record<string, unknown>; error?: unknown };
        if (reply.id === id) { return reply.result ?? { error: reply.error }; }
        continue;
      }
      const { value, done } = await this.reader.read();
      if (done) { throw new Error('the server ended'); }
      this.pending += new TextDecoder().decode(value);
    }
  }
  async tool(name: string, args: Record<string, unknown> = {}): Promise<string> {
    const r = await this.ask('tools/call', { name, arguments: args }) as { content: { text: string }[] };
    return r.content.map(c => c.text).join('\n');
  }
  end(): void { this.proc.kill(); }
}
const server = new Server();
mkdirSync(StudioWorktree.home(), { recursive: true });
afterAll(() => {
  server.end();
  try { StudioWorktree.made(session).remove(); } catch { /* never made */ }
});
describe('Studio\'s MCP server, for an agentic author', () => {
  it('begins a life, traces its first frame, acts, finds a line, drafts it and sees it, and saves only as guarded',
    async () => {
      const hello = await server.ask('initialize', { protocolVersion: '2024-11-05', capabilities: {} });
      expect((hello.serverInfo as { name: string }).name).toBe('kyrie-studio');
      const tools = (await server.ask('tools/list')).tools as { name: string }[];
      expect(tools.map(t => t.name)).toEqual(expect.arrayContaining(['start', 'act', 'frame', 'find', 'draft', 'save']));
      const first = await server.tool('start', { seed: 'iscoed', origin: 'drove', opening: 'none' });
      expect(first).toContain('[kyr data/origins/drove/origin.kyr:');
      // Every line and row of the first frame said with where it was written, or as a writer's.
      const marks = first.split('\n').filter(l => /^ {4}\[/.test(l) || /^ {4}\(the act/.test(l));
      const told = first.split('\n').filter(l => l && !l.startsWith(' ') && !l.startsWith('#'));
      expect(marks.length).toBe(told.length);
      expect(marks.every(m => /\[(kyr|template|table) \S+:\d+|typescript/.test(m))).toBe(true);
      const talk = await server.tool('act', { command: 'drove__owain#talk' });
      expect(talk).toContain('Owain is at your side at once.');
      const file = 'data/goings-on/iscoed-drove/situation.kyr', before = readFileSync(file, 'utf8');
      const touched = statSync(file).mtimeMs;
      expect(await server.tool('find', { text: 'Owain is at your side at once.' })).toContain(`${file}:`);
      const drafted = await server.tool('draft', { line: 'Owain is at your side at once.', words: 'Owain is at your elbow.' });
      expect(drafted).toContain('Seen again in');
      expect(drafted).toContain('Owain is at your elbow. ‘What do we do?’ he asks.');
      expect([readFileSync(file, 'utf8') === before, statSync(file).mtimeMs]).toEqual([true, touched]);
      expect(await server.tool('save', { target: process.cwd() })).toContain('Refused: target:');
      const o = 'data/origins/drove/origin.kyr';
      const heavy = await server.tool('draft', { line: 'The last mile, in the dark, was the worst.', words:
        'The last mile was in the dark, and the rain came on, and the drove would not go, and it was the worst.' });
      expect(heavy).toContain('Drafted');
      expect(await server.tool('save', { message: 'heavy' })).toContain('Refused: ratchets:');
      const id = (await server.tool('drafts')).split('\n').find(l => l.startsWith(o))!.split(' ')[0]!;
      expect(await server.tool('drafts', { drop: id })).toBe('1 let go.');
      const saved = await server.tool('save', { message: 'Studio: Owain at your elbow' });
      expect(saved).toMatch(/^Saved: [0-9a-f]{40}/);
      const tree = join(StudioWorktree.home(), StudioWorktree.named(session));
      const git = (...a: string[]) => Bun.spawnSync(['git', '-C', tree, ...a]).stdout.toString().trim();
      expect(git('log', '-1', '--format=%s')).toBe('Studio: Owain at your elbow');
      expect(git('status', '--short')).toBe('');
      expect(git('show', '--stat', '--format=', 'HEAD').split('\n').map(l => l.trim().split(' ')[0]))
        .toEqual([file, 'web/bundles.generated.json', '2']);
      expect(readFileSync(join(tree, file), 'utf8')).toContain('Greets "Owain is at your elbow. \'What do we do?\'');
      expect(readFileSync(file, 'utf8')).toBe(before);
    }, 300_000);
});
