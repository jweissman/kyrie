import { describe, expect, it } from 'bun:test';
import { SessionAttention } from '../../src/session/session-attention';
import type { AttentionState } from '../../src/presentation/attention';
import type { Request } from '../../src/creation/protocol';
import { TerminalPicker } from '../../src/cli/terminal-picker';
import { Considering } from '../../web/reader/considering';
import { ZxAttention } from '../../web/reader/spectrum/zx-attention';

// The three clients' attention as one state the session holds (OR-7613's acceptance): the terminal's picker,
// the page's considered row and the Spectrum's lit row, each given the same walk over the same rows, each tell the
// session the same (the terminal its session directly; the page and the Spectrum through the engine, as
// EngineHost answers them: SessionAttention.hosted), and each session holds the same attention after every step;
// a screen drawn anew, the Spectrum lights what its session says.
type Step = { rows: string[]; to?: string; take?: string };
const walk: Step[] = [{ rows: ['a', 'b', 'c'], to: 'b' }, { rows: ['a', 'b', 'c'], to: 'c' },
  { rows: ['c', 'd'] }, { rows: ['c', 'd'], to: 'd' }, { rows: ['c', 'd'], take: 'd' }, { rows: ['a', 'd'] }];
const row = (id: string) => ({ id, label: `Row ${id}` });
class Walked {
  static async terminal(): Promise<AttentionState[]> {
    const attention = new SessionAttention(), out: AttentionState[] = [];
    for (const s of walk) {
      attention.offered(s.rows);
      if (s.to) {
        const picker = new TerminalPicker({ title: 'Here', rows: s.rows.map(row),
          ...attention.attended ? { focus: attention.attended } : {}, attend: attention.attend.bind(attention) });
        while (picker.focused?.id !== s.to) { picker.press({ name: 'down' }); }
      }
      if (s.take) { attention.taken(s.take); }
      out.push(attention.state);
    }
    return out;
  }
  // The engine as the page and the Spectrum are answered: an attention request or a row taken (perform).
  private static host(attention: SessionAttention): (r: Request) => Promise<unknown> {
    return r => Promise.resolve(SessionAttention.hosted(attention, r as never) ?? null);
  }
  static async page(): Promise<AttentionState[]> {
    const attention = new SessionAttention(), out: AttentionState[] = [], tell = Walked.host(attention);
    const considering = new Considering();
    considering.tell = tell;
    for (const [n, s] of walk.entries()) {
      await tell({ kind: 'attention', event: { kind: 'offered', available: s.rows } });
      if (s.to) { considering.set(`look ${s.to}`, n, s.to, s.rows); await Promise.resolve(); }
      if (s.take) { await tell({ kind: 'perform', command: s.take }); }
      out.push(attention.state);
    }
    return out;
  }
  static async spectrum(): Promise<{ states: AttentionState[]; lit: number[] }> {
    const attention = new SessionAttention(), states: AttentionState[] = [], lit: number[] = [];
    const was = ZxAttention.tell;
    ZxAttention.tell = Walked.host(attention);
    try {
      for (const s of walk) {
        const rows = s.rows.map(row);
        lit.push(await ZxAttention.offered(rows));
        if (s.to) { ZxAttention.lit(rows, s.rows.indexOf(s.to)); await Promise.resolve(); }
        if (s.take) { await ZxAttention.tell({ kind: 'perform', command: s.take }); }
        states.push(attention.state);
      }
    } finally { ZxAttention.tell = was; }
    return { states, lit };
  }
}
describe('the three clients\' attention', () => {
  it('is one state the session holds, the same events from each for the same walk', async () => {
    const terminal = await Walked.terminal(), page = await Walked.page(), spectrum = await Walked.spectrum();
    expect(page).toEqual(terminal);
    expect(spectrum.states).toEqual(terminal);
    expect(terminal.map(s => s.attended)).toEqual(['b', 'c', 'c', 'd', undefined, undefined]);
    // A screen drawn anew lights what the session says: c kept across the offer recomposed, nothing after a take.
    expect(spectrum.lit).toEqual([-1, 1, 0, 0, 1, -1]);
  });
});
