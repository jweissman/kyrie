import { Studio } from './studio';
import { StudioTools } from './studio-tools';

interface Rpc { jsonrpc: '2.0'; id?: number | string | null; method: string; params?: Record<string, unknown> }

// Studio's MCP server (OR-3821): the Model Context Protocol over stdio, one JSON-RPC message a line, for an agentic
// author. It answers initialize, ping, tools/list and tools/call (StudioTools), one request at a time in the order
// asked; a tool that fails answers with its error as the tool's result (isError), never by ending the server. Its
// stdout is the protocol's alone: whatever the engine says on the console goes to stderr.
//   bin/kyrie studio mcp [--session <name>] [--root <checkout>]
export class StudioMcp {
  static readonly version = '2024-11-05';
  private queue: Promise<void> = Promise.resolve();
  constructor(private readonly studio: Studio, private readonly write: (line: string) => void) {}
  static async main(args: string[]): Promise<number> {
    const studio = Studio.open(this.flag(args, 'root') ?? process.cwd(), this.flag(args, 'session'));
    const out = process.stdout.write.bind(process.stdout);
    for (const level of ['log', 'info', 'warn', 'debug'] as const) { console[level] = console.error; }
    const server = new StudioMcp(studio, line => { out(`${line}\n`); });
    let pending = '';
    const decoder = new TextDecoder();
    for await (const chunk of process.stdin) {
      pending += decoder.decode(chunk as Uint8Array, { stream: true });
      const lines = pending.split('\n');
      pending = lines.pop() ?? '';
      for (const line of lines) { server.heard(line); }
    }
    await server.settled();
    return 0;
  }
  private static flag(args: string[], name: string): string | undefined {
    const i = args.indexOf(`--${name}`);
    return i < 0 ? undefined : args[i + 1];
  }
  // A line heard: answered after every line heard before it.
  heard(line: string): void {
    if (!line.trim()) { return; }
    this.queue = this.queue.then(() => this.answer(line));
  }
  settled(): Promise<void> { return this.queue; }
  private async answer(line: string): Promise<void> {
    let rpc: Rpc;
    try { rpc = JSON.parse(line) as Rpc; } catch {
      this.send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'not JSON' } }); return;
    }
    if (rpc.id === undefined) { return; }
    try { this.send({ jsonrpc: '2.0', id: rpc.id, result: await this.result(rpc) }); } catch (e) {
      this.send({ jsonrpc: '2.0', id: rpc.id, error: { code: -32601, message: (e as Error).message } });
    }
  }
  private async result(rpc: Rpc): Promise<unknown> {
    switch (rpc.method) {
      case 'initialize': return { protocolVersion: String(rpc.params?.protocolVersion ?? StudioMcp.version),
        capabilities: { tools: {} }, serverInfo: { name: 'kyrie-studio', version: '0.1.0' },
        instructions: 'Kyrie Studio: play the game as the page does, find where a line was written, draft new '
          + 'words and see them at once, and save through the guard into this session\'s own worktree. '
          + 'doc/authoring/studio.md' };
      case 'ping': return {};
      case 'tools/list': return { tools: StudioTools.list };
      case 'tools/call': return this.called(String(rpc.params?.name ?? ''),
        (rpc.params?.arguments ?? {}) as Record<string, unknown>);
      default: throw new Error(`no method ${rpc.method}`);
    }
  }
  private async called(name: string, args: Record<string, unknown>): Promise<unknown> {
    if (!StudioTools.list.some(t => t.name === name)) { throw new Error(`no tool ${name}`); }
    try { return { content: [{ type: 'text', text: await StudioTools.call(this.studio, name, args) }] }; } catch (e) {
      return { content: [{ type: 'text', text: (e as Error).message }], isError: true };
    }
  }
  private send(message: unknown): void { this.write(JSON.stringify(message)); }
}
