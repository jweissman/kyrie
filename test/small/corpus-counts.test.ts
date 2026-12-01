import { describe, expect, it } from 'bun:test';
import { CorpusCounts } from '../../src/cli/corpus-counts';
import { StatsTool } from '../../src/cli/stats-tool';
import { CorpusWorks, type Work } from '../../src/cli/corpus-works';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Tiny } from '../support/tiny';

// `kyrie stats` counts a work from its compiled module (the owner, 29 November): its places, people, acts, topics and
// endings, and its words as prose (what is seen, what rules say, what an act tells) and dialogue (what people say),
// each text a page of sentences; only the work's own declarations, never the shared rules. A kitchen shows each kind.
const kitchen = `
  Place kitchen "the kitchen" is room at 0, 0 indoors. Place yard "the yard" is room at 1, 0 outdoors.
  Company party "You" of 1 at kitchen.
  Person brother "Wat" at kitchen { Role "your brother". Ancestry human. Peaceable. Pronouns he. }
  Topic father with brother "Ask Wat about Father" when true {
    Says "'He took the cart to the fair,' says Wat. 'He will be back.'".
  }
  Action sweep(actor: group) "Sweep the floor" { Requires at(actor, kitchen). Result "The floor is clean.". }
  Observe hearth at kitchen when true "The fire is low. The kettle is cold. A cat sleeps.".
  Goal false.`;
const counts = { places: 0, people: 0, acts: 0, topics: 0, endings: 0, observations: 0, repeated: 0,
  prose: { lines: 0, words: 0, sentences: 0, worst: 0 }, dialogue: { lines: 0, words: 0, sentences: 0, worst: 0 } };
describe("an author's corpus counted", () => {
  it('counts its own places, people, acts and topics, and its words as prose and as dialogue', async () => {
    const c = CorpusCounts.of((await Tiny.start(kitchen, { horizon: [] })).campaign.module, ['t']);
    expect([c.places, c.people, c.acts, c.topics, c.observations]).toEqual([2, 1, 1, 1, 1]);
    expect(c.dialogue).toEqual({ lines: 1, words: 13, sentences: 2, worst: 2 });
    expect(c.prose).toEqual({ lines: 2, words: 15, sentences: 4, worst: 3 });
  });
  it('derives its figures from the counts, and says a census it does not have', () => {
    const work = (id: string, words: number): Work => ({ id, title: id, folder: `data/adventures/${id}`, campaign: id,
      modules: [id], kyr: { files: 1, lines: 10 }, inert: { acts: 1, topics: 1 }, counts: { ...counts, places: 2,
        acts: 4, topics: 6, people: 2, endings: 1, prose: { lines: 4, words, sentences: 8, worst: 3 },
        dialogue: { lines: 2, words: words / 2, sentences: 4, worst: 2 } } });
    const said = Object.fromEntries(StatsTool.figures([work('a', 100), work('b', 300)]).map(f => [f.label,
      StatsTool.said(f)]));
    expect(said['dialogue to prose, in words']).toBe('0.50');
    expect(said['acts per place']).toBe('2.0');
    expect(said['sentences a page (a text met at once), mean']).toBe('2.0');
    expect(said['sentences a page, the worst']).toBe('3');
    expect(said['endings per adventure']).toBe('1.0');
    expect(said['pointless acts and topics (inert: nothing reads them)']).toBe('4');
    expect(said['private flags standing in for world changes']).toBe('no census yet');
    expect(StatsTool.medians([work('a', 100), work('b', 300), work('c', 500)])[0]).toBe('450');
  });
  it('counts a work\'s scene scripts: their lines, and the Kyr an author still writes in them (OR-5637)', () => {
    const dir = mkdtempSync(join(tmpdir(), 'kyrie-stats-'));
    try {
      writeFileSync(join(dir, 'site.scene'), ['---', 'id: m', '---', '```kyr', 'Relation swept(group).', '```', '---',
        'SET kitchen: the kitchen, room at 0, 0 indoors', '*The fire is low.*', '---', 'SITUATION sweep at kitchen',
        '> Sweep the floor: It is clean. (swept) (Assert swept(party).)', ''].join('\n'));
      expect(CorpusWorks.scripts(CorpusWorks.files(dir))).toEqual({ files: 1, lines: 12, kyr: 2 });
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
});
