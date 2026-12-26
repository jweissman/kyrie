import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { PlayNarration } from './play-narration';
import { PlayRegistry, type PlayOperation } from './play-registry';
import type { PlayService, ServiceAccess } from './play-service';

export class PlayMcp {
  constructor(private readonly play: PlayService) {}
  // trace: what the request log adds for a tool call, so its time divides into the service's, its encoding and the
  // transport's; a receipt's id joins it to the engine's own timings (PlayLatency).
  async handle(request: Request, access: ServiceAccess, trace: Record<string, unknown> = {}): Promise<Response> {
    // The SDK's stateless transport is single-request by design. Gameplay session identity lives in PlayService,
    // never in this short-lived MCP connection.
    const server = this.server(access, trace), transport = new WebStandardStreamableHTTPServerTransport({
      sessionIdGenerator: undefined, enableJsonResponse: true, maxRequestBodySize: 256 * 1024 });
    await server.connect(transport);
    return transport.handleRequest(request);
  }
  private server(access: ServiceAccess, trace: Record<string, unknown>): McpServer {
    const server = new McpServer({ name: 'kyrie-play', version: '0.1.0' }, { maxToolInputElements: 200,
      instructions: PlayNarration.instructions() });
    for (const tool of PlayRegistry.for(access)) { this.tool(server, access, tool, trace); }
    return server;
  }
  private tool(server: McpServer, access: ServiceAccess, tool: PlayOperation, trace: Record<string, unknown>) {
    server.registerTool(tool.name, { description: tool.description, inputSchema: tool.inputSchema,
      annotations: { readOnlyHint: !tool.mutates, destructiveHint: tool.name === 'close_session',
        idempotentHint: tool.name === 'command' || !tool.mutates } },
    async input => {
      const began = performance.now();
      trace.tool = tool.name;
      try {
        const result = await this.play.call({ operation: tool.name, input: input as Record<string, unknown> }, access);
        const served = performance.now(), text = JSON.stringify(result);
        Object.assign(trace, { serviceMs: Math.round(served - began), encodeMs: Math.round(performance.now() - served),
          bytes: text.length, receipt: (result as { receipt?: { id?: string } })?.receipt?.id });
        return { content: [{ type: 'text' as const, text }], structuredContent: result as Record<string, unknown> };
      } catch (error) {
        return { isError: true, content: [{ type: 'text' as const, text: (error as Error).message }] };
      }
    });
  }
}
