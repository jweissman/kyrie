import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { RegionWoods } from '../../../src/world/region-woods';
import { Tiny } from '../../support/tiny';
import { MenuTree } from '../../../src/frame/menu-tree';
import { QuestionAsked } from '../../../src/frame/question-asked';
import type { Frame } from '../../../src/creation/protocol';
import { SpeechMeasure } from '../../../src/presentation/speech-measure';
import { SpeechTurns } from '../../../src/presentation/speech-turns';
import { Typography } from '../../../src/presentation/typography';
import { Played } from '../../support/played';
import { KyrTemplates } from '../../../src/world/kyr-template';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › A turn says three things or fills five
// lines, whichever comes first (OR-2500, the owner's play of 29 November: "Orym told me five different things … if
// they say more than three things, it has to go into a separate turn. If visually it would produce more than five
// lines, a separate turn"; and "Again Aster says way too many things to me"). Orym (the dealer of Tussaael on s1938)
// and Aster (of Greybridge on s481) are the reference town's dealer in what the woods give, whose words are the woods'
// template's (data/generation/town/woods.kyrt), read here as written and said by each by name. Each turn they say is
// three things at most and five lines at most at the talk page's measure on a phone (SpeechMeasure: forty characters
// a line); the rest is owed and asked for; nothing said is lost.
const woods = KyrTemplates.whole(readFileSync('data/generation/town/woods.kyrt', 'utf8'));
const says = (topic: string, name: string) => new RegExp(`Topic \\{t\\}_${topic} [^\\n]*\\n\\s*Says "([^"]*)"`)
  .exec(woods)![1]!.replaceAll('{{dealer}}', name);
const world = (id: string, name: string, line: string) => `
  Place taproom "the taproom" is room.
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
  for (let i = 0; i < 8 && t.session.focus.owed; i++) { turns.push((await Played.perform(t.session, 'focus:on')).response!); }
  return turns;
}
describe('Interface › A turn says three things or fills five lines, whichever first', () => {
  // Cut to three sentences by the owner's limit of 30 November (test/small/answer-length), Orym's and Aster's answers
  // are each said in one turn within both bounds; a longer turn's cutting is held by the cases below.
  // Up whichever way the world drew to the stones (woods.kyrt's approaches, OR-7353), its words put in as the woods
  // put them (RegionWoods.said).
  it('has Orym say the old woods in one turn, within both bounds', async () => {
    for (const approach of RegionWoods.approaches) {
      const said = RegionWoods.said(approach);
      const line = says('wood_asked', 'Orym').replace(/\{(\w+)\}/g, (whole, k: string) => said[k] ?? whole);
      const turns = await heard('orym', 'Orym', line);
      expect([approach, turns.length]).toEqual([approach, 1]);
      expect(SpeechTurns.said(turns[0]!)).toBeLessThanOrEqual(SpeechMeasure.things);
      expect(SpeechMeasure.drawn(turns[0]!)).toBeLessThanOrEqual(SpeechMeasure.lines);
      expect(bare(turns.join(' '))).toBe(bare(line));
    }
  });
  it('has Aster tell where the woundwort grows in one turn, within both bounds', async () => {
    const said = RegionWoods.said(RegionWoods.ride);
    const line = says('wood_why_herbs', 'Aster').replace(/\{(\w+)\}/g, (whole, k: string) => said[k] ?? whole);
    const turns = await heard('aster', 'Aster', line);
    expect(turns).toHaveLength(1);
    expect(SpeechTurns.said(turns[0]!)).toBeLessThanOrEqual(SpeechMeasure.things);
    expect(SpeechMeasure.drawn(turns[0]!)).toBeLessThanOrEqual(SpeechMeasure.lines);
    expect(bare(turns.join(' '))).toBe(bare(line));
  });
  it('breaks a turn of four things into two, and of six lines into two, and restores neither', () => {
    // Four things, few lines: cut after the third; and by the lines alone, a turn of two short sentences is whole.
    const four = '‘Go up by the field path; keep to the old ride. Bring back woundwort. Mind the boar.’';
    expect(SpeechTurns.turns(four)).toEqual(['‘Go up by the field path; keep to the old ride. Bring back woundwort.’',
      '‘Mind the boar.’']);
    const three = '‘Go up by the field path; keep to the old ride. Bring back woundwort.’';
    expect(SpeechTurns.turns(three)).toEqual([three]);
    // One thing a sentence, six lines: cut before the sixth line; with a shorter second sentence, whole.
    const long = 'The ride runs on between the oaks past the stumps the burners left behind them in the wet ground';
    expect(SpeechTurns.turns(`‘${long}. ${long}, there.’`)).toEqual([`‘${long}.’`, `‘${long}, there.’`]);
    expect(SpeechTurns.turns(`‘${long}. Mind it.’`)).toEqual([`‘${long}. Mind it.’`]);
  });
});
