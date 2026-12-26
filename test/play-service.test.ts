import { describe, expect, it } from 'bun:test';
import { PlayService } from '../src/cli/service/play-service';
import { MemorySessionRepository } from '../src/cli/service/memory-session-repository';

describe('the common play service', () => {
  it('distinguishes catalog campaigns from generated-world seeds before assembly', async () => {
    const service = new PlayService(new MemorySessionRepository());
    const { campaign } = await service.call({ operation: 'draw_situation', input: {
      seed: 'rain', situation: { id: 'merrow_relief', pressure: 'lean' } } }, { role: 'dm' }) as { campaign: string };
    const standings = await service.call({ operation: 'catalog', input: { category: 'standings' } },
      { role: 'player' }) as { category: string; entries: { id: string }[] };
    expect(standings.category).toBe('standings');
    expect(standings.entries.map(s => s.id)).toContain('hero');
    await expect(service.call({ operation: 'start_session', input: { sessionId: 'draft', world: { seed: 'merrow' } } },
      { role: 'dm' })).rejects.toThrow('Invalid input');
    await expect(service.call({ operation: 'start_session', input: { sessionId: 'draft', campaign: 'The Long Man' } },
      { role: 'dm' })).rejects.toThrow('No catalog campaign');
    await expect(service.call({ operation: 'start_session', input: { sessionId: 'draft',
      campaign, character: { standing: 'commoner' } } },
    { role: 'dm' })).rejects.toThrow('standing is supported for generated worlds');
    await expect(service.call({ operation: 'start_session', input: { sessionId: 'draft', world: 'merrow', chain: 'The Long Man' } },
      { role: 'dm' })).rejects.toThrow('expected salvage, carry or recover');
  }, 240000);
});
