import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { EngineHost } from '../../web/engine/engine-host';
import { Prologue } from '../../src/presentation/prologue';
import { Stage } from '../../web/reader/stage/stage';
import type { Frame, Message } from '../../src/creation/protocol';
import type { ReaderApp } from '../../web/reader/reader-app';

// A fight begun by an answer on the opening's road takes the question (the owner's play, 1 December: "I click 'stand
// up to the robbers' and nothing happens, literally no change. It then says 'That can't be done right now' … now
// nothing can be 'done right now'"; OR-6400). The pedlar's robbers, stood up to and not cowed, fall on the company: a
// fight, its act pending on the fight's controller until it is over. Its frames had still asked the opening
// (Question.opening, the focus still the opening's meeting), so every client drew the opening's page and its answers
// (Stage.prologue before the fight) and never the fight; the act never settled, and every press after it was refused
// as "A command is already in progress", said to the player as the engine's refusal. A frame with a fight asks the
// fight: its hand, and nothing of the opening's (nor a talk's) pages over it; the opening is asked again once it ends.
const road = `
  Place road "the road" is room at 0, 0 outdoors.
  Company party "You" of 1 at road.
  Person robbers "the two robbers" at road {
    Role "two men of the road with a pack open between them". Ancestry human. Calling commoner. Numbers 2. Level 1.
    Peaceable. Pronouns they.
  }
  Relation answered(group).
  Initially Assert yields(robbers).
  Action stand(actor: group, site: place) "Stand up to the robbers" {
    Requires able(actor) and company(actor) and at(actor, site) and at(robbers, site) and not answered(actor).
    Resolve check(actor, intimidation, dc_fair).
    On success { Assert answered(actor). Retract at(robbers, road). }
    On failure { Assert answered(actor). Retract peaceable(robbers). Assert assails(robbers, actor). }
    Result "They go.".
    Otherwise "They laugh.".
  }
  Goal false.`;
describe('a fight begun from the opening\'s meeting', () => {
  it('asks the fight, never the opening\'s page over it, and the act settles when it ends', async () => {
    const t = await Tiny.start(road, { pages: true, party: [{ name: 'Aud', raceId: 'human', classId: 'warrior' }],
    horizon: ['inhabitants'] });
    const fights: Frame[] = [];
    const host = new EngineHost((m: Message) => { if (m.kind === 'frame' && m.frame.combat) { fights.push(m.frame); } });
    host.adopt(t.session);
    const stand = t.journey.find('Stand up to the robbers')!.command;
    // The opening at its meeting, as an origin's road tells it (Prologue): the answer is an act of the world.
    t.session.open({ title: 'On the road', beats: [], on: Prologue.onward, meeting: { who: 't__robbers',
      name: 'the two robbers', text: 'Two men are robbing a pedlar.', choices: [{ label: 'Stand up to the robbers',
        command: stand }] } });
    expect(t.session.focus.kind).toBe('opening');
    t.journey.roll('fail');
    let settled = false;
    const done = (host.handle({ kind: 'perform', command: stand }) as Promise<Frame>).finally(() => { settled = true; });
    for (let i = 0; i < 400 && !settled; i++) {
      await new Promise(r => setTimeout(r, 1));
      if (!settled && fights.length) { await host.handle({ kind: 'fight' }); }
    }
    const after = await done;
    expect(fights.length).toBeGreaterThan(0);
    const under = fights.filter(f => !f.combat?.outcome);
    expect(under.length).toBeGreaterThan(0);
    for (const f of under) {
      expect(f.question?.fight?.sections.length).toBeGreaterThan(0);
      expect(f.question?.opening).toBeUndefined();
      expect(f.question?.talk).toBeUndefined();
      // The page draws the fight, not the opening's page (Stage.prologue reads the question alone).
      expect(Stage.prologue({ state: { phase: 'play', frame: f } } as unknown as ReaderApp)).toBe(false);
    }
    // Over, the opening is asked again: what came of the answer, its one way on into the place.
    expect(after.combat?.outcome).toBeTruthy();
    expect(after.question?.opening?.page.kind).toBe('after');
  }, 30000);
});
