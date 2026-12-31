import { describe, expect, it } from 'bun:test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import { PlayNarration } from '../src/cli/service/play-narration';
import { PlayOAuth } from '../src/cli/service/play-oauth';
import { Serve } from '../src/cli/serve';
import { PlayHttpServer } from '../src/cli/service/play-http-server';
import { PlayService } from '../src/cli/service/play-service';
import { MemorySessionRepository } from '../src/cli/service/memory-session-repository';
import { Table } from './support/table';

describe('remote play authentication', () => {
  it('serves only explicitly shared snapshots without a credential', async () => {
    const service = new PlayService(new MemorySessionRepository());
    const server = new PlayHttpServer(service, { port: 0, hostname: '127.0.0.1', data: '.',
      dmToken: crypto.randomUUID(), maxSessions: 1, timeoutMs: 5000, maxRssMb: 2048,
      allowedHosts: [], shareBaseUrl: 'https://table.example' });
    expect(await (await server.fetch(new Request('https://table.example/readyz'))).json())
      .toMatchObject({ status: 'ready' });
    const shared = await service.extras.shares!.create('room', '<p>snapshot</p>');
    const page = await server.fetch(new Request(shared.url));
    expect(page.status).toBe(200);
    expect(page.headers.get('cache-control')).toBe('no-store');
    expect(page.headers.get('content-security-policy')).toContain("default-src 'none'");
    expect(page.headers.get('content-security-policy')).toContain('img-src data:');
    expect(await page.text()).toBe('<p>snapshot</p>');
    await expect(service.call({ operation: 'share_sheet', input: { sessionId: 'room' } },
      { role: 'player' })).rejects.toThrow('DM authority required');
    await service.extras.shares!.revoke('room');
    expect((await server.fetch(new Request(shared.url))).status).toBe(404);
  });
  it('advertises its pinned resource and accepts only owner access tokens for MCP', async () => {
    const resource = 'https://play.example/mcp', issuer = 'https://login.example/';
    const { publicKey, privateKey } = await generateKeyPair('ES256');
    const oauth = new PlayOAuth(resource, issuer, { owner: 'owner' },
      createLocalJWKSet({ keys: [await exportJWK(publicKey)] }));
    const server = new PlayHttpServer(new PlayService(new MemorySessionRepository()), {
      port: 0, hostname: '127.0.0.1', data: '.cache/play-service-test', oauth, maxSessions: 1,
      timeoutMs: 5000, maxRssMb: 2048, allowedHosts: [],
    });
    const base = 'http://127.0.0.1:' + (await server.start()).port;
    try {
      const response = await fetch(base + '/mcp');
      expect(response.status).toBe(401);
      expect(response.headers.get('www-authenticate')).toContain('https://play.example/.well-known/');
      const metadata = await fetch(base + '/.well-known/oauth-protected-resource/mcp');
      expect(await metadata.json()).toMatchObject({ resource, authorization_servers: [issuer] });
      for (const [sub, aud, scope, expiry] of [['visitor', resource, 'kyrie:play', '5m'],
        ['owner', 'other', 'kyrie:play', '5m'], ['owner', resource, 'unrelated', '5m'],
        ['owner', resource, 'kyrie:play', '1s ago'], ['owner', resource, 'kyrie:play', '5m']] as const) {
        const jwt = await new SignJWT({ scope }).setProtectedHeader({ alg: 'ES256' }).setSubject(sub)
          .setIssuer(issuer).setAudience(aud).setIssuedAt().setExpirationTime(expiry).sign(privateKey);
        if (sub !== 'owner' || aud !== resource || scope !== 'kyrie:play' || expiry !== '5m') {
          expect((await fetch(base + '/mcp', { headers: { authorization: 'Bearer ' + jwt } })).status).toBe(401);
          continue;
        }
        const client = await Table.join(base, jwt);
        try { expect(await Table.call(client, 'capabilities', {})).toMatchObject({ access: { role: 'dm' } }); }
        finally { await client.close(); }
        expect((await Table.request(base, jwt, 'list_sessions', {})).status).toBe(401);
      }
    } finally { server.stop(); }
  }, 30000);
  it('makes each admitted player account a tenant of its own rooms and leaves the owner over all', async () => {
    const resource = 'https://play.example/mcp', issuer = 'https://login.example/';
    const { publicKey, privateKey } = await generateKeyPair('ES256');
    const oauth = new PlayOAuth(resource, issuer, { owner: 'owner', players: new Set(['ada', 'bo']) },
      createLocalJWKSet({ keys: [await exportJWK(publicKey)] }));
    const access = async (sub: string) => oauth.authenticate(new Request(resource, { headers: { authorization:
      'Bearer ' + await new SignJWT({ scope: 'kyrie:play' }).setProtectedHeader({ alg: 'ES256' }).setSubject(sub)
        .setIssuer(issuer).setAudience(resource).setIssuedAt().setExpirationTime('5m').sign(privateKey) } }));
    const [owner, ada, again, bo, visitor] = await Promise.all(['owner', 'ada', 'ada', 'bo', 'visitor'].map(access));
    expect(owner).toEqual({ role: 'dm', principal: 'dm' });
    expect([ada?.role, ada?.principal, /^t[0-9a-f]{20}$/.test(ada?.tenant ?? '')]).toEqual(['dm', ada?.tenant, true]);
    expect([again?.tenant === ada?.tenant, bo?.tenant === ada?.tenant, visitor]).toEqual([true, false, undefined]);
  });
  it('discovers and calls tools without initialize on MCP 2026-07-28', async () => {
    const dmToken = crypto.randomUUID(), playerToken = crypto.randomUUID();
    const server = new PlayHttpServer(new PlayService(new MemorySessionRepository()), {
      port: 0, hostname: '127.0.0.1', data: '.', dmToken, playerToken, maxSessions: 1,
      timeoutMs: 5000, maxRssMb: 2048, allowedHosts: [],
    });
    const version = '2026-07-28', name = 'capabilities';
    const ask = (token: string, method: string) => server.fetch(new Request('http://127.0.0.1/mcp', {
      method: 'POST', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json',
        accept: 'application/json, text/event-stream', 'mcp-protocol-version': version, 'mcp-method': method,
        ...method === 'tools/call' ? { 'mcp-name': name } : {} },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params: { _meta: {
        'io.modelcontextprotocol/protocolVersion': version, 'io.modelcontextprotocol/clientCapabilities': {},
        'io.modelcontextprotocol/clientInfo': { name: 'kyrie-service-test', version: '1' } },
      ...method === 'tools/call' ? { name, arguments: {} } : {} } }),
    }));
    expect((await ask('unknown', 'server/discover')).status).toBe(401);
    const discovery = await ask(dmToken, 'server/discover');
    expect(discovery.status).toBe(200);
    expect(await discovery.json()).toMatchObject({ result: {
      _meta: { 'io.modelcontextprotocol/serverInfo': { name: 'kyrie-play' } },
      supportedVersions: expect.arrayContaining([version]), instructions: PlayNarration.instructions() } });
    for (const [token, role] of [[dmToken, 'dm'], [playerToken, 'player']] as const) {
      expect(await (await ask(token, 'tools/call')).json()).toMatchObject({
        result: { structuredContent: { access: { role } } } });
    }
  });
  it('rejects anonymous play and supports MCP discovery and invocation over Streamable HTTP', async () => {
    const credential = crypto.randomUUID();
    const service = new PlayService(new MemorySessionRepository()), server = new PlayHttpServer(service, {
      port: 0, hostname: '127.0.0.1', data: '.cache/play-service-test', dmToken: credential, maxSessions: 2,
      timeoutMs: 5000, maxRssMb: 2048, allowedHosts: [],
    });
    const listener = await server.start(), base = `http://127.0.0.1:${listener.port}`;
    try {
      const unauthorized = await fetch(`${base}/v1/list_sessions`, { method: 'POST', body: '{}' });
      expect(unauthorized.status).toBe(401);
      expect((await fetch(base + '/mcp', { method: 'POST', headers: {
        authorization: 'Bearer ' + credential, origin: 'https://other.example' } })).status).toBe(403);

      const client = new Client({ name: 'kyrie-service-test', version: '1.0.0' });
      const transport = new StreamableHTTPClientTransport(new URL(`${base}/mcp`), {
        requestInit: { headers: { authorization: 'Bearer ' + credential } },
      });
      await client.connect(transport);
      const tools = await client.listTools();
      const names = tools.tools.map(t => t.name);
      const query = { schemas: true };
      const registry = await Table.call(client, 'capabilities', query);
      expect(names).toEqual(registry.operations as string[]);
      const local = await new Serve().handle({ operation: 'capabilities', input: query });
      expect(JSON.parse(JSON.stringify(local))).toEqual({ result: registry });
      const http = await Table.request(base, credential, 'capabilities', query);
      expect(await http.json()).toEqual({ ok: true, result: registry });
      for (const [operation, input] of [
        ['catalog', { category: 'specializations', calling: 'cleric' }],
        ['create_character', { seed: 'rain', character: { calling: 'cleric/darkness' } }],
      ] as const) {
        const remote = await Table.call(client, operation, input);
        const jsonl = await new Serve().handle({ operation, input });
        expect(JSON.parse(JSON.stringify(jsonl))).toEqual({ result: remote });
        expect(await (await Table.request(base, credential, operation, input)).json())
          .toEqual({ ok: true, result: remote });
      }
      expect((await Table.request(base, credential, 'list_sessions', { unexpected: true })).status).toBe(400);
      expect((await client.callTool({ name: 'list_sessions', arguments: { unexpected: true } })).isError).toBe(true);
      for (const tool of tools.tools) {
        const schemas = registry.schemas as { name: string; inputSchema: typeof tool.inputSchema }[];
        const entry = schemas.find(x => x.name === tool.name);
        expect(tool.inputSchema.properties).toEqual(entry?.inputSchema.properties);
        // ChatGPT compiles published patterns outside JavaScript and rejects the app on a property escape.
        expect(JSON.stringify(tool.inputSchema)).not.toMatch(/\\\\[pP]\{/);
      }
      for (const name of ['catalog', 'command', 'inspect', 'teleplay']) { expect(names).toContain(name); }
      const { welcome, rules, guide } = registry.narration as { welcome: string; rules: string[]; guide: string[] };
      for (const line of [welcome, ...rules, ...guide]) { expect(client.getInstructions()).toContain(line); }
      const called = await client.callTool({ name: 'capabilities', arguments: {} });
      expect(called.isError).not.toBe(true);
      expect(called.structuredContent).toMatchObject({ version: 1 });
      await client.close();
    } finally { server.stop(); }
  }, 30000);
});
