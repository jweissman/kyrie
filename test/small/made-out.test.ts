import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Tiny } from '../support/tiny';
import { TerminalScene } from '../../src/cli/terminal-scene';
import { SceneTold } from '../../src/frame/scene-told';
import { ToldLines } from '../../src/presentation/told-lines';
import { Typography } from '../../src/presentation/typography';
import { Narration } from '../../src/presentation/narration';
import { RegionMarvels } from '../../src/world/region-marvels';
import { Told } from '../../web/reader/stage/told';

// A trap made out as it is come to is told by what it was made out to be, once, and by whom in the same paragraph
// (OR-12581, OR-12582): the monk's bone hall had told the carved wall, then the switch in the carving, then "Your
// insight makes it out." on a line of its own; and a candle had shown the mage a glyph twice over. The generator's own
// snare (RegionMarvels.snare), met by a cleric, whose rites know it on sight, and by a warrior, who does not.
const [, trap] = RegionMarvels.traps.find(([, t]) => t.mechanism === 'arcane glyph')!;
const world = (more = '') => `
  Place mouth "the mouth" is room outdoors.
  Place passage "the passage" is room indoors.
  Place hall "the hall" is room indoors.
  Passage way_in "the way in" is path between mouth and passage.
  Passage run "the run" is path between passage and hall.
  Observe passage_scene at passage when true "A cold passage of upright slabs runs into the mound.".
${RegionMarvels.snare({ id: 'hall', way: 'run', trap }).join('\n')}
  ${more}
  Company party "You" of 1 at mouth.
  Goal false.`;
const sign = 'A glyph cut in the wall beside the way shimmers faintly.', known = 'The glyph cut in the wall is a word';
const drawn = (t: Tiny, turned: 'arrive' | 'act' = 'arrive') => {
  const scene = new TerminalScene();
  scene.lines(t.screen, t.leaf, turned);
  return scene.told.at(-1)!.lines.map(l => Typography.curl(l));
};
const start = async (classId: string, more?: string) => {
  const t = await Tiny.start(world(more), { horizon: ['conflict', 'probing', 'inhabitants', 'belongings', 'canon'],
    party: [{ name: 'Edwy', raceId: 'human', classId, gear: ['torch'] }] as never });
  await t.perform('go(t__way_in,t__passage)');
  return t;
};
const come = async (classId: string) => {
  const t = await start(classId);
  const p = SceneTold.of({ screen: t.screen, leaf: t.leaf, subjects: [] }).find(x => x.kind === 'setting')!;
  return { terminal: drawn(t), page: p.lines.map(l => Typography.curl(l)),
    held: p.held.join(' ') };
};

describe('a trap made out as it is come to', () => {
  it('is told by what it is, and its sign kept for a look', async () => {
    const { terminal, page, held } = await come('cleric');
    for (const lines of [terminal, page]) {
      expect(lines.join(' ')).not.toContain(sign);
      expect(lines.filter(l => l.includes(known) && l.includes(' it out.'))).toHaveLength(1);
      expect(lines).not.toContain('Your rites make it out.');
    }
    expect(held).toContain(sign);
  });
  it('is told by its sign to whoever cannot read it', async () => {
    const { terminal, page } = await come('warrior');
    for (const lines of [terminal, page]) {
      expect(lines.join(' ')).toContain(sign);
      expect(lines.join(' ')).not.toContain(known);
    }
  });
  // The candle in the barrow's first passage (OR-12581): the passage, its sign, the glyph and whose lore it was had been
  // a line each, four of a screen's seven.
  it('runs on after the place, where a light shows them, in the terminal and on the page', async () => {
    const t = await start('cleric', 'Initially Assert unlit(passage).');
    await t.perform('light_item(t__party_1__torch)');
    const page = renderToStaticMarkup(createElement(Told.Happened, { exchange: t.leaf.exchange!, said: true }));
    const lines = page.split('</p>').map(l => Typography.curl(l.replace(/<[^>]*>/g, '')));
    for (const told of [drawn(t, 'act'), lines]) {
      const one = told.filter(l => l.includes('A cold passage'));
      expect(one).toHaveLength(1);
      expect([one[0]!.includes(known), / makes? it out\.$/.test(one[0]!), told.join(' ').includes(sign)])
        .toEqual([true, true, false]);
    }
  });
});
describe('lines that tell one thing', () => {
  const line = (text: string, of: object = {}) => ({ text, kind: 'event' as const, ...of });
  const paragraphs = (...lines: ReturnType<typeof line>[]) => ToldLines.paragraphs(lines).map(l => l.text);
  it('are one paragraph, up to the end of a fight, and no other line joins them', () => {
    const fight = { run: 'fight' }, end = { run: 'fight', concluded: true as const };
    expect(paragraphs(line('You go in.'), line('Two bats get away.', fight), line('The fight is won.', end),
      line('A rat falls.', fight), line('The fight is won over the rat.', end), line('Your torch gutters out.')))
      .toEqual(['You go in.', 'Two bats get away. The fight is won.', 'A rat falls. The fight is won over the rat.',
        'Your torch gutters out.']);
  });
  it('are how a fight told by its turning points came out, and not what somebody says among them', () => {
    const blow = (n: number) => ({ text: `You strike bat ${n}, and miss.`, kind: 'fight', from: 'attack' as const });
    const gone = { text: 'The bat gets away.', kind: 'fight', fled: 'the bat', turning: true as const };
    const fight = [...[1, 2, 3, 4].map(blow), gone, gone,
      { text: 'The fight is won.', kind: 'fight', concluded: true as const }, { text: 'The bell rings.', kind: 'event' }];
    expect(ToldLines.paragraphs(Narration.tidied(fight, true)).map(l => l.text))
      .toEqual(['Two bats get away. The fight is won.', 'The bell rings.']);
  });
});
