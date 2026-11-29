import { describe, expect, it } from 'bun:test';
import { SourceLiterals } from '../../src/frame/source-literals';
import { SourceIndex } from '../../src/frame/source-index';
import { Provenance } from '../../src/frame/provenance';
import type { Question } from '../../src/frame/talk-question';

// Where a frame's words were written (Studio, OR-3820), on a fragment: a Kyr module, a template, a table and a writer,
// and a frame of rows and lines told from them. Every row and every line is either traced to the file and the place in
// it its words were written, with what its holes were filled with, or counted as a TypeScript writer's; nothing is
// left unsaid. The first hour's own census is scripts/studio-census.ts, and the MCP spec (test/studio-mcp) holds it on
// a real first frame.
const kyr = [
  'Module drove "The held drove" {',
  '  // "a comment\'s quotes are no words"',
  '  Person owain "Owain" at green { Greets "Owain is at your side at once. \'What do we do?\' he asks.". }',
  '  Observe arrival at green "{town} came at first light, all salt-houses and masts. The customs-men were waiting.".',
  '  Topic count with owain "Ask Owain how many head came down" { Says "\\"Thirty-six,\\" says Owain.". }',
  '}'].join('\n');
const kyrt = ['# a header "not words"', '--- barn', '  Observe {s}_one at {s}_green "At the end of a lane a new barn stands.".']
  .join('\n');
const table = '{ "scene": ["A quay of grey stone runs out into the water at {name}, green with weed."], "key words": 1 }';
const writer = 'const said = `${who}, a ${what} of the town, is here.`; // "not this"\nconst more = \'Something else…\';';
const files = { 'data/origins/drove/origin.kyr': kyr, 'data/generation/town/afoot.kyrt': kyrt,
  'data/generation/scenes/foundings.json': table, 'src/presentation/presence.ts': writer };
const index = SourceIndex.of(files);
describe('where a line was written', () => {
  it('reads a source\'s words where they stand: quotes, escapes, comments and keys apart', () => {
    const words = SourceLiterals.of('data/origins/drove/origin.kyr', kyr).map(l => l.text);
    expect(words).toContain('Owain is at your side at once. \'What do we do?\' he asks.');
    expect(words).toContain('"Thirty-six," says Owain.');
    expect(words.some(w => w.includes('comment'))).toBe(false);
    const l = SourceLiterals.of('data/origins/drove/origin.kyr', kyr).find(x => x.text.startsWith('{town}'))!;
    expect([l.line, l.holes, kyr.slice(l.at, l.end)]).toEqual([4, ['town'], l.text]);
    expect(SourceLiterals.of('data/generation/town/afoot.kyrt', kyrt).map(x => x.text)).toEqual(
      ['At the end of a lane a new barn stands.']);
    expect(SourceLiterals.of('data/generation/scenes/foundings.json', table).map(x => x.holes)).toEqual([['name']]);
    expect(SourceLiterals.of('src/presentation/presence.ts', writer).map(x => x.text)).toEqual(
      ['{}, a {} of the town, is here.']);
  });
  it('finds a sentence told whole, with holes filled, as a sentence of a longer string, and curled', () => {
    const quay = index.find('A quay of grey stone runs out into the water at Porthalen, green with weed.');
    expect([quay.whole, quay.sentences[0]!.source!.form, quay.sentences[0]!.holes]).toEqual(
      [true, 'table', { name: 'Porthalen' }]);
    const came = index.find('Porthalen came at first light, all salt-houses and masts.');
    expect([came.whole, came.sentences[0]!.source!.line, came.sentences[0]!.holes]).toEqual(
      [false, 4, { town: 'Porthalen' }]);
    expect(index.find('Owain is at your side at once. ‘What do we do?’ he asks.').whole).toBe(true);
  });
  it('says a writer wrote what no author\'s string holds, and which author\'s words it was made of', () => {
    const here = index.find('Hesper Lowe, a surveyor of the town, is here.').sentences[0]!;
    expect([here.source?.form, here.source?.file]).toEqual(['typescript', 'src/presentation/presence.ts']);
    const to = index.find('Ask Owain how many head came down again').sentences[0]!;
    expect(to.source).toBeUndefined();
    expect(to.parts?.map(p => p.text)).toEqual(['Ask Owain how many head came down']);
    expect(index.find('Wait a while').sentences[0]!.source).toBeUndefined();
  });
  it('traces every row and line of a frame, or counts it a writer\'s; a row a writer worded by its act\'s words', () => {
    const question = { focus: { kind: 'place' }, place: { rows: [
      { id: 'drove__owain/0:Talk/0:Ask', label: 'Ask how many head came down', tone: 'person', command: 'count' },
      { id: 'place:more', label: 'Something else…', tone: 'way', command: 'focus:page:1' }],
    promoted: 2, page: { at: 0, of: 1 }, marks: {} },
    told: [{ kind: 'setting', lines: ['Porthalen came at first light, all salt-houses and masts.'], presence: [],
      held: ['At the end of a lane a new barn stands.'] }] } as unknown as Question;
    const p = Provenance.of(index, { question, acts: r => r.command === 'count'
      ? 'Ask Owain how many head came down' : undefined });
    expect(p.rows.map(r => [r.label, r.sources.map(s => s.origin), r.act])).toEqual([
      ['Ask how many head came down', ['kyr'], 'Ask Owain how many head came down'],
      ['Something else…', ['typescript'], undefined]]);
    expect(p.lines.map(l => l.sources.map(s => `${s.origin} ${s.file}:${s.line}`))).toEqual([
      ['kyr data/origins/drove/origin.kyr:4'], ['template data/generation/town/afoot.kyrt:3']]);
    expect(Provenance.tally([p])).toEqual({ authorable: 3, typescript: 1, by: { kyr: 2, template: 1, table: 0,
      typescript: 1 } });
  });
});
