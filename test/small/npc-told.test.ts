import { describe, expect, it, spyOn } from 'bun:test';
import { Tiny } from '../support/tiny';
import { PlayerView } from '../../src/presentation/player-view';
import { Chronicle } from '../../src/presentation/chronicle';

// Each probe on the kernel and the packages it reads (OR-407).
const start: typeof Tiny.start = (kyr, options = {}) => Tiny.start(kyr, { horizon: ['conflict'], ...options });

// What someone else is seen to do is told in its author's words, or not at all (NP-13, UNT-108): an act with no Seen of
// its own had gone into the story under its label, the player's imperative after whoever did it ("The raiding party:
// Fall on You"). The shared rules' assail now says it; an author's act that says nothing leaves its doing to the scene.
const yard = (pursuit: string) => `
  Place yard "the yard" is room outdoors.
  Company party "You" of 1 at yard.
  Relation marked(place).
  Action mark(actor: group, site: place) "Chalk a sign on {site}" {
    Requires able(actor) and at(actor, site) and not marked(site).
    On success { Assert marked(site). }
  }
  Person raiders "the raiding party" at yard {
    Role "raiders". Ancestry goblin. Calling thief. Level 1. Numbers 3. Uses go, assail, mark. Plans 6 steps. }
  ${pursuit}
  Goal false.`;
const told = (t: Tiny) => PlayerView.chronicle(t.campaign).filter(e => e.kind === 'npc').map(e => e.text);

describe('what others are seen to do', () => {
  it('is told in the words of the act: the raiding party closes to attack, not "Fall on You"', async () => {
    const t = await start(yard('Pursuit hunt for raiders "hunting" priority 10 when true seeks assails(raiders, party) using assail.'));
    const whole = spyOn(Chronicle, 'of');
    await t.perform('wait(party)'); t.look();
    const { campaign: c } = t, asked = whole.mock.calls.length;
    whole.mockRestore();
    expect(t.campaign.events[0]!.npc?.map(n => n.action)).toEqual(['assail(t__raiders,party,t__yard)']);
    expect(told(t)).toEqual(['The raiding party closes to attack.']);
    // By its telling from the act alone, as the whole log has it, which is not read for it (OR-13571).
    expect([asked, Chronicle.witnessed(c, { elapsed: 0 }, c)])
      .toEqual([0, PlayerView.chronicle(c).filter(e => e.kind === 'npc')]);
  });
  it('is not told by its label where its author gave it no words', async () => {
    const t = await start(yard('Pursuit sign for raiders "marking" priority 10 when true seeks marked(yard) using mark.'));
    await t.perform('wait(party)');
    expect(t.campaign.events[0]!.npc?.map(n => n.action)).toEqual(['t__mark(t__raiders,t__yard)']);
    expect(told(t)).toEqual([]);
  });
});
