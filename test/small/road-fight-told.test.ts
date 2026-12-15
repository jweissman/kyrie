import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { EngineGuard } from '../../web/engine/engine-guard';
import { Prologue } from '../../src/presentation/prologue';
import { PlayCensus } from '../../src/presentation/play-census';
import type { Frame, Message } from '../../src/creation/protocol';

// The pedlar's robbers on the road (data/origins/prologue.kyrt), as small as a fight on it can be: stood up to and not
// cowed, they fall on the company; routed, a rule says they run, and the lantern is the pedlar's to give.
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
  Rule robbers_run when routed(robbers) and at(robbers, road) says "The two of them break and run over the field." {
    Retract at(robbers, road).
  }
  Rule robbers_win when yielded(party, robbers) and at(robbers, road)
    says "You are sitting in the road with blood in your mouth." {
    Retract at(robbers, road).
  }
  Goal false.`;
const ending = /break and run over the field|blood in your mouth/;
// The road begun, in the page's own host, and the stand failed: the fight begun, its frames as the page has them.
const stood = async (opening: boolean) => {
  const t = await Tiny.start(road, { pages: true, party: [{ name: 'Aud', raceId: 'human', classId: 'warrior' }],
    horizon: ['inhabitants'] });
  const fights: Frame[] = [];
  const host = new EngineGuard((m: Message) => { if (m.kind === 'frame' && m.frame.combat) { fights.push(m.frame); } });
  host.adopt(t.session);
  const stand = t.journey.find('Stand up to the robbers')!.command;
  if (opening) {
    t.session.open({ title: 'On the road', beats: [], on: Prologue.onward, meeting: { who: 't__robbers',
      name: 'the two robbers', text: 'Two men are robbing a pedlar.', choices: [{ label: 'Stand up to the robbers',
        command: stand }] } });
  }
  t.journey.roll('fail');
  let settled = false;
  const done = (host.handle({ kind: 'perform', command: stand }) as Promise<Frame>).finally(() => { settled = true; });
  for (let i = 0; i < 100 && !fights.length; i++) { await new Promise(r => setTimeout(r, 1)); }
  t.journey.roll();
  // Fought on by the game's tactics until it ends.
  const out = async () => {
    for (let i = 0; i < 400 && !settled; i++) {
      await new Promise(r => setTimeout(r, 1));
      if (!settled) { await host.handle({ kind: 'fight' }); }
    }
    return done;
  };
  return { t, host, fights, out };
};
// OR-6402 (the owner's play, 1 December, the pedlar's road): won, the opening's page after the fight said only "The
// fight is won."; the robbers' running and the lantern given were said by a rule as the fight ended, kept in the story
// (the event's perceptions), and never told: read after the fight, the story's last event was the fight's own, and the
// host took what it said for what the fight had opened on, which a fight's telling leaves out (GR-05).
const ended = async (opening: boolean) => {
  const { t, out } = await stood(opening);
  const after = await out(), told = (after.leaf.exchange?.lines ?? []).map(l => l.text).join(' ');
  expect(after.combat?.outcome).toBeTruthy();
  expect(told).toMatch(ending);
  // Narration is durable: the story keeps what was told.
  expect(JSON.stringify(t.session.campaign.history.at(-1)?.perceptions)).toMatch(ending);
  // What the fight opened on is still not told again after it (GR-05).
  expect(told).not.toContain('They laugh.');
  return after;
};
describe('a fight on the road, ended', () => {
  it('at the place tells what the world says as it ends, on the outcome\'s frame, and keeps it', async () => {
    await ended(false);
  }, 30000);
  it('on the opening\'s road tells what the world says as it ends, on the outcome\'s frame, and keeps it', async () => {
    expect((await ended(true)).question?.opening?.page.kind).toBe('after');
  }, 30000);
});
// OR-6403: a press while a command is under way (a fight waiting on the player that the page had not drawn, OR-6400)
// was refused by the host, and said on the page as the engine's refusal, "That can't be done just now", with nothing
// to do after it. Another command now is not done and not refused: it is answered by the question asked now, the
// fight's, so that the page draws what waits on the player.
describe('a press while a fight waits on the player', () => {
  it('is answered by the fight\'s question, not refused, and the fight goes on to its end', async () => {
    const { host, fights, out, t } = await stood(false);
    expect(fights.length).toBeGreaterThan(0);
    const caught = PlayCensus.caught, before = t.session.campaign.history.length;
    const again = await host.handle({ kind: 'perform', command: 'wait' }) as Frame;
    expect([!!again.combat, !!again.question?.fight?.sections.length]).toEqual([true, true]);
    expect(PlayCensus.caught).toBe(caught);
    expect(t.session.campaign.history.length).toBe(before);
    expect((await out()).combat?.outcome).toBeTruthy();
  }, 30000);
});
