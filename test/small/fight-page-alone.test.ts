import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { EngineHost } from '../../web/engine/engine-host';
import { DangerSense } from '../../src/presentation/danger-sense';
import type { Frame } from '../../src/creation/protocol';

// A fight's page waits for no fight but its own (OR-13446). As a fight began its page had worked out what the hall it
// is in leads to: whether the rooms the aims wait in could be won, each fought through by the dice before a mark of
// the fight was drawn (twelve in this one; up to 4.5 s of waiting in a life played), and it draws none of it.
// Counted in fights played, not in milliseconds. Over, the page goes on from its place, whose leads are its own again.
const delving = `
  Place hall "the hall" is room underground.
  Place lair "the side chamber" is room underground.
  Passage arch "the arch" is passage between hall and lair.
  Person rats "the rats" at hall { Role "rats". Species rat. Numbers 4. Level 1. Lair hall. }
  Person wolves "the wolves" at lair {
    Role "wolves". Species wolf. Numbers 2. Level 2. Temperament territorial. Lair lair.
  }
  Company party "You" of 1 at hall.
  Relation done(group).
  Objective deep_aim when not done(party) toward lair "Clear the side chamber.".
  Initially Assert been(party, lair).
  Goal false.`;
describe('a fight\'s page', () => {
  it('plays out no fight of another room, and leads on from its place once it is over', async () => {
    const t = await Tiny.start(delving, { horizon: ['inhabitants'],
      party: [{ name: 'Ilse', raceId: 'human', classId: 'warrior' }] });
    const fights: Frame[] = [], begun = DangerSense.played;
    const host = new EngineHost(m => { if (m.kind === 'frame' && m.frame.combat) { fights.push(m.frame); } });
    host.adopt(t.session);
    let settled = false, played = 0;
    const done = (host.handle({ kind: 'perform', command: 'attack(t__rats)' }) as Promise<Frame>)
      .finally(() => { settled = true; });
    for (let i = 0; i < 400 && !settled; i++) {
      await new Promise(r => setTimeout(r, 0));
      if (settled || !fights.length) { continue; }
      played = DangerSense.played - begun;
      await host.handle({ kind: 'fight' });
    }
    const after = await done, under = fights.filter(f => !f.combat?.outcome);
    expect([under.length > 0, played]).toEqual([true, 0]);
    // The aims stand on the page (each is in the character's book); what they lead to here is the place's page's.
    expect(under.map(f => [f.screen.aims?.length, f.leaf.glance])).toEqual(under.map(() => [1, undefined]));
    expect([!!after.combat?.outcome, !!after.leaf.glance]).toEqual([true, true]);
  }, 30000);
});
