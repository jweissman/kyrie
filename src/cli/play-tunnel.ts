// The local and hosted tables both supply a DM bearer on the last hop. Only a table with an issuer also
// advertises OAuth metadata. The authenticated MCP probe runs in either case.
export class PlayTunnel {
  static command(client: string, base: string, port: number, env: Record<string, string | undefined>): string[] {
    const auth = 'Authorization: env:KYRIE_MCP_AUTH';
    return [client, 'run', '--mcp.server-url', `${base}/mcp`, '--mcp.extra-headers', auth,
      '--mcp.discovery-extra-headers', auth, '--mcp.oauth-discovery', env.KYRIE_OAUTH_ISSUER ? 'auto' : 'disabled',
      '--health.listen-addr', `127.0.0.1:${port}`];
  }
}
