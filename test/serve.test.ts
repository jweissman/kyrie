import { describe, expect, it } from 'bun:test';
import { PlayService } from '../src/cli/service/play-service';
import { MemorySessionRepository } from '../src/cli/service/memory-session-repository';
import { Serve } from '../src/cli/serve';

// One game kept between requests (the forward-design record's second prototype): started once, then looked at and
// played by the page's own choice ids, its answers what the page draws from, made small; and kept, it plays on.
describe('a game served a line at a time', () => {
  it('starts once, plays by the page\'s ids, shows a card, and keeps', async () => {
    const serve = new Serve();
    const started = await serve.handle({ op: 'start', world: 'kahitude', origin: 'debt', as: 'human/warrior/Ralf' }) as
      { view: ReturnType<Serve['view']> };
    expect(started.view.at.id).toBe('region__s1_shop');
    const lead = started.view.led[0]!;
    expect(started.view.choices.some(c => c.id === (lead.for ?? lead.command))).toBe(true);
    const acted = await serve.handle({ op: 'act', id: lead.for ?? lead.command! }) as { result: string; told: string[] };
    expect([acted.result, acted.told.length > 0]).toEqual(['success', true]);
    const card = await serve.handle({ op: 'card', id: 'region__s1_merchant' }) as { card: { name: string } };
    expect(card.card.name).toBe('Tuck, woodwright');
    const kept = await serve.handle({ op: 'checkpoint' }) as { checkpoint: { version: number } };
    expect(kept.checkpoint.version).toBe(2);
    await expect(serve.handle({ op: 'nothing' })).rejects.toThrow('No such op');
  }, 120000);
});

describe('the same generated country through the play service', () => {
  it('starts, observes, commits idempotently, persists, and resumes one authoritative session', async () => {
    const repository = new MemorySessionRepository(), service = new PlayService(repository, 2);
    const begun = await service.call({ operation: 'start_session', input: { sessionId: 'shared-evening',
      world: 'kahitude', origin: 'debt', character: { name: 'Ralf', ancestry: 'human', calling: 'warrior' } } },
    { role: 'dm' }) as { session: { revision: number }; observation: { offer: { primary: { id: string; does?: string }[] } } };
    expect(begun.session.revision).toBe(0);
    const player = await service.call({ operation: 'info', input: { sessionId: 'shared-evening',
      id: 'region__s1_merchant' } }, { role: 'player' }) as { card: { truth?: unknown } };
    expect(player.card.truth).toBeUndefined();
    await expect(service.call({ operation: 'inspect', input: { sessionId: 'shared-evening',
      id: 'region__s1_merchant' } }, { role: 'player' })).rejects.toThrow('DM authority');
    const dm = await service.call({ operation: 'inspect', input: { sessionId: 'shared-evening',
      id: 'region__s1_merchant' } }, { role: 'dm' }) as { card: { truth?: unknown } };
    expect(dm.card.truth).toBeDefined();
    const actions = await service.call({ operation: 'available_actions', input: { sessionId: 'shared-evening' } },
      { role: 'player' }) as { revision: number; actions: { id: string; does?: string }[] };
    const action = actions.actions[0]!;
    const input = { sessionId: 'shared-evening', actionId: action.id,
      expectedRevision: actions.revision, requestId: 'turn-1' };
    const first = await service.call({ operation: 'command', input }, { role: 'player' }) as
      { revision: number; observation: { turn: number };
        receipt: { id: string; category: string; act?: unknown; narration: string[] } };
    const repeated = await service.call({ operation: 'command', input }, { role: 'player' });
    expect(repeated).toEqual(first);
    expect(first.receipt).toMatchObject({ id: 'turn-1', category: 'canonical' });
    if (!first.receipt.act) { expect(first.receipt.narration).toEqual([]); }
    await expect(service.call({ operation: 'command', input: { ...input, requestId: 'turn-stale' } },
      { role: 'player' })).rejects.toThrow('Revision conflict');

    const restarted = new PlayService(repository, 2);
    const resumed = await restarted.call({ operation: 'resume_session', input: { sessionId: 'shared-evening' } },
      { role: 'player' }) as { session: { revision: number }; observation: { turn: number } };
    expect(resumed.session.revision).toBe(first.revision);
    expect(resumed.observation.turn).toBe(first.observation.turn);
    const history = await restarted.call({ operation: 'history', input: { sessionId: 'shared-evening' } },
      { role: 'player' }) as { receipts: { id: string }[] };
    expect(history.receipts.map(r => r.id)).toContain('turn-1');
  }, 240000);
});
