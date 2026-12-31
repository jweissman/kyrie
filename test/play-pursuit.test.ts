import { describe, expect, it } from 'bun:test';
import { PlayAdjudication, type TableState } from '../src/cli/service/play-adjudication';
import { PlayPursuit } from '../src/cli/service/play-pursuit';

// The walk itself, on a live Long Man, is in the-long-man-company.test.ts.
describe('where pursue hands back', () => {
  it('passes mere moving, and stops at a talk begun, a light gone out, a check or a fight', () => {
    const moved = { kind: 'action' as const, consequences: [{ kind: 'moved' }], checks: [], dialogue: [] };
    expect(PlayPursuit.stop(moved, {})).toBeUndefined();
    expect(PlayPursuit.stop({ ...moved, act: { declaration: 'talk_to' } }, {})).toBe('conversation');
    expect(PlayPursuit.stop(moved, { offer: { primary: [{ id: 'take_leave(longman__folk)' }] } } as never))
      .toBe('conversation');
    expect(PlayPursuit.stop({ ...moved, consequences: [{ kind: 'condition', condition: 'torchlit' }] }, {}))
      .toBe('condition');
    expect(PlayPursuit.stop({ ...moved, checks: [{}] } as never, {})).toBe('risk');
    expect(PlayPursuit.stop({ kind: 'fight' }, {})).toBe('fight');
  });
});

describe('adjudication beside a fall', () => {
  it('refuses to adjudicate while anyone in the company has fallen: a fall, a death and a system shock are the dice\'s', async () => {
    const hp: Record<string, number> = { elen: 4, bran: 0 };
    const campaign = { partyIds: ['elen', 'bran'], creatureStore: { get: (id: string) => ({ state: { hp: hp[id] } }) } };
    const live = { stored: { receipts: [] }, runner: { session: { campaign } } } as unknown as TableState;
    await expect(PlayAdjudication.prepare(live, { sessionId: 'fallen', expectedRevision: 0, actor: 'party',
      label: 'Wake Bran', intent: 'Bran is only stunned', reason: 'He was lucky', minutes: 10, success: ['+1 gold'],
      result: 'He sits up.' }))
      .rejects.toThrow('No adjudication while anyone in the company has fallen');
  });
});
