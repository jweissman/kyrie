import { describe, expect, it } from 'bun:test';
import { Tiny } from './support/tiny';
import { MenuTree } from '../src/frame/menu-tree';
import { QuestionAsked } from '../src/frame/question-asked';
import type { Frame } from '../src/creation/protocol';
import { QuietPeople } from '../src/presentation/quiet-people';

// A talk is never only its leave (the owner, 28 December: "No diving into conversations that have only 'take your
// leave' (a longstanding bug)"; DR-526, OR-13310). A carter asked his one question kept "Talk to Wat" among the four,
// and it opened on "Wat turns to you." over "Take your leave" and a turn to what could be asked again: so with nearly
// everyone in a town, whose questions are asked once. Whoever has been asked everything is told of as having nothing
// to say for now (DR-500) and has no row, till something new can be said to them; and one who only greets is heard at
// the place. Within a talk the leave still stands alone once the last thing is asked (DR-332).
// Setting-independent: a yard, a carter with one thing to ask and another once the ash is found, on the kernel.
const yard = `
  Place yard "the yard" is room outdoors.
  Place lane "the lane" is room outdoors.
  Passage gate "the gate" is passage between yard and lane.
  Company party "You" of 1 at yard.
  Person wat "Wat" at yard { Role "a carter". Ancestry human. Peaceable. Pronouns he. Greets "'Morning,' says Wat.". }
  Person nan "Nan" at yard { Role "a goose-girl". Ancestry human. Peaceable. Pronouns she.
    Greets "'Mind the geese,' says Nan.". }
  Entity mill_burned: fact "The mill at the ford burned in the spring.".
  Entity ash: fact "The ash is found.".
  Action find(actor: group) "Rake through the ash-pit" { Requires able(actor) and not knows(actor, ash).
    On success { Assert knows(actor, ash). } Result "You find the ash.". }
  Topic wat_mill with wat "Ask Wat about the mill" when true once {
    Says "'Burned in the spring,' says Wat.".
    On discuss { Assert knows(actor, mill_burned). }
  }
  Topic wat_ash with wat "Ask Wat whose ash it is" when knows(actor, ash) once {
    Says "'The miller's,' says Wat. 'He will not want it back.'".
  }
  Goal false.`;
class Page {
  static asked(t: Tiny) {
    const frame = { screen: t.screen, leaf: t.leaf } as Frame;
    return { frame, question: QuestionAsked.settle(t.session, frame) };
  }
  // Every row of the place, over all its pages, by its words.
  static rows(t: Tiny): string[] {
    const { frame, question } = this.asked(t), framed = MenuTree.framed(frame);
    return Array.from({ length: question.place?.page.of ?? 0 }, (_, page) =>
      MenuTree.question(framed, { kind: 'place', page }).place!.rows).flat().map(r => r.label);
  }
  static talk(t: Tiny): string[] { return (this.asked(t).question.talk?.rows ?? []).map(r => r.label); }
  static async press(t: Tiny, label: RegExp): Promise<Tiny> {
    return t.perform(t.campaign.offered().find(a => label.test(a.name))!.id);
  }
}
describe('a talk is never only its leave', () => {
  it('has no row for one of whom everything has been asked, and tells of them as having nothing to say', async () => {
    const t = await Tiny.start(yard, { pages: true, horizon: ['inhabitants'] });
    expect(Page.rows(t)).toContain('Talk to Wat');
    await Page.press(t, /^Talk to Wat/);
    expect(Page.talk(t)).toEqual(['Ask about the mill', 'Rake through the ash-pit']);
    await Page.press(t, /^Ask Wat about the mill/);
    // The last thing asked, the talk is over (OR-13285): his answer is read on his page still, with the way on from it
    // (DR-611), and the place it turns back to has no row for him.
    expect(Page.talk(t)).toEqual(['Rake through the ash-pit', 'Ask again…']);
    await t.session.command({ key: 'focus:place' });
    t.look();
    expect(Page.rows(t).filter(r => /Wat/.test(r))).toEqual([]);
    expect(QuietPeople.of(t.screen).has('t__wat')).toBe(true);
  }, 30000);
  it('has their row again once there is something new to ask them', async () => {
    const t = await Tiny.start(yard, { pages: true, horizon: ['inhabitants'] });
    await Page.press(t, /^Talk to Wat/);
    await Page.press(t, /^Ask Wat about the mill/);
    await Page.press(t, /^Rake through the ash-pit/);
    expect(Page.rows(t)).toContain('Talk to Wat');
    await t.perform('focus:talk:t__wat');
    expect(Page.talk(t)[0]).toBe('Ask whose ash it is');
  }, 30000);
  it('hears one who only greets at the place, and opens no talk over the leave alone', async () => {
    const t = await Tiny.start(yard, { pages: true, horizon: ['inhabitants'] });
    // No row of the page reaches her (the owner, 9 November); a runner that greets her all the same is greeted.
    expect(Page.rows(t).filter(r => /Nan/.test(r))).toEqual([]);
    await Page.press(t, /^Talk to Nan/);
    expect(Page.asked(t).question.focus).toEqual({ kind: 'place' });
    expect((t.leaf.exchange?.lines ?? []).map(l => l.text).join(' ')).toContain('Mind the geese');
    expect(Page.talk(t)).toEqual([]);
  }, 30000);
});
