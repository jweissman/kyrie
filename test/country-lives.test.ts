import { describe, expect, it, spyOn } from 'bun:test';
import { EngineHost } from '../web/engine/engine-host';
import { ModuleBundle } from '../src/campaign/module-bundle';
import { Digest } from '../src/session/digest';
import type { PlaySession } from '../src/session/play-session';
import { PlayerView } from '../src/presentation/player-view';
import { Played } from './support/played';

// Lives begun one after another by one page's engine, each into the country it keeps (CountryCache, OR-4544): a life
// comes in as a fresh company over the same country, sees nothing of the life before it, and is the very life begun
// whole by an engine that kept nothing; a game resumed takes up nothing kept for a start (it is its save's), and a
// game saved and opened again plays on as the one never put down.
const seed = 'kite';
const life = (name: string, classId = 'warrior') => ({ kind: 'begin' as const, campaign: 'world', seed,
  origin: 'wanderer', party: [{ name, raceId: 'human', classId }] });
const session = (host: EngineHost) => (host as unknown as { session: PlaySession }).session;
const kept = (host: EngineHost) => ({ digest: Digest.of(session(host).campaign),
  checkpoint: JSON.stringify(session(host).checkpoint()) });
// An act done in the game: the first offered of those that pass time or speak (always offered, and changing the
// world), by its choice's id.
async function act(host: EngineHost): Promise<string> {
  const choices = PlayerView.choices(session(host).campaign);
  const c = choices.find(x => /^Talk to /.test(x.choice.name)) ?? choices.find(x => x.choice.name === 'Wait a while')!;
  await Played.leg(session(host), c.choice.id);
  return c.choice.id;
}
// A life as it is kept, but for its dice, which each after the first in a world has of its own (LifeLuck, OR-12674).
const undiced = (host: EngineHost) => {
  const { digest, checkpoint } = kept(host);
  return { digest, checkpoint: checkpoint.replace(/,"luck":"[^"]*"/g, '') };
};
async function whole(name: string, classId = 'warrior') {
  const host = new EngineHost(() => undefined);
  await host.handle(life(name, classId));
  return kept(host);
}
describe('lives begun into a country kept', () => {
  it('are each a fresh company, nothing of the life before, as begun whole; resumed games take nothing kept', async () => {
    const host = new EngineHost(() => undefined), installs = spyOn(ModuleBundle, 'load');
    const ids = () => installs.mock.calls.map(c => (c[0] as { id: string }).id);
    try {
      // The first life makes the country, and changes its world by acting in it: somebody talked to, then a while
      // waited, which ends the talk (a talk just opened is told as the next page is asked, and so after a save).
      await host.handle(life('Wenna'));
      for (let i = 0; i < 2; i++) { await act(host); }
      const first = JSON.stringify((JSON.parse(await host.handle({ kind: 'checkpoint' }) as string) as
        { checkpoint: unknown }).checkpoint);
      // A second life: the country taken up, a company of its own, nothing of Wenna's.
      installs.mockClear();
      await host.handle(life('Mira', 'mage'));
      expect(ids().includes('region')).toBe(false);
      expect(undiced(host)).toEqual(await whole('Mira', 'mage'));
      // Restarted as Wenna: a fresh company over the same country, not the one that acted.
      installs.mockClear();
      await host.handle(life('Wenna'));
      expect(ids().includes('region')).toBe(false);
      expect(undiced(host)).toEqual(await whole('Wenna'));
      // Wenna's game resumed: its save's, nothing kept for a start taken up for it, and the country still kept.
      installs.mockClear();
      await host.handle({ kind: 'resume', saved: JSON.stringify({ checkpoint: JSON.parse(first) }) });
      expect(ids()).toEqual([]);
      expect(JSON.stringify(session(host).checkpoint())).toBe(first);
      installs.mockClear();
      await host.handle(life('Mira', 'mage'));
      expect(ids().includes('region')).toBe(false);
      // Saved and opened again elsewhere, Mira's game plays on as the one never put down.
      await act(host);
      const saved = await host.handle({ kind: 'checkpoint' }) as string, on: string[] = [];
      for (let i = 0; i < 2; i++) { on.push(await act(host)); }
      const again = new EngineHost(() => undefined);
      await again.handle({ kind: 'resume', saved });
      for (const id of on) { await Played.leg(session(again), id); }
      expect(Digest.of(session(again).campaign)).toBe(Digest.of(session(host).campaign));
    } finally { installs.mockRestore(); }
  }, 300000);
});
