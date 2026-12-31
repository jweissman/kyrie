import { createMcpHandler, isLegacyRequest, McpServer, WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/server';
import { PlayNarration } from './play-narration';
import { PlayTrace } from './play-trace';
import { PlayRegistry, type PlayOperation } from './play-registry';
import type { PlayService, ServiceAccess } from './play-service';

export class PlayMcp {
  constructor(private readonly play: PlayService) {}
  // A call, and in the trace the room it was of: the act before it is done, the rest as it then stands.
  async traced(call: { operation: string; input: Record<string, unknown> }, access: ServiceAccess,
    trace: Record<string, unknown>): Promise<unknown> {
    const { sessionId, actionId } = call.input;
    if (sessionId !== undefined) { trace.room = sessionId; }
    if (actionId !== undefined) { Object.assign(trace, { act: actionId, ...this.play.trace(sessionId, actionId) }); }
    const result = await this.play.call(call, access) as { session?: { id?: string } } | undefined;
    return Object.assign(trace, this.play.trace(sessionId ?? result?.session?.id)) && result;
  }
  // trace: what the request log adds for a tool call, so its time divides into the service's, its encoding and the
  // transport's; a receipt's id joins it to the engine's own timings (PlayLatency).
  async handle(request: Request, access: ServiceAccess, trace: Record<string, unknown> = {}): Promise<Response> {
    const maxRequestBodySize = 256 * 1024;
    if (request.method === 'POST') {
      Object.assign(trace, PlayTrace.message(await request.clone().text()));
      // The default legacy fallback begins streaming before the tool finishes. Keep the JSON response so the
      // request timeout and the trace still cover the whole call, including its receipt.
      if (await isLegacyRequest(request, undefined, { maxRequestBodySize })) {
        const transport = new WebStandardStreamableHTTPServerTransport({
          sessionIdGenerator: undefined, enableJsonResponse: true, maxRequestBodySize });
        await this.server(access, trace).connect(transport);
        return transport.handleRequest(request);
      }
    }
    const handler = createMcpHandler(() => this.server(access, trace), { maxRequestBodySize, maxSubscriptions: 0 });
    return handler.fetch(request);
  }
  private server(access: ServiceAccess, trace: Record<string, unknown>): McpServer {
    const server = new McpServer({ name: 'kyrie-play', version: '0.1.0' }, { maxToolInputElements: 200,
      capabilities: { tools: { listChanged: false } }, instructions: PlayNarration.instructions() });
    for (const tool of PlayRegistry.for(access)) { this.tool(server, access, tool, trace); }
    return server;
  }
  private tool(server: McpServer, access: ServiceAccess, tool: PlayOperation, trace: Record<string, unknown>) {
    server.registerTool(tool.name, { description: tool.description, inputSchema: tool.inputSchema,
      annotations: { readOnlyHint: !tool.mutates, destructiveHint: tool.name === 'close_session',
        idempotentHint: tool.name === 'command' || !tool.mutates } },
    async given => {
      const began = performance.now(), input = given as Record<string, unknown>;
      trace.tool = tool.name;
      try {
        const result = await this.traced({ operation: tool.name, input }, access, trace);
        const served = performance.now(), text = JSON.stringify(result);
        Object.assign(trace, { serviceMs: Math.round(served - began), encodeMs: Math.round(performance.now() - served),
          bytes: text.length, receipt: (result as { receipt?: { id?: string } })?.receipt?.id });
        return { content: [{ type: 'text' as const, text }], structuredContent: result as Record<string, unknown> };
      } catch (error) {
        trace.refused = (error as Error).message;
        return { isError: true, content: [{ type: 'text' as const, text: (error as Error).message }] };
      }
    });
  }
}
