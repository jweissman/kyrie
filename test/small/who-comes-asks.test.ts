import { describe, expect, it } from 'bun:test';
import { QuestionAsked } from '../../src/frame/question-asked';
import { MenuTree } from '../../src/frame/menu-tree';
import { Tiny } from '../support/tiny';

// Whoever comes to where the company stands, by no act of its own, with something to ask it, asks it, and the page is
// their talk until they are answered or left (Comers; Focusing.after; OR-11080). Nothing in the module says they are
// met: only that they come, and that they have a question.
const mill = `
  Place loft "the loft" is room at 0, 0 indoors.
  Place yard "the yard" is room at 1, 0 outdoors.
  Passage steps "the loft steps" is stair between loft and yard.
  Company party "You" of 1 at loft.
  Person hob "Hob Tarrow" at yard { Role "a carter". Ancestry human. Peaceable. Pronouns he. }
  Relation whistled(group). Relation told(group). Relation lit(group).
  Action whistle(actor: group) "Whistle" { Requires at(actor, loft) and not whistled(actor). Time 1 minute.
    On success { Assert whistled(actor). } Result "You whistle once.". }
  Rule hob_comes when whistled(party) and at(party, loft) and at(hob, yard) and not told(party)
    { Retract at(hob, yard). Assert at(hob, loft). }
  Topic hob_asks with hob "Hob asks who is up there" when addressed(hob, actor) once {
    Says "'Who's up there?' Hob asks.".
  }
  Topic hob_true with hob "Say you are a guest" answering hob_asks when true {
    Says "'Then come down and pay,' says Hob.".
    On discuss { Assert told(actor). }
  }
  Topic hob_weather with hob "Ask Hob about the weather" when told(actor) { Says "'Wet,' says Hob.". }
  Goal false.`;
const asked = (t: Tiny) => QuestionAsked.settle(t.session, MenuTree.framed({ screen: t.screen, leaf: t.leaf }));
const talked = (t: Tiny) => (t.session.conversation?.lines ?? []).map(l => l.text);
const command = (t: Tiny, label: string) => t.journey.find(label)!.command!;

describe('whoever comes with a question', () => {
  it('asks it of a company that stood where they came, and the page is their talk', async () => {
    const t = await Tiny.start(mill, { horizon: ['people'] });
    await t.perform(command(t, 'Whistle'));
    const page = asked(t);
    expect(t.session.focus).toMatchObject({ kind: 'talk', with: 't__hob' });
    expect(talked(t).join(' ')).toContain('Who’s up there?');
    expect(page.talk?.rows.map(r => r.label)).toContain('Say you are a guest');
    // The whistle told him nothing: his question stands until it is answered, or he is left.
    expect(t.journey.holds('asks', 't__hob', 'party')).toBe(true);
    await t.perform(command(t, 'Say you are a guest'));
    expect(t.journey.holds('asks', 't__hob', 'party')).toBe(false);
  });
  it('says nothing first to a company that comes to them', async () => {
    const t = await Tiny.start(mill, { horizon: ['people'] });
    await t.play('To the yard');
    expect(t.session.focus.kind).toBe('place');
    expect(t.journey.holds('asks', 't__hob', 'party')).toBe(false);
  });
});
