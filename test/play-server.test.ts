import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { appendFileSync, chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PlayTunnel } from '../src/cli/play-tunnel';
import { PlayServer, type PlayServerConfig } from '../src/cli/play-server';

// The hosted play server's own command (OR-13786), on a tree of three small commits and a port of its own: never the
// machine's.
const dir = mkdtempSync(join(tmpdir(), 'kyrie-play-server-')), [origin, tree] = [join(dir, 'origin'), join(dir, 'tree')];
const file = join(dir, 'config.json'), said: string[] = [];
const config: PlayServerConfig = { tree, sessions: join(dir, 'work/sessions'), port: 0 };
const server = () => new PlayServer(config, line => said.push(line));
const sh = (cwd: string, ...cmd: string[]) => {
  const { exitCode, stdout, stderr } = Bun.spawnSync(cmd, { cwd });
  if (exitCode) { throw new Error(`${cmd.join(' ')}: ${stderr.toString()}`); }
  return stdout.toString().trim();
};
const serves = (version: string) => `const port = Number(process.argv[process.argv.indexOf('--port') + 1]);
Bun.serve({ port, hostname: '127.0.0.1', fetch: () => new Response('${version}') });`;
const landed = (kyrie: string) => {
  writeFileSync(join(origin, 'bin/kyrie'), kyrie);
  sh(origin, 'git', 'add', '-A');
  sh(origin, 'git', '-c', 'user.name=a', '-c', 'user.email=a@example.com', 'commit', '-qm', 'one');
  return sh(origin, 'git', 'rev-parse', 'HEAD');
};
const version = () => fetch(`http://127.0.0.1:${config.port}/healthz`).then(r => r.text(), () => 'down');
const at = () => sh(tree, 'git', 'rev-parse', 'HEAD');

beforeAll(() => {
  const free = Bun.serve({ port: 0, fetch: () => new Response() });
  config.port = free.port!;
  free.stop(true);
  writeFileSync(file, JSON.stringify(config));
  for (const d of ['bin', 'scripts']) { mkdirSync(join(origin, d), { recursive: true }); }
  writeFileSync(join(origin, 'package.json'), '{"name":"small"}');
  writeFileSync(join(origin, 'scripts/bootstrap-artifacts.sh'), 'touch generated');
  chmodSync(join(origin, 'scripts/bootstrap-artifacts.sh'), 0o755);
  sh(origin, 'git', 'init', '-qb', 'main');
  landed(serves('first'));
  sh(dir, 'git', 'clone', '-q', origin, tree);
});
afterAll(async () => {
  await server().stop();
  rmSync(dir, { recursive: true, force: true });
});

describe('a small server in a tree of its own', () => {
  it('is begun, brought to the newest main with its rooms copied, and ended', async () => {
    expect(await server().status()).toBe(1);
    expect(await server().start(file)).toBe(0);
    expect(await version()).toBe('first');
    writeFileSync(join(config.sessions, 'room.json'), 'a life');
    const second = landed(serves('second'));
    expect(await server().restart(file)).toBe(0);
    expect([await version(), at()]).toEqual(['second', second]);
    expect(readFileSync(`${config.sessions}.before/room.json`, 'utf8')).toBe('a life');
    expect(existsSync(join(config.sessions, 'room.json'))).toBe(true);
    expect(await server().stop()).toBe(0);
    expect(await version()).toBe('down');
  }, 30_000);

  it('a main that does not come up is left for the version before it', async () => {
    const good = at();
    expect(await server().start(file)).toBe(0);
    landed('process.exit(1);');
    expect(await server().restart(file)).toBe(1);
    expect([await version(), at()]).toEqual(['second', good]);
  }, 30_000);

  it('a tree with changes of its own, and a port another program holds, are left alone', async () => {
    writeFileSync(join(tree, 'package.json'), '{"name":"mine"}');
    expect(await server().restart(file)).toBe(1);
    expect(await version()).toBe('second');
    expect(await server().stop()).toBe(0);
    const other = Bun.serve({ port: config.port, hostname: '127.0.0.1', fetch: () => new Response('other') });
    await expect(server().stop()).rejects.toThrow('held by another program');
    expect(await version()).toBe('other');
    await other.stop(true);
  }, 30_000);

  it('probes MCP with the bearer and seeks OAuth metadata only for a configured issuer', () => {
    for (const issuer of [undefined, 'https://login.example/']) {
      const command = PlayTunnel.command('client', 'http://127.0.0.1:9000', 9001, { KYRIE_OAUTH_ISSUER: issuer });
      const value = (flag: string) => command[command.indexOf(flag) + 1];
      expect(value('--mcp.oauth-discovery')).toBe(issuer ? 'auto' : 'disabled');
      expect(value('--mcp.discovery-extra-headers')).toBe('Authorization: env:KYRIE_MCP_AUTH');
      expect(value('--mcp.extra-headers')).toBe('Authorization: env:KYRIE_MCP_AUTH');
    }
  });

  it('its log is told a request to a line, and followed as more comes', async () => {
    const log = join(dir, 'work/server.log'), asked = (tool: string) => `${JSON.stringify({ at: '2026-12-30T22:14:47.958Z',
      event: 'request', requestId: 'r', method: 'POST', operation: 'mcp', status: 200, ms: 8, rssMb: 272, tool, bytes: 9,
      client: 'claude/1.0', as: 'dm', ...tool === 'command' ? { act: 'ask(morgan)', words: 'Ask Morgan\n\u001b[31mfor help', room: 'inn',
        revision: 13, world: 'oubliette/s0', life: 'Edith, warrior', place: 'cold_road', time: 'Day 2, 2:20 p.m.' } : {} })}\n`;
    // A greeting that went well is left out; one refused says why.
    const greeting = (more: object) => `${JSON.stringify({ at: '2026-12-30T22:14:47.958Z', event: 'request', operation: 'mcp',
      rpc: 'initialize', client: 'claude/1.0', ms: 1, ...more })}\n`;
    writeFileSync(log, `not data\n${asked('catalog')}${greeting({ status: 202 })}${
      greeting({ status: 400, refused: 'Bad Request' })}${asked('command')}`);
    said.length = 0;
    expect(await server().logs(['logs'])).toBe(0);
    expect(said.map(line => line.replace(/^2026-12-3\d \d\d:\d\d:47 {2}/, ''))).toEqual(['not data',
      'claude/1.0 dm  catalog  8 ms', 'claude/1.0  initialize  REFUSED 400 Bad Request  1 ms',
      'claude/1.0 dm  command "Ask Morgan [31mfor help"  inn r13  oubliette/s0  Edith, warrior  '
        + 'cold_road, Day 2, 2:20 p.m.  8 ms']);
    said.length = 0;
    expect(await server().logs(['logs', '--all', '-n', '3'])).toBe(0);
    expect(said[0]).toEndWith('initialize  1 ms');
    expect(said[2]).toEndWith('rssMb=272  bytes=9  request=r');
    writeFileSync(log, asked('catalog'));
    expect(await server().logs(['logs', '-n', 'few'])).toBe(1);
    const follows = Bun.spawn([process.execPath, 'bin/kyrie', 'play-server', 'logs', '--tail', '-n', '1', '--config', file],
      { stdout: 'pipe' }), reader = follows.stdout.getReader();
    expect(new TextDecoder().decode((await reader.read()).value)).toContain('catalog');
    appendFileSync(log, asked('command'));
    expect(new TextDecoder().decode((await reader.read()).value)).toContain('command');
    follows.kill();
    await follows.exited;
  }, 30_000);
});
