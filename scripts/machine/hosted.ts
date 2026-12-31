// The hosted table's processes (the Dockerfile's hosted target, fly.toml): Kyrie's HTTP service, and, where OpenAI's
// Secure MCP Tunnel is configured (CONTROL_PLANE_TUNNEL_ID, CONTROL_PLANE_API_KEY), its client dialling out to the
// service, so that ChatGPT reaches the table by the tunnel's id with no sign-in of Kyrie's own. The tunnel carries the
// DM's bearer: one generated here unless KYRIE_DM_TOKEN is set. Either process ending ends both, for Fly to restart.
import { PlayTunnel } from '../../src/cli/play-tunnel';
import { randomBytes } from 'node:crypto';

class HostedTable {
  private readonly env: Record<string, string | undefined> = { ...process.env };
  private readonly local = `http://127.0.0.1:${this.env.PORT ?? '3000'}`;
  private readonly children: ReturnType<typeof Bun.spawn>[] = [];

  async run(): Promise<number> {
    const { env } = this, tunnel = !!(env.CONTROL_PLANE_TUNNEL_ID && env.CONTROL_PLANE_API_KEY);
    if (tunnel && !env.KYRIE_DM_TOKEN) { env.KYRIE_DM_TOKEN = randomBytes(24).toString('hex'); }
    this.children.push(Bun.spawn(['bun', 'bin/kyrie', 'serve', '--http'], { env, stdout: 'inherit', stderr: 'inherit' }));
    for (const signal of ['SIGTERM', 'SIGINT'] as const) {
      process.on(signal, () => { for (const c of this.children) { c.kill(signal); } });
    }
    if (tunnel) { await this.ready(); this.tunnel(); }
    const code = await Promise.race(this.children.map(c => c.exited));
    for (const c of this.children) { c.kill(); }
    return code || 1;
  }
  private tunnel(): void {
    const { env } = this, client = env.TUNNEL_CLIENT ?? '/opt/tunnel-client/tunnel-client';
    this.children.push(Bun.spawn(PlayTunnel.command(client, this.local, 3002, env),
    { env: { ...env, KYRIE_MCP_AUTH: `Bearer ${env.KYRIE_DM_TOKEN}` }, stdout: 'inherit', stderr: 'inherit' }));
    console.log(JSON.stringify({ event: 'tunnel', tunnel: env.CONTROL_PLANE_TUNNEL_ID }));
  }
  private async ready(): Promise<void> {
    for (let i = 0; i < 120; i++) {
      if (await fetch(`${this.local}/healthz`).then(r => r.ok, () => false)) { return; }
      await Bun.sleep(500);
    }
    throw new Error('The service did not come up');
  }
}

process.exit(await new HostedTable().run());
