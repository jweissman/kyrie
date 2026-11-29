import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { Tiny } from '../../support/tiny';
import { MenuTree } from '../../../src/frame/menu-tree';
import { QuestionAsked } from '../../../src/frame/question-asked';
import type { Frame } from '../../../src/creation/protocol';
import { SpeechMeasure } from '../../../src/presentation/speech-measure';
import { SpeechTurns } from '../../../src/presentation/speech-turns';
import { Typography } from '../../../src/presentation/typography';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › A turn says three things or fills five
// lines, whichever comes first (OR-2500, the owner's play of 29 November: "Orym told me five different things … if
// they say more than three things, it has to go into a separate turn. If visually it would produce more than five
// lines, a separate turn"; and "Again Aster says way too many things to me"). Orym (the dealer of Tussaael on s1938)
// and Aster (of Greybridge on s481) are the reference town's dealer in what the woods give, whose words are the woods'
// template's (data/generation/town/woods.kyrt), read here as written and said by each by name. Each turn they say is
// three things at most and five lines at most at the talk page's measure on a phone (SpeechMeasure: forty characters
// a line); the rest is owed and asked for; nothing said is lost.
const woods = readFileSync('data/generation/town/woods.kyrt', 'utf8');
const says = (topic: string, name: string) => new RegExp(`Topic \\{t\\}_${topic} [^\\n]*\\n\\s*Says "([^"]*)"`)
  .exec(woods)![1]!.replaceAll('{{dealer}}', name);
const world = (id: string, name: string, line: string) => `
  Place taproom "the taproom" is room at 0, 0.
  Company party "You" of 1 at taproom.
  Person ${id} "${name}" at taproom { Role "a dealer in what the woods give". Ancestry elf. Peaceable. Pronouns she. }
  Topic ${id}_woods with ${id} "Ask ${name} about the old woods" when true once { Says "${line}". }
  Goal false.`;
const framed = (t: Tiny) => MenuTree.framed({ title: '', screen: t.screen, entries: [], leaf: t.leaf, opening: [],
  chronicle: [], transcript: { steps: [] } } as unknown as Frame);
const bare = (text: string) => Typography.curl(text).replace(/[‘’“”'"]/g, '').replace(/\s+/g, ' ').trim();
async function heard(id: string, name: string, line: string): Promise<string[]> {
  const t = await Tiny.start(world(id, name, line), { horizon: [] });
  await t.perform(`focus:talk:t__${id}`);
  QuestionAsked.settle(t.session, framed(t));
  await t.perform(t.campaign.offered().find(o => o.id.startsWith(`t__${id}_woods(`))!.id);
  const turns = t.leaf.exchange!.lines.filter(l => l.kind === 'speech').map(l => l.text);
  QuestionAsked.settle(t.session, framed(t));
  for (let i = 0; i < 8 && t.session.focus.owed; i++) { turns.push((await t.session.perform('focus:on')).response!); }
  return turns;
}
describe('Interface › A turn says three things or fills five lines, whichever first', () => {
  it('has Orym say the old woods in turns of three things, the five he said at once among them', async () => {
    const line = says('wood_asked', 'Orym');
    // Said whole, it is past both bounds.
    expect(SpeechTurns.said(line)).toBeGreaterThan(SpeechMeasure.things);
    expect(SpeechMeasure.drawn(Typography.curl(line))).toBeGreaterThan(SpeechMeasure.lines);
    const turns = await heard('orym', 'Orym', line);
    expect(turns.length).toBeGreaterThan(2);
    expect(turns.map(x => SpeechTurns.said(x)).every(n => n <= SpeechMeasure.things)).toBe(true);
    expect(turns.map(x => SpeechMeasure.drawn(x)).every(n => n <= SpeechMeasure.lines)).toBe(true);
    expect(turns[0]).toStartWith('‘Have you been into the old woods?’ says Orym');
    expect(bare(turns.join(' '))).toBe(bare(line));
  });
  it('has Aster tell of the burners in turns after what she does, each within the bounds', async () => {
    const line = says('wood_burners_told', 'Aster');
    const turns = await heard('aster', 'Aster', line);
    expect(turns.length).toBeGreaterThan(1);
    for (const x of turns) {
      expect(SpeechTurns.said(x)).toBeLessThanOrEqual(SpeechMeasure.things);
      expect(SpeechMeasure.drawn(x)).toBeLessThanOrEqual(SpeechMeasure.lines);
    }
    // The doing told apart (Aster puts the woundwort down), her words after it hers to go on with (OR-2501).
    expect(bare(turns.join(' '))).toBe(bare(SpeechTurns.apart(line)!.words));
  });
  it('breaks a turn of four things into two, and of six lines into two, and restores neither', () => {
    // Four things, few lines: cut after the third; and by the lines alone, a turn of two short sentences is whole.
    const four = '‘Go up by the field path, and keep to the old ride. Bring back woundwort. Mind the boar.’';
    expect(SpeechTurns.turns(four)).toEqual(['‘Go up by the field path, and keep to the old ride. Bring back woundwort.’',
      '‘Mind the boar.’']);
    const three = '‘Go up by the field path, and keep to the old ride. Bring back woundwort.’';
    expect(SpeechTurns.turns(three)).toEqual([three]);
    // One thing a sentence, six lines: cut before the sixth line; with a shorter second sentence, whole.
    const long = 'The ride runs on between the oaks past the stumps the burners left behind them in the wet ground';
    expect(SpeechTurns.turns(`‘${long}. ${long}, there.’`)).toEqual([`‘${long}.’`, `‘${long}, there.’`]);
    expect(SpeechTurns.turns(`‘${long}. Mind it.’`)).toEqual([`‘${long}. Mind it.’`]);
  });
});
