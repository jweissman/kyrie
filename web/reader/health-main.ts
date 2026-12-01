import { EngineClient } from './engine-client';
import { Build } from './build';
import type { Frame, Member } from '../../src/creation/protocol';
import type { EngineHealth } from '../engine/engine-guard';

// /health (the owner, 30 November: "a /health page on the deployed app: smoke tests the live system and reports
// stats invisible to us today"; doc/architecture/rca/2026-11-30-ambiguous-command.md): health.html beside the page.
// It loads the engine as the page does (engine.js, in its worker), begins a seeded life on the reference world and
// plays a few acts of it live, then says what is true of this build: the page's commit and the engine's stamp, the
// start to its first frame, a decision's time, and the engine's census (offers that collided or were pruned, errors
// caught at its boundary). Red on any count of the census, any error, or nothing left to do. Nothing leaves the
// browser: it is a page the owner or CI opens (pages.yml's smoke step: scripts/health-smoke.ts reads data-health).
export class HealthPage {
  static readonly seed = 's0';
  static readonly steps = 6;
  static readonly party: Member[] = [{ name: 'Wenna', raceId: 'human', classId: 'warrior' } as Member];
  static async run(): Promise<void> {
    const rows: [string, string][] = [['the page built from', Build.commit]], errors: string[] = [];
    const began = performance.now(), engine = new EngineClient(() => undefined), times: number[] = [];
    let health: EngineHealth | undefined;
    try {
      let frame = await engine.request<Frame>({ kind: 'begin', campaign: 'world', seed: this.seed, opening: 'none',
        party: this.party });
      rows.push(['a new life on s0 to its first frame', this.ms(performance.now() - began)]);
      for (let i = 0; i < this.steps; i++) {
        const command = this.next(frame, i);
        if (!command) { errors.push(`nothing left to do after ${i} acts`); break; }
        const at = performance.now();
        frame = await engine.request<Frame>({ kind: 'perform', command });
        times.push(performance.now() - at);
      }
      rows.push([`a decision (${times.length} acts), median`, this.ms(this.median(times))],
        ['a decision, the slowest', this.ms(Math.max(0, ...times))]);
      health = await engine.request<EngineHealth>({ kind: 'health' });
    } catch (error) { errors.push(error instanceof Error ? error.message : String(error)); }
    if (health) {
      rows.push(['the engine built from', `${health.commit} (stamp ${health.stamp})`],
        ...Object.entries(health.counts).map(([k, v]) => [this.census[k] ?? k, String(v)] as [string, string]),
        ...health.last.map(c => [`${c.at}${c.command ? ` (${c.command})` : ''}`, c.error] as [string, string]));
    }
    const ok = !!health && !errors.length && Object.values(health.counts).every(v => v === 0);
    this.draw(ok, rows, errors);
  }
  static readonly census: Record<string, string> = { collided: 'offers that met another\'s id (collided)',
    twinned: 'one act offered twice over, offered once (twinned)',
    pruned: 'offers dropped because presenting them threw (pruned)',
    caught: 'engine errors caught at the boundary (caught)' };
  // The next act of the walk: a row of the place's question that does something in the world, keyed by the turn.
  static next(frame: Frame, i: number): string | undefined {
    const rows = (frame.question?.place?.rows ?? []).flatMap(r => r.command && !/^(view:|focus:|travel:|follow:)/
      .test(r.command) ? [r.command] : []);
    return rows.length ? rows[i % rows.length] : undefined;
  }
  static median(xs: number[]): number {
    const s = [...xs].sort((a, b) => a - b);
    return s.length ? s[Math.floor(s.length / 2)]! : 0;
  }
  static ms(n: number): string { return `${Math.round(n)} ms`; }
  static draw(ok: boolean, rows: [string, string][], errors: string[]) {
    const out = document.getElementById('health')!, verdict = document.createElement('h1'), table = document.createElement('table');
    verdict.textContent = ok ? 'Healthy' : 'Not healthy';
    for (const [k, v] of [...rows, ...errors.map(e => ['error', e] as [string, string])]) {
      const tr = table.insertRow();
      tr.insertCell().textContent = k;
      tr.insertCell().textContent = v;
    }
    out.replaceChildren(verdict, table);
    document.body.dataset.health = ok ? 'ok' : 'fail';
  }
}
void HealthPage.run();
