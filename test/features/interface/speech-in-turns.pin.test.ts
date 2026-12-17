import { describe, expect, it } from 'bun:test';
import { Tiny } from '../../support/tiny';
import { MenuTree } from '../../../src/frame/menu-tree';
import { QuestionAsked } from '../../../src/frame/question-asked';
import { SpeechTurns } from '../../../src/presentation/speech-turns';
import { Terminal } from '../../../src/cli/terminal';
import type { Frame } from '../../../src/creation/protocol';
import { Played } from '../../support/played';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › Speech said in turns (OR-2103, the
// owner's play of 28 November: "This character Rudd tells you way too many sentences at once … direct speech needs
// its own paragraph. Narration in conversation should only be about something interesting that the interlocutor is
// doing"). Rudd, who buys what the old woods give, says seven sentences of the woods when asked of them, as the woods'
// dealer did (data/generation/town/woods.kyrt). His turn is three things said (OR-2500: a sentence, and each clause
// joined into it; test/features/interface/speech-latch.pin holds the bound and its five lines, with Orym and Aster),
// said in its own paragraph; the rest is the company's to ask for, in his talk and at the place alike (Ask Rudd to go
// on: the engine's question, every client drawing it), three things at a time, until he has said it all. A line that
// tells what he does and then what he says is told as the two: the doing, then his words, a paragraph each.
const green = `
  Place green "the green" is room at 0, 0 outdoors.
  Company party "You" of 1 at green.
  Person rudd "Rudd" at green { Role "a dealer in what the woods give". Ancestry human. Peaceable. Pronouns he. }
  Topic rudd_woods with rudd "Ask Rudd about the old woods" when true once {
    Says "'Have you been into the old woods?' says Rudd, and looks at your boots. 'Go up by the field path, and keep to the old ride. Bring back woundwort, there's a price for it here. Keep away from the holly where the ground is churned. And up the ride, where the beeches start, are the old stones. Nobody goes there. The burners went, and didn't burn in the woods again.'".
  }
  Topic rudd_boots with rudd "Ask Rudd what he makes of you" when true once {
    Says "Rudd looks at your boots before your face. 'You're not from here.'".
  }
  Goal false.`;
const framed = (t: Tiny) => MenuTree.framed({ title: '', screen: t.screen, entries: [], leaf: t.leaf, opening: [],
  chronicle: [], transcript: { steps: [] } } as unknown as Frame);
const topic = (t: Tiny, name: string) => t.campaign.offered().find(o => o.id.startsWith(`t__${name}(`))!.id;
describe('Interface › Speech said in turns', () => {
  it('says three things of a long answer in the talk, and the rest as Rudd is asked to go on', async () => {
    const t = await Tiny.start(green, { horizon: [] });
    await t.perform('focus:talk:t__rudd');
    QuestionAsked.settle(t.session, framed(t));
    await t.perform(topic(t, 'rudd_woods'));
    const said = t.leaf.exchange!.lines.filter(l => l.kind === 'speech');
    expect(said.map(l => SpeechTurns.said(l.text))).toEqual([3]);
    expect(said.map(l => SpeechTurns.spoken(l.text))).toEqual([3]);
    const asked = QuestionAsked.settle(t.session, framed(t)).talk!;
    expect(asked.rows[0]!.label).toBe('Ask Rudd to go on');
    expect(asked.lines.filter(l => l.kind === 'speech').map(l => l.text)).toEqual(said.map(l => l.text));
    const turns: string[] = [];
    for (let i = 0; i < 4 && t.session.focus.owed; i++) {
      turns.push((await Played.perform(t.session, 'focus:on')).response!);
    }
    expect(turns.map(x => SpeechTurns.said(x))).toEqual([3, 1]);
    expect(turns.at(-1)).toBe('‘The burners went, and didn’t burn in the woods again.’');
    // Each turn among the talk's lines, said back to his asking; and none left to ask for.
    const lines = t.session.conversation!.lines;
    expect(lines.filter(l => l.kind === 'you' && l.text === 'You ask Rudd to go on.').length).toBe(2);
    expect(lines.filter(l => l.kind === 'speech').slice(-2).map(l => l.text)).toEqual(turns);
    const after = MenuTree.question(framed(t), t.session.focus, t.session.conversation, t.campaign).talk!;
    expect(after.rows.some(r => r.label === 'Ask Rudd to go on')).toBe(false);
  });
  it('offers the asking at the place too, after the four, in the terminal as on the page', async () => {
    const t = await Tiny.start(green, { horizon: [] });
    await t.perform(topic(t, 'rudd_woods'));
    const question = QuestionAsked.settle(t.session, framed(t)), place = question.place!;
    const at = place.rows.findIndex(r => r.label === 'Ask Rudd to go on');
    expect(at).toBe(place.promoted);
    const shown = Terminal.foreground(t.session, t.glance, t.screen, { question }).first.map(c => c.name);
    expect(shown).toContain('Ask Rudd to go on');
    expect(SpeechTurns.said((await Played.perform(t.session, 'focus:on')).response!)).toBe(3);
  });
  it('tells what he does apart from what he says, a paragraph each', async () => {
    const t = await Tiny.start(green, { horizon: [] });
    await t.perform(topic(t, 'rudd_boots'));
    expect(t.leaf.exchange!.lines.map(l => [l.kind, l.text])).toEqual([
      ['telling', 'Rudd looks at your boots before your face.'], ['speech', '‘You’re not from here.’']]);
  });
});
