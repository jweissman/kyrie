import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { MenuTree } from '../../src/frame/menu-tree';
import { QuestionAsked } from '../../src/frame/question-asked';
import { FourWords } from '../../src/frame/four-words';
import type { Frame } from '../../src/creation/protocol';
import { Fold } from '../../src/presentation/fold';

// A row of the four titled by a question asks it (OR-2324, P1): "Ask Owain how many head came down" had only opened
// Owain's talk, which offered the same question again, gold, so that every led talk took two presses (a blind cold
// round on a phone, 7 December: seven times in 146 presses). Pressed, it asks: the talk opens with the question asked
// and its answer said, and the question is not offered again. The row is still the talk, the same in every client: the
// place's question (the terminal's, the runner's, the Spectrum's) and the four as the page draws them (FourWords) do
// one command and bear one mark; the session says the word once the talk is open (FourAsks).
// Setting-independent: a kitchen, a brother with two things to ask, on the kernel.
const kitchen = `
  Place kitchen "the kitchen" is room at 0, 0 indoors.
  Company party "You" of 1 at kitchen.
  Person brother "Wat" at kitchen { Role "your brother". Ancestry human. Peaceable. Pronouns he. }
  Initially Assert kin(party, brother).
  Topic father with brother "Ask Wat about Father" when true {
    Says "'He took the cart to the fair at Brough,' says Wat.".
  }
  Topic cart with brother "Ask Wat about the cart" when true {
    Says "'It came back on its own,' says Wat.".
  }
  Goal false.`;
// The frame as the page's host tells it after a press (Tiny.perform), and the question asked of it.
const asked = (t: Tiny) => {
  const frame = { screen: t.screen, leaf: t.leaf } as Frame;
  return { frame, question: QuestionAsked.settle(t.session, frame) };
};
// A girl with a bow on the green, with something to tell and willing to come along: her talk is led for the asking
// to come (the awkward world's Wenna, test/support/hythe.ts).
const green = `
  Place green "the green" is room at 0, 0 outdoors.
  Company party "You" of 1 at green.
  Person wenna "Wenna" at green { Role "a girl with a bow". Ancestry human. Peaceable. Pronouns she. }
  Entity mill_burned: fact "The mill at the ford burned in the spring.".
  Topic wenna_mill with wenna "Ask Wenna about the mill" when true once {
    Says "'Burned in the spring,' says Wenna. 'Nobody knows who lit it.'".
    On discuss { Assert knows(actor, mill_burned). }
  }
  Topic wenna_come with wenna "Ask Wenna whether she would come along" when true once {
    Says "'If you're going past the mill,' says Wenna, 'I'm coming.'".
    On discuss { Assert willing(wenna, actor). }
  }
  Goal false.`;
describe('a row of the four titled by a question', () => {
  it('asks it at one press: the talk opens on its answer, and does not offer it again', async () => {
    const t = await Tiny.start(kitchen, { horizon: [] });
    const { frame, question } = asked(t), place = question.place!;
    const row = place.rows[0]!, title = place.depths?.[row.id]?.title;
    expect(title).toBe('Ask Wat about Father');
    // The page's four, drawn and done by the same choice as the place's question.
    const at = { glance: t.glance, screen: t.screen, menu: MenuTree.opened(MenuTree.of(frame), []) };
    const four = FourWords.offered(at)![0]!;
    expect([FourWords.named(at, four), FourWords.taken(at, four)?.command]).toEqual([title, row.command]);
    await t.perform(row.command!);
    const after = asked(t).question;
    expect(after.focus).toMatchObject({ kind: 'talk', with: 't__brother' });
    // Wat's answer, said in his talk.
    const said = after.talk!.lines.filter(l => l.kind === 'speech').map(l => l.text);
    expect(said.some(l => l.includes('He took the cart to the fair at Brough'))).toBe(true);
    // What the talk leads with is the next thing to ask, not the question just answered (asked again only further on).
    expect(after.talk!.rows[0]?.command).toBe('t__cart');
    // One press, two acts kept: the talk opened, then the question put in it; a replay plays them as kept.
    expect(t.session.transcript.steps.map(s => s.command)).toEqual(['talk_to(t__brother)', 't__father']);
  });
  // The row is the talk, marked as the talk in every client: the page's four (Question.marks.led, which
  // GlanceStage.marked reads) and the place's question (the terminal's, the runner's) bear the one mark.
  it('bears the one mark on the page\'s four and the place\'s question, and asks at one press', async () => {
    const t = await Tiny.start(green, { horizon: [] });
    const { question } = asked(t), place = question.place!;
    const four = place.rows.findIndex(r => r.command === 'talk_to(t__wenna)');
    expect(four).toBeGreaterThanOrEqual(0);
    expect(four).toBeLessThan(place.promoted);
    const row = place.rows[four]!, choice = t.glance.offer!.primary[four]!.choice;
    expect(question.marks!.led[choice]).toEqual(place.marks[row.id]!);
    expect(Fold.mark(question.marks!.led[choice]!, true)).toEqual(Fold.mark(place.marks[row.id]!, true));
    await t.perform(row.command!);
    expect(t.session.transcript.steps.map(s => s.command)).toEqual(['talk_to(t__wenna)', 't__wenna_come']);
  });
});
