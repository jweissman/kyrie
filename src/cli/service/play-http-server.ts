import { z } from 'zod';
import { timingSafeEqual } from 'node:crypto';
import { access, mkdir } from 'node:fs/promises';
import { PlayService, type ServiceAccess } from './play-service';
import { PlayRegistry } from './play-registry';
import { PlayMcp } from './play-mcp';
import { PlayTrace } from './play-trace';
import { PlayOAuth } from './play-oauth';
import { PlayShares } from './play-shares';
import { FileStore, type FileKeys } from './file-store';
import { PlayFiles } from './play-files';

export interface HttpOptions {
  port: number;
  hostname: string;
  data: string;
  playerToken?: string;
  dmToken?: string;
  seats?: (ServiceAccess & { token: string })[];
  maxSessions: number;
  timeoutMs: number;
  maxRssMb: number;
  allowedHosts: string[];
  oauth?: PlayOAuth;
  shareBaseUrl?: string;
  // A store of files, which is used before this server's own memory where both are set.
  files?: FileKeys;
}

export class PlayHttpServer {
  private readonly mcp: PlayMcp;
  private server?: ReturnType<typeof Bun.serve>;
  private readonly files?: PlayFiles;
  private sweeping?: ReturnType<typeof setInterval>;
  constructor(readonly service: PlayService, private readonly options: HttpOptions) {
    this.mcp = new PlayMcp(service);
    if (options.files) {
      service.extras.shares = this.files = new PlayFiles(new FileStore(options.files), Date.now,
        held => this.log({ event: 'files', ...held }));
    } else if (options.shareBaseUrl) { service.extras.shares = new PlayShares(options.shareBaseUrl); }
  }
  async start(): Promise<ReturnType<typeof Bun.serve>> {
    if (!this.options.playerToken && !this.options.dmToken && !this.options.oauth) {
      throw new Error('Set KYRIE_PLAYER_TOKEN or KYRIE_DM_TOKEN; writable gameplay is never anonymous');
    }
    const { dmToken, playerToken, timeoutMs, maxSessions, maxRssMb } = this.options;
    if ([dmToken, playerToken].some(t => t !== undefined && (t.length < 32 || t.length > 256))) {
      throw new Error('Use independent random bearer credentials of at least 32 characters');
    }
    if (![timeoutMs, maxSessions, maxRssMb].every(n => Number.isSafeInteger(n) && n > 0)) {
      throw new Error('Invalid service limits');
    }
    const seats = this.options.seats ?? [];
    const tokens = [this.options.dmToken, this.options.playerToken, ...seats.map(s => s.token)].filter(Boolean);
    if (new Set(tokens).size !== tokens.length || new Set(seats.map(s => s.principal)).size !== seats.length) {
      throw new Error('Duplicate credential or principal');
    }
    await mkdir(this.options.data, { recursive: true });
    this.server = Bun.serve({ port: this.options.port, hostname: this.options.hostname, idleTimeout: 125,
      maxRequestBodySize: 256 * 1024,
      fetch: this.fetch.bind(this) });
    this.swept();
    this.log({ event: 'ready', hostname: this.options.hostname, port: this.server.port });
    return this.server;
  }
  stop(): void { clearInterval(this.sweeping); this.server?.stop(true); }
  // The store of files looked at as it begins and four times a day: a link past its time ends then, at the latest.
  private swept(): void {
    if (!this.files) { return; }
    const sweep = () => { this.files!.sweep().catch((e: unknown) => { this.log({ event: 'files', refused: String(e) }); }); };
    sweep();
    this.sweeping = setInterval(sweep, 6 * 60 * 60 * 1000);
    this.sweeping.unref();
  }

  async fetch(request: Request): Promise<Response> {
    const began = performance.now(), url = new URL(request.url), requestId = crypto.randomUUID();
    const trace: Record<string, unknown> = {};
    let status = 500, operation: string | undefined;
    try {
      if (!this.hostAllowed(request)) { status = 421; return this.json(status, { error: 'Host not allowed' }); }
      if (url.pathname === '/healthz') { status = 200; return this.json(status, { status: 'ok' }); }
      if (url.pathname === '/readyz') { const response = await this.ready(); status = response.status; return response; }
      const share = request.method === 'GET' && /^\/share\/([0-9a-f]{32})$/.exec(url.pathname);
      if (share) { const response = this.share(share[1]!); status = response.status; return response; }
      // This private endpoint has no browser client. Reject cross-site requests before opening a transport.
      if (request.headers.has('origin') && request.headers.get('origin') !== url.origin) {
        status = 403; return this.json(status, { error: 'Origin not allowed' });
      }
      const oauth = this.options.oauth;
      if (oauth && request.method === 'GET' && ['/.well-known/oauth-protected-resource/mcp',
        '/.well-known/oauth-protected-resource'].includes(url.pathname)) {
        status = 200;
        return this.json(status, oauth.metadata());
      }
      const authenticated = this.authenticate(request)
        ?? (url.pathname === '/mcp' && await oauth?.authenticate(request));
      if (!authenticated) {
        status = 401;
        return this.json(status, { error: 'Bearer authentication required' },
          { 'www-authenticate': url.pathname === '/mcp' && oauth ? oauth.challenge() : 'Bearer realm="kyrie-play"' });
      }
      Object.assign(trace, PlayTrace.asker(request, authenticated));
      if (url.pathname === '/mcp') {
        operation = 'mcp';
        const response = await this.bounded(this.mcp.handle(request, authenticated, trace));
        status = response.status;
        if (status >= 400) { trace.refused = await PlayTrace.why(response); }
        return response;
      }
      const match = /^\/v1\/([a-z_]+)$/.exec(url.pathname);
      if (request.method !== 'POST' || !match) { status = 404; return this.json(status, { error: 'Not found' }); }
      if (!PlayRegistry.commands.some(c => c.name === match[1])) {
        status = 404; return this.json(status, { error: 'Unknown operation' });
      }
      operation = match[1]!;
      const input = await this.input(request);
      const result = await this.bounded(this.mcp.traced({ operation, input }, authenticated, trace));
      status = 200;
      return this.json(status, { ok: true, result }, { 'x-request-id': requestId });
    } catch (error) {
      const failure = this.failure(error, requestId);
      status = failure.status;
      trace.refused = await PlayTrace.why(failure);
      return failure;
    } finally {
      this.log({ event: 'request', requestId, method: request.method, operation,
        status, ms: Math.round(performance.now() - began), rssMb: this.rss(), ...trace });
    }
  }

  private async ready(): Promise<Response> {
    const ready = await access(this.options.data, 2).then(() => true, () => false);
    return this.json(ready ? 200 : 503, { status: ready ? 'ready' : 'storage unavailable', rssMb: this.rss() });
  }
  private share(id: string): Response {
    const html = this.service.extras.shares?.read(id);
    return html ? new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
      'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; frame-ancestors 'none'",
      'referrer-policy': 'no-referrer', 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex' } })
      : this.json(404, { error: 'Not found' });
  }
  private failure(error: unknown, requestId: string): Response {
    const message = error instanceof Error ? error.message : String(error);
    const status = message === 'Request body too large' ? 413
      : error instanceof z.ZodError || error instanceof SyntaxError ? 400
        : /authority/i.test(message) ? 403 : /Revision conflict|already exists|already recorded/i.test(message) ? 409
          : /capacity|queue full|limit reached/i.test(message) ? 503 : message === 'Request timed out' ? 504 : 400;
    const detail = error instanceof z.ZodError ? 'Invalid input: ' + error.issues.map(i => i.path.join('.')).join(', ')
      : error instanceof SyntaxError ? 'Invalid JSON' : message;
    return this.json(status, { ok: false, error: detail }, { 'x-request-id': requestId });
  }
  private async input(request: Request): Promise<Record<string, unknown>> {
    if (Number(request.headers.get('content-length') ?? 0) > 256 * 1024) { throw new Error('Request body too large'); }
    const text = await request.text();
    if (new TextEncoder().encode(text).byteLength > 256 * 1024) { throw new Error('Request body too large'); }
    return text ? JSON.parse(text) as Record<string, unknown> : {};
  }
  private authenticate(request: Request): ServiceAccess | undefined {
    const header = request.headers.get('authorization'), match = /^Bearer (.+)$/.exec(header ?? '');
    if (!match) { return undefined; }
    if (this.options.dmToken && this.same(match[1]!, this.options.dmToken)) { return { role: 'dm' }; }
    if (this.options.playerToken && this.same(match[1]!, this.options.playerToken)) { return { role: 'player' }; }
    for (const seat of this.options.seats ?? []) {
      if (this.same(match[1]!, seat.token)) {
        return { role: seat.role, principal: seat.principal, sessionId: seat.sessionId };
      }
    }
    return undefined;
  }
  private same(given: string, expected: string): boolean {
    const a = new TextEncoder().encode(given), b = new TextEncoder().encode(expected);
    return a.length === b.length && timingSafeEqual(a, b);
  }
  private hostAllowed(request: Request): boolean {
    if (!this.options.allowedHosts.length) { return true; }
    const host = request.headers.get('host')?.split(':')[0]?.toLowerCase();
    return !!host && this.options.allowedHosts.includes(host);
  }
  private async bounded<T>(promise: Promise<T>): Promise<T> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([promise, new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('Request timed out')), this.options.timeoutMs);
      })]);
    } finally { if (timer) { clearTimeout(timer); } }
  }
  private rss(): number { return Math.round(process.memoryUsage().rss / 1024 / 1024); }
  private json(status: number, body: unknown, headers: Record<string, string> = {}): Response {
    return Response.json(body, { status, headers: { 'cache-control': 'no-store', ...headers } });
  }
  private log(record: Record<string, unknown>): void {
    console.log(JSON.stringify({ at: new Date().toISOString(), ...record }));
  }

  static options(args: string[], env: Record<string, string | undefined> = process.env): HttpOptions {
    let seats: HttpOptions['seats'];
    try {
      seats = z.array(z.object({ principal: z.string().regex(/^(?!player$|dm$)[\w-]{1,40}$/),
        sessionId: z.string().regex(/^[a-zA-Z0-9][\w-]{0,63}$/), role: z.enum(['player', 'advisor', 'observer', 'dm']),
        token: z.string().min(32).max(256) }).strict()).max(16).parse(JSON.parse(env.KYRIE_SEATS ?? '[]'));
    } catch { throw new Error('Invalid KYRIE_SEATS configuration'); }
    return { seats, oauth: PlayOAuth.configured(env), port: Number(this.option(args, 'port', env.PORT ?? '3000')),
      // This machine alone, unless whoever runs it names what else may reach it (the image does: Dockerfile's HOST).
      hostname: this.option(args, 'host', env.HOST ?? '127.0.0.1'),
      data: this.option(args, 'data', env.KYRIE_DATA_DIR ?? '.cache/play-service'), playerToken: env.KYRIE_PLAYER_TOKEN,
      dmToken: env.KYRIE_DM_TOKEN, maxSessions: Number(env.KYRIE_MAX_SESSIONS ?? '4'),
      timeoutMs: Number(env.KYRIE_REQUEST_TIMEOUT_MS ?? '120000'), maxRssMb: Number(env.KYRIE_MAX_RSS_MB ?? '1536'),
      shareBaseUrl: env.KYRIE_SHARE_BASE_URL, files: this.files(env),
      allowedHosts: (env.KYRIE_ALLOWED_HOSTS ?? '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean) };
  }
  private static files({ KYRIE_FILES_ID: id, KYRIE_FILES_KEY: key, KYRIE_FILES_BUCKET: bucket }: Record<string, string | undefined>) {
    if (!id && !key && !bucket) { return undefined; }
    if (!id || !key || !bucket) { throw new Error('Set KYRIE_FILES_ID, KYRIE_FILES_KEY and KYRIE_FILES_BUCKET together'); }
    return { id, key, bucket };
  }
  private static option(args: string[], name: string, fallback: string): string {
    const at = args.indexOf(`--${name}`);
    return at >= 0 ? args[at + 1] ?? fallback : fallback;
  }
  static async main(args: string[]): Promise<number> {
    const options = this.options(args);
    const service = PlayService.files(options.data, options.maxSessions, options.maxRssMb);
    await new PlayHttpServer(service, options).start();
    return await new Promise<number>(() => undefined);
  }
}
