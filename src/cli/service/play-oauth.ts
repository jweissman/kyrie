import { createHash } from 'node:crypto';
import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose';
import type { ServiceAccess } from './play-service';

// Kyrie is only a resource server. Login, PKCE, client registration and refresh belong to the configured issuer.
// The owner is the operator, a DM over every room. Players (KYRIE_OAUTH_PLAYERS: '*' for any account the issuer
// signs in, or a comma list of subjects) are each a tenant, DM over only the rooms they opened (PlayRooms).
// Neither discovery nor token verification trusts a request's Host header, token-supplied key URL or email.
export class PlayOAuth {
  static readonly scope = 'kyrie:play';
  private readonly owner: string;
  private readonly players: ReadonlySet<string>;
  constructor(private readonly resource: string, private readonly issuer: string,
    admits: { owner: string; players?: ReadonlySet<string> }, private readonly keys: JWTVerifyGetKey) {
    this.owner = admits.owner;
    this.players = admits.players ?? new Set();
  }

  static configured(env: Record<string, string | undefined>): PlayOAuth | undefined {
    const { KYRIE_MCP_RESOURCE: resource, KYRIE_OAUTH_ISSUER: issuer,
      KYRIE_OAUTH_JWKS: jwks, KYRIE_OAUTH_OWNER: owner, KYRIE_OAUTH_PLAYERS: players = '' } = env;
    if ([resource, issuer, jwks, owner].every(v => v === undefined)) { return undefined; }
    if (!resource || !issuer || !jwks || !owner?.trim() || ![resource, issuer, jwks].every(PlayOAuth.secure)
      || new URL(resource).origin + '/mcp' !== resource) { throw new Error('Invalid Kyrie OAuth configuration'); }
    const admitted = new Set(players.split(',').map(p => p.trim()).filter(Boolean));
    return new PlayOAuth(resource, issuer, { owner, players: admitted },
      createRemoteJWKSet(new URL(jwks), { timeoutDuration: 5000 }));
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
        algorithms: ['RS256', 'ES256'], requiredClaims: ['exp', 'iat', 'scope'] });
      const { sub, scope } = payload;
      if (typeof scope !== 'string' || !scope.split(' ').includes(PlayOAuth.scope) || !sub) { return undefined; }
      if (sub === this.owner) { return { role: 'dm', principal: 'dm' }; }
      if (!this.players.has('*') && !this.players.has(sub)) { return undefined; }
      const tenant = 't' + createHash('sha256').update(`${this.issuer} ${sub}`).digest('hex').slice(0, 20);
      return { role: 'dm', principal: tenant, tenant };
    } catch { /* All invalid credentials get the same challenge. No tokens or provider errors in logs. */ }
    return undefined;
  }
}
