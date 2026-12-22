import { describe, expect, it } from 'bun:test';
import { WorldAssembler } from '../src/world/world-assembler';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PlaySession } from '../src/session/play-session';
import { PlayerView } from '../src/presentation/player-view';
import { KyrLint } from '../src/cli/kyr-lint';
import { ModuleWriter, type Change } from 'kyr-lang';
import { Played } from './support/played';

// Generated worlds are held to what an author's adventure is: they lint without an error. Linting them as the
// architecture review asked of hazards found that a1's and wren's arcane symbols, an Orsino wonder, applied a focus
// the game cannot yet run (it gives spell slots too), and would have failed when touched. Such a wonder is met, and
// gives nothing.
describe('a generated world', () => {
  // One seed a test: the five together ran past eight minutes on CI's contended runners (12 November).
  for (const seed of ['a1', 'thorn', 'd4', 'wren', 'cov2']) {
    it(`lints ${seed} without an error`, async () => {
      const w = await WorldAssembler.assemble(seed, NodeBundleSource.shared,
        { origin: 'wanderer', party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] });
      const errors = (await KyrLint.campaign(w.path, w.source)).filter(f => f.level === 'error');
      expect([seed, errors.map(f => f.message)]).toEqual([seed, []]);
    }, 300000);
  }
  it('has a wonder whose power cannot be run met without failing', async () => {
    const w = await WorldAssembler.assemble('s0', NodeBundleSource.shared,
      { origin: 'wanderer', party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] });
    const s = await PlaySession.start(w.path, 's0', w.source);
    const c = s.campaign as unknown as { world: { apply(c: Change[]): unknown }; commit(w: unknown): void };
    // On s0, which draws the symbols (a1 did, until the sculpture joined the wonders drawn from). Wherever the world
    // has set its symbols: the room moves as Orsino's wonders are drawn.
    // The symbols themselves, not their power (region__wonder_arcane_symbols_power, declared before them).
    const symbols = s.campaign.module.entities.find(e => /^region__wonder_arcane_symbols(_\d+)?$/.test(e.id))!.id;
    const room = s.campaign.world.one('at', symbols)!;
    c.commit(c.world.apply([{ kind: 'assert', call: ModuleWriter.call('at', 'party', room) },
      { kind: 'retract', call: ModuleWriter.call('unlit', room) }]));
    const meet = PlayerView.choices(s.campaign).find(x => /the glowing symbols$/.test(x.choice.name))!;
    expect((await Played.leg(s, meet.choice.id)).result).toBe('success');
  }, 360000);
});
