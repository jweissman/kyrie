import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Played } from '../support/played';
import { EngineHost } from '../../web/engine/engine-host';
import { ActionFeedbackView } from '../../src/presentation/action-feedback';
import { Narrator } from '../../src/presentation/narrator';
import type { Frame } from '../../src/creation/protocol';
import { PlayerView } from '../../src/presentation/player-view';
import { ScreenModel } from '../../src/ui/screen-model';

// What teaches the company something is told, wherever it was said (OR-13500): the innkeeper of Brookhold spoke of a
// green lamp as the company went by to the gate, the page told of the gate alone, and an aim about the lamp stood in
// the book ever after. A green gone by, where Alarion speaks of a lamp and a sign is to be read, and a gate beyond it
// with three sentences of its own.
const road = `
  Place chapel "the chapel" is room outdoors. Place green "the green" is room outdoors. Place gate "the gate" is room outdoors.
  Passage lane "the lane" is path between chapel and green. Passage walk "the walk" is path between green and gate.
  Company party "You" of 1 at chapel.
  Discovery lamp "A green lamp used to hang over Randal's door.". Discovery spice "The reeve's man buys spice.".
  Discovery cart "A cart lies in the pond.". Discovery hay "They cut hay here.". Relation hailed(group). Relation later(group).
  Rule home when at(party, chapel) and been(party, gate) and not later(party) { Assert later(party). }
  Observe green_scene at green as fixture when true "Grass runs down to a pond." teaches hay.
  Observe green_pond at green as fixture when later(party) "A cart lies in the pond, its wheels in the air." teaches cart.
  Objective haul when knows(party, cart) toward green "Haul the cart out of the pond.".
  Observe green_sign at green as sign when later(party) "A bill says that the reeve's man buys spice." teaches spice.
  Rule lamp_said when at(party, green) and later(party) and not knows(party, lamp)
    says "'A green lamp used to hang over that door,' says Alarion. 'It is gone now.'" teaches lamp { }
  Rule hail when at(party, gate) and later(party) and not hailed(party) says "'Mind the cart,' says a carter. 'Mind the step. Mind the dog.'" {
    Assert hailed(party).
  }
  Goal false.`;
class Telling {
  // The way walked once and back, before anything is said on it, so that it is known.
  private static async walked(): Promise<Tiny> {
    const t = await Tiny.start(road, { horizon: ['bonds', 'inhabitants', 'belongings'] });
    for (const [way, to] of [['lane', 'green'], ['walk', 'gate'], ['walk', 'green'], ['lane', 'chapel']]) {
      await t.perform(`go(t__${way},t__${to})`);
    }
    return t;
  }
  // Come to the gate by the green in one press, as the page tells it, and as the runner does.
  static async page(): Promise<string> {
    const t = await this.walked(), host = new EngineHost(() => undefined);
    host.adopt(t.session);
    const frame = await host.handle({ kind: 'travel', destination: 't__gate' }) as Frame;
    return JSON.stringify(frame.question!.told);
  }
  static async runner(): Promise<string> {
    const t = await this.walked(), c = t.campaign, before = PlayerView.observe(c);
    const event = await Played.leg(t.session, 'travel:t__gate');
    const leaf = Narrator.leaf(c, ScreenModel.build(c), { event, feedback: ActionFeedbackView.read(c, event, before),
      said: 'Set out', moved: true }), unsaid = new Set(leaf.glanced?.unsaid);
    return leaf.exchange!.lines.map(l => l.text).filter(l => !unsaid.has(l)).join('\n');
  }
}
describe('what a journey was taught on its way', () => {
  it('is told where it ends, and where it was said, by the page and the runner alike', async () => {
    for (const told of [await Telling.page(), await Telling.runner()]) {
      expect(told).toMatch(/At the green, .A green lamp used to hang over that door,. says Alarion\./);
      expect(told).toContain('A bill says that the reeve');
      expect(told).toContain('A cart lies in the pond');
      expect(told).toContain('Mind the cart');
      // What a place gone by shows of itself waits, as it does come to.
      expect(told).not.toContain('Grass runs down');
    }
  });
});

// So where the company stops: a line of the place's own that an aim comes of is not left for a look behind the place's
// three sentences, though it is only how the place stands (keep's bier, whose dead lord two aims come of).
describe('a line of a place that an aim comes of', () => {
  const crypt = (aim: string) => `
    Place stair "the stair" is room. Place crypt "the crypt" is room. Passage steps "the steps" is path between stair and crypt.
    Company party "You" of 1 at stair. Discovery dead "The lord is dead.".
    Observe crypt_scene at crypt as fixture when true "The vault is low. Its ribs are cut with oak leaves. Dust lies on all of it.".
    Observe bier at crypt as fixture when true "Under a cloth on the bier lies a man of sixty in his good coat." teaches dead.
    ${aim}
    Goal false.`;
  const come = async (aim: string) => {
    const t = await Tiny.start(crypt(aim), { horizon: [], unread: true });
    await t.perform('go(t__steps,t__crypt)');
    return t.leaf.glanced!.situation.join(' ');
  };
  it('is told as the company comes', async () => {
    expect(await come('Objective tell when knows(party, dead) toward stair "Tell the hall that its lord is dead.".'))
      .toContain('lies a man of sixty');
    expect(await come('')).not.toContain('lies a man of sixty');
  });
});
