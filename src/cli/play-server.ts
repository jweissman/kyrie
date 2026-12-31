import { spawn } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, openSync, readFileSync, readlinkSync, renameSync, rmSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { parseEnv } from 'node:util';
import { randomBytes } from 'node:crypto';
import { PlayServerLogs } from './play-server-logs';
import { FileStore, type FileKeys } from './service/file-store';
import { PlayFiles } from './service/play-files';

// This machine's own (~/.config/kyrie/play-server.json), never the repository's, which is public: the tree it is served
// from, where its rooms are kept, the port; and the tunnel it is reached by, if any: its client, its id, and the .env
// file and name its key is read from as it starts, the key itself written nowhere.
export interface PlayServerConfig { tree: string; sessions: string; port: number;
  tunnel?: { client: string; id: string; port: number; env: string; key: string };
  // The store of files that sheets and pictures are handed over by (PlayFiles): a bucket of Backblaze's, and the names
  // in that .env file of the key's id and the key.
  files?: { env: string; id: string; key: string; bucket: string } }
type Say = (line: string) => void;

// The play server kept up on this machine (the owner, 30 December: "could you make a `kyrie` command to
// start/restart the play server?"; OR-13786): `kyrie serve --http` from a tree of its own, and the tunnel to it,
// begun and ended together.
//   bin/kyrie play-server status            whether it is up, at which commit, and how far behind main
//   bin/kyrie play-server start             as its tree stands
//   bin/kyrie play-server restart           ended, its rooms copied, its tree brought to origin/main and begun
//                                           again; if that does not come up, the version before it
//   bin/kyrie play-server restart --as-is   the same, at the version it has
//   bin/kyrie play-server stop
//   bin/kyrie play-server files             what its store of files holds, those past their time taken away
//   bin/kyrie play-server logs [--tail]     what it has logged, and what it goes on to (PlayServerLogs)
export class PlayServer {
  static readonly config = join(homedir(), '.config/kyrie/play-server.json');
  // How long it may take to answer: a cold tree reads its rules first.
  static patience = 90_000;
  constructor(private readonly c: PlayServerConfig, private readonly say: Say = console.log) {}
  static async main(args: string[]): Promise<number> {
    const [act = 'status'] = args, i = args.indexOf('--config'), file = i < 0 ? this.config : args[i + 1]!;
    if (!existsSync(file)) {
      console.error(`${file} is not there: it says where the play server runs, {"tree", "sessions", "port", "tunnel"?}.`);
      return 1;
    }
    const server = new PlayServer(JSON.parse(readFileSync(file, 'utf8')) as PlayServerConfig);
    switch (act) {
      case 'status': return server.status();
      case 'start': return server.start(file);
      case 'stop': return server.stop();
      case 'restart': return server.restart(file, args.includes('--as-is'));
      case 'run': return server.run();
      case 'files': return server.files();
      case 'logs': return server.logs(args);
      default: console.error('bin/kyrie play-server status | start | restart [--as-is] | stop | files | logs [--tail]'); return 1;
    }
  }
  async status(): Promise<number> {
    const up = await this.up(), pid = this.holder();
    const [at, behind] = [this.git('log', '-1', '--format=%h %s'), this.git('rev-list', '--count', 'HEAD..origin/main')];
    this.say(`${up ? 'Up' : pid ? 'Begun, and not answering' : 'Down'}${pid ? ` (process ${pid})` : ''}, on port ${this.c.port}.`);
    if (this.c.tunnel) { this.say(`Its tunnel is ${await this.ready() ? 'up, and ready' : 'not ready'}.`); }
    this.say(`${this.c.tree} is at ${at.slice(0, 90)}, ${behind === '0' ? 'the newest main' : `${behind} commits behind main`}.`);
    return up ? 0 : 1;
  }
  logs(args: readonly string[]): Promise<number> {
    return PlayServerLogs.show(this.log(args.includes('--tunnel') ? 'tunnel' : 'server'), args, this.say);
  }
  async files(): Promise<number> {
    const keys = this.keys();
    if (!keys) { this.say('No store of files is set for it: links are not offered.'); return 1; }
    this.say(`${keys.bucket}: ${PlayFiles.said(await new PlayFiles(new FileStore(keys)).sweep())}`);
    return 0;
  }
  private keys(): FileKeys | undefined {
    const at = this.c.files;
    return at && { id: PlayServer.key({ ...at, key: at.id }), key: PlayServer.key(at), bucket: at.bucket };
  }
  async start(file: string): Promise<number> {
    if (this.holder()) { this.say('It is running already: restart begins it again.'); return this.status(); }
    const log = openSync(this.log('play-server'), 'a');
    const run = spawn(process.execPath, [resolve(import.meta.dir, '../../bin/kyrie'), 'play-server', 'run', '--config',
      resolve(file)], { detached: true, stdio: ['ignore', log, log] });
    run.unref();
    const till = Date.now() + PlayServer.patience;
    for (; Date.now() < till && run.exitCode === null; await Bun.sleep(250)) {
      if (await this.up()) { await this.reached(); return this.status(); }
    }
    this.say(`It ${run.exitCode === null ? `has not answered in ${PlayServer.patience / 1000} seconds` : 'ended as it began'}: ${
      ''}see ${this.log('server')}.`);
    return 1;
  }
  async stop(): Promise<number> {
    const pid = this.holder();
    if (!pid) { this.say('It is not running.'); return 0; }
    const keeper = this.keeper(pid);
    process.kill(keeper, 'SIGTERM');
    for (const till = Date.now() + 15_000; Date.now() < till; await Bun.sleep(200)) {
      if (!existsSync(`/proc/${keeper}`) && !this.holder()) { this.say('Stopped.'); return 0; }
    }
    this.say(`Process ${pid} has not ended in 15 seconds. Nothing more was done to it.`);
    return 1;
  }
  async restart(file: string, asIs = false): Promise<number> {
    if (!asIs && this.git('status', '--porcelain', '--untracked-files=no')) {
      this.say(`${this.c.tree} has changes of its own, and was left as it is: --as-is begins it again without the newest main.`);
      return 1;
    }
    if (!asIs) { this.git('fetch', '-q', 'origin'); }
    const was = this.git('rev-parse', 'HEAD');
    if (await this.stop()) { return 1; }
    this.copied();
    if (asIs) { return this.start(file); }
    this.say('Bringing it to the newest main, and beginning it again: a minute or so, with nobody able to play.');
    if (this.at('origin/main') && !await this.start(file)) { return 0; }
    this.say(`The newest main did not come up. Back to ${was.slice(0, 10)}:`);
    await this.stop();
    if (this.at(was)) { await this.start(file); }
    return 1;
  }
  // Both, for as long as both stand: neither is left up without the other (the process start begins).
  async run(): Promise<number> {
    const { sessions, port, tunnel } = this.c, token = randomBytes(24).toString('hex'), files = this.keys();
    mkdirSync(sessions, { recursive: true });
    const game = this.begun([process.execPath, 'bin/kyrie', 'serve', '--http', '--host', '127.0.0.1',
      '--port', String(port), '--data', sessions], 'server', { KYRIE_DM_TOKEN: token,
        ...files ? { KYRIE_FILES_ID: files.id, KYRIE_FILES_KEY: files.key, KYRIE_FILES_BUCKET: files.bucket } : {} });
    const both = [game];
    for (const s of ['SIGTERM', 'SIGINT'] as const) { process.on(s, () => { PlayServer.end(both); }); }
    while (!game.killed && game.exitCode === null && !await this.up()) { await Bun.sleep(250); }
    if (tunnel && !game.killed && game.exitCode === null) {
      both.push(this.begun(PlayServer.client(tunnel, port), 'tunnel', { CONTROL_PLANE_API_KEY: PlayServer.key(tunnel),
        CONTROL_PLANE_TUNNEL_ID: tunnel.id, KYRIE_MCP_AUTH: `Bearer ${token}` }));
    }
    await Promise.race(both.map(p => p.exited));
    PlayServer.end(both);
    await Promise.all(both.map(p => p.exited));
    return 0;
  }
  private begun(cmd: string[], log: string, env: Record<string, string>): Bun.Subprocess {
    const out = openSync(this.log(log), 'a');
    return Bun.spawn(cmd, { cwd: this.c.tree, env: { ...process.env, ...env }, stdin: 'ignore', stdout: out, stderr: out });
  }
  private static end(both: Bun.Subprocess[]): void { for (const p of both) { p.kill('SIGTERM'); } }
  private static client(t: NonNullable<PlayServerConfig['tunnel']>, port: number): string[] {
    const by = 'Authorization: env:KYRIE_MCP_AUTH';
    return [t.client, 'run', '--mcp.server-url', `http://127.0.0.1:${port}/mcp`, '--mcp.extra-headers', by,
      '--mcp.discovery-extra-headers', by, '--mcp.oauth-discovery', 'auto', '--health.listen-addr', `127.0.0.1:${t.port}`];
  }
  private static key({ env, key }: { env: string; key: string }): string {
    const said = parseEnv(readFileSync(env, 'utf8'))[key];
    if (!said) { throw new Error(`${key} is not in ${env}`); }
    return said;
  }
  private log(name: string): string {
    mkdirSync(dirname(this.c.sessions), { recursive: true });
    return join(dirname(this.c.sessions), `${name}.log`);
  }
  private async ready(): Promise<boolean> { return !this.c.tunnel || this.answers(this.c.tunnel.port, 'readyz'); }
  // The tunnel given a while to be ready, so that what is said last is so. That it is not is the network's doing, and
  // no fault of the version begun: nothing is gone back from for it.
  private async reached(): Promise<void> {
    for (const till = Date.now() + 20_000; Date.now() < till && !await this.ready();) { await Bun.sleep(500); }
  }
  private up(): Promise<boolean> { return this.answers(this.c.port, 'healthz'); }
  private async answers(port: number, path: string): Promise<boolean> {
    return fetch(`http://127.0.0.1:${port}/${path}`, { signal: AbortSignal.timeout(2000) }).then(r => r.ok, () => false);
  }
  // The rooms as they were before this restart, one copy kept: a newer version makes no promise to read an older's.
  private copied(): void {
    const { sessions } = this.c, copy = `${sessions}.before`, next = `${copy}.new`;
    if (!existsSync(sessions)) { return; }
    rmSync(next, { recursive: true, force: true });
    cpSync(sessions, next, { recursive: true, preserveTimestamps: true });
    rmSync(copy, { recursive: true, force: true });
    renameSync(next, copy);
    this.say(`Its rooms are copied to ${copy}.`);
  }
  // Its tree brought to a commit, with what is installed and generated there.
  private at(commit: string): boolean {
    const steps = [['git', 'checkout', '-q', '--detach', commit], [process.execPath, 'install', '--frozen-lockfile'],
      ['bash', 'scripts/bootstrap-artifacts.sh']];
    return steps.every(cmd => {
      const { exitCode, stderr } = Bun.spawnSync(cmd, { cwd: this.c.tree, stdout: 'ignore', stderr: 'pipe' });
      if (exitCode) { this.say(`${cmd.join(' ')} failed: ${stderr.toString().trim().slice(-300)}`); }
      return !exitCode;
    });
  }
  private git(...args: string[]): string {
    return Bun.spawnSync(['git', '-C', this.c.tree, ...args]).stdout.toString().trim();
  }
  // Whoever serves on the port, and only if it is a play server of this tree: never another program that has the port.
  private holder(): number | undefined {
    const said = Bun.spawnSync(['ss', '-Hltnp', `sport = :${this.c.port}`]).stdout.toString();
    const pid = Number(/pid=(\d+)/.exec(said)?.[1] ?? 0);
    if (!pid) { return undefined; }
    const ours = PlayServer.command(pid).includes('bin/kyrie serve --http')
      && readlinkSync(`/proc/${pid}/cwd`) === resolve(this.c.tree);
    if (!ours) {
      throw new Error(`Port ${this.c.port} is held by another program (process ${pid}): nothing was done.`);
    }
    return pid;
  }
  // What keeps it up and ends the tunnel with it: this command's own, or the launcher it had before there was one.
  private keeper(pid: number): number {
    const parent = Number(/^PPid:\s+(\d+)/m.exec(readFileSync(`/proc/${pid}/status`, 'utf8'))?.[1]);
    return /play-server run|run-tunnel\.py/.test(PlayServer.command(parent)) ? parent : pid;
  }
  private static command(pid: number): string { return readFileSync(`/proc/${pid}/cmdline`, 'utf8').replaceAll('\0', ' '); }
}
