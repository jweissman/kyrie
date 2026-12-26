import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose';
import type { ServiceAccess } from './play-service';

// Kyrie is only a resource server. Login, PKCE, client registration and refresh belong to the configured issuer.
// Neither discovery nor token verification trusts a request's Host header, token-supplied key URL or email.
export class PlayOAuth {
  static readonly scope = 'kyrie:play';
  constructor(private readonly resource: string, private readonly issuer: string, private readonly owner: string,
    private readonly keys: JWTVerifyGetKey) {}

  static configured(env: Record<string, string | undefined>): PlayOAuth | undefined {
    const { KYRIE_MCP_RESOURCE: resource, KYRIE_OAUTH_ISSUER: issuer,
      KYRIE_OAUTH_JWKS: jwks, KYRIE_OAUTH_OWNER: owner } = env;
    if ([resource, issuer, jwks, owner].every(v => v === undefined)) { return undefined; }
    if (!resource || !issuer || !jwks || !owner?.trim() || ![resource, issuer, jwks].every(PlayOAuth.secure)
      || new URL(resource).origin + '/mcp' !== resource) { throw new Error('Invalid Kyrie OAuth configuration'); }
    return new PlayOAuth(resource, issuer, owner, createRemoteJWKSet(new URL(jwks), { timeoutDuration: 5000 }));
  }
  private static secure(value: string): boolean {
    if (!URL.canParse(value)) { return false; }
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password && !url.hash && !url.search;
  }
  metadata() {
    return { resource: this.resource, authorization_servers: [this.issuer], scopes_supported: [PlayOAuth.scope],
      bearer_methods_supported: ['header'] };
  }
  challenge(): string {
    const metadata = new URL('/.well-known/oauth-protected-resource/mcp', this.resource);
    return `Bearer resource_metadata="${metadata}", scope="${PlayOAuth.scope}"`;
  }
  async authenticate(request: Request): Promise<ServiceAccess | undefined> {
    const token = /^Bearer ([\w-]+\.[\w-]+\.[\w-]+)$/i.exec(request.headers.get('authorization') ?? '')?.[1];
    if (!token || token.length > 8192) { return; }
    try {
      const { payload } = await jwtVerify(token, this.keys, { issuer: this.issuer, audience: this.resource,
        subject: this.owner, algorithms: ['RS256', 'ES256'], requiredClaims: ['exp', 'iat', 'scope'] });
      if (typeof payload.scope === 'string' && payload.scope.split(' ').includes(PlayOAuth.scope)) {
        return { role: 'dm', principal: 'dm' };
      }
    } catch { /* All invalid credentials get the same challenge. No tokens or provider errors in logs. */ }
    return undefined;
  }
}
