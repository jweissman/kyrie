import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';

export class Table {
  static readonly room = { sessionId: 'reed-lanterns' };
  static readonly inspect = { ...this.room, expectedRevision: 0, actionId: 'look_closely(longman__ridge)' };
  static async request(base: string, token: string, op: string, input: object) {
    return fetch(`${base}/v1/${op}`, { method: 'POST', headers: { authorization: 'Bearer ' + token,
      'content-type': 'application/json' }, body: JSON.stringify(input) });
  }
  static async call(client: Client, name: string, input: Record<string, unknown>) {
    const result = await client.callTool({ name, arguments: input });
    if (result.isError) { throw new Error(JSON.stringify(result.content)); }
    return result.structuredContent as Record<string, unknown>;
  }
  static async join(base: string, token: string) {
    const client = new Client({ name: 'guest', version: '1' });
    await client.connect(new StreamableHTTPClientTransport(new URL(base + '/mcp'), {
      requestInit: { headers: { authorization: 'Bearer ' + token } },
    }));
    return client;
  }
}
