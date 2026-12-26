import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';

export class RemotePlay {
  static async main(args: string[]): Promise<number> {
    const [operation, json] = args.filter(a => a !== '--mcp');
    const { KYRIE_URL: base, KYRIE_TOKEN: token } = process.env;
    if (!base || !token || !operation) {
      throw new Error('Set KYRIE_URL and KYRIE_TOKEN. Usage: kyrie remote [--mcp] <operation|tools> [JSON]');
    }
    const url = new URL(base);
    if ((url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname)))
      || url.username || url.password || url.search || url.hash || url.pathname !== '/') {
      throw new Error('KYRIE_URL must be the HTTPS origin or local loopback server');
    }
    if (!/^[a-z_]+$/.test(operation)) { throw new Error('Invalid operation'); }
    const input = JSON.parse(json ?? '{}'), headers = { authorization: `Bearer ${token}` };
    if (args.includes('--mcp') || operation === 'tools') {
      const client = new Client({ name: 'kyrie', version: '1' });
      try {
        await client.connect(new StreamableHTTPClientTransport(new URL('/mcp', url), {
          requestInit: { headers, redirect: 'error' } }));
        if (operation === 'tools') { console.log(JSON.stringify(await client.listTools())); return 0; }
        const result = await client.callTool({ name: operation, arguments: input }, undefined, { timeout: 130000 });
        console.log(JSON.stringify(result.structuredContent ?? result.content));
        return result.isError ? 1 : 0;
      } finally { await client.close(); }
    }
    const response = await fetch(new URL('/v1/' + operation, url), { method: 'POST',
      headers: { ...headers, 'content-type': 'application/json' }, body: JSON.stringify(input), redirect: 'error' });
    const reply = await response.json() as { result?: unknown; error?: string };
    console.log(JSON.stringify(reply.result ?? reply));
    return response.ok ? 0 : 1;
  }
}
if (import.meta.main) { process.exitCode = await RemotePlay.main(process.argv.slice(2)); }
