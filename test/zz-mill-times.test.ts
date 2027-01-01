import { it } from 'bun:test';
import { MillWalk } from './support/mill-walk';
import { CreatureFacts } from '../src/campaign/creature-facts';
import { FieldUse } from '../src/campaign/field-use';
// A scratch reading, never to land: the mill's whole walk by the hundred acts, and who has a condition that runs.
it('the mill by the hundred acts', async () => {
  const P = MillWalk.prototype as unknown as { play(...a: any[]): Promise<boolean>; states: Map<string, unknown>; queue: unknown[] };
  const own = P.play, start = performance.now(), why = new Map<string, number>(); let n = 0, last = start, facts = 0, factMs = 0, ticks = 0, hist = 0;
  const F = CreatureFacts as unknown as { project(...a: unknown[]): unknown }, wasF = F.project;
  F.project = function(this: unknown, ...a: unknown[]) { const t = performance.now(); facts++; try { return wasF.apply(this, a); } finally { factMs += performance.now() - t; } };
  const U = FieldUse as unknown as { advance(...a: any[]): boolean; clocked: { of(s: unknown): readonly (string | undefined)[] } }, wasU = U.advance;
  U.advance = function(this: unknown, ...a: any[]) {
    const store = a[0], on = U.clocked.of(store).filter(x => !!x).map(id => { const c = store.peek(id);
      return `${id}${c.state.spellHistory ? ' history' : ''}[${c.state.conditions.map((s: any) => `${s.id}:${s.clock ?? '-'}`).join()}]`; });
    const out = wasU.apply(this, a);
    if (out) { ticks++; const k = on.join(' '); why.set(k, (why.get(k) ?? 0) + 1); }
    return out;
  };
  P.play = async function(this: typeof P, ...a: any[]) {
    hist += a[1].campaign.history.length;
    if (n && n % 200 === 0) {
      const now = performance.now();
      console.log(`ZZ ${n}: ${Math.round(now - last)} ms, in all ${Math.round((now - start) / 1000)} s; states ${this.states.size} waiting ${this.queue.length} history ${Math.round(hist / 200)} facts ${facts} in ${Math.round(factMs)} ticks ${ticks} rss ${Math.round(process.memoryUsage().rss / 1e6)}`);
      if (n % 1000 === 0) { for (const [k, v] of [...why].sort((x, y) => y[1] - x[1]).slice(0, 4)) { console.log('ZZ    ', v, k.slice(0, 300)); } why.clear(); }
      last = now; facts = factMs = ticks = hist = 0;
      if (now - start > 2_400_000) { throw new Error('enough'); }
    }
    n++; return own.apply(this, a);
  };
  try { const w = await MillWalk.whole('nothing'); console.log('ZZ whole', n, 'acts', w.states.size, 'states', Math.round((performance.now() - start) / 1000), 's'); } catch (e) { if ((e as Error).message !== 'enough') { throw e; } }
}, 3_000_000);
