import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { PlayNarration } from './play-narration';
import { PlayRegistry, type PlayOperation } from './play-registry';
import type { PlayService, ServiceAccess } from './play-service';

export class PlayMcp {
  constructor(private readonly play: PlayService) {}
  async handle(request: Request, access: ServiceAccess): Promise<Response> {
    // The SDK's stateless transport is single-request by design. Gameplay session identity lives in PlayService,
    // never in this short-lived MCP connection.
    const server = this.server(access), transport = new WebStandardStreamableHTTPServerTransport({
      sessionIdGenerator: undefined, enableJsonResponse: true, maxRequestBodySize: 256 * 1024 });
    await server.connect(transport);
    return transport.handleRequest(request);
  }
  private server(access: ServiceAccess): McpServer {
    const server = new McpServer({ name: 'kyrie-play', version: '0.1.0' }, { maxToolInputElements: 200,
      instructions: PlayNarration.instructions() });
    for (const tool of PlayRegistry.for(access)) { this.tool(server, access, tool); }
    return server;
  }
  private tool(server: McpServer, access: ServiceAccess, tool: PlayOperation) {
    server.registerTool(tool.name, { description: tool.description, inputSchema: tool.inputSchema,
      annotations: { readOnlyHint: !tool.mutates, destructiveHint: false,
        idempotentHint: tool.name === 'command' || !tool.mutates } },
    async input => {
      try {
        const result = await this.play.call({ operation: tool.name, input: input as Record<string, unknown> }, access);
        return { content: [{ type: 'text' as const, text: JSON.stringify(result) }],
          structuredContent: result as Record<string, unknown> };
      } catch (error) {
        return { isError: true, content: [{ type: 'text' as const, text: (error as Error).message }] };
      }
    });
  }
}
