import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// The roadside meetings' words before the choice (FM-03, the 20 November tribunal: "no spec asserts the labels short
// and whole with no ellipsis"). Each meeting of data/origins/prologue.kyrt, as the opening offers it (Prologue.meeting:
// whoever is met, and every act of theirs whose id begins with theirs, until answered): told in a few sentences that
// name whom the company meets and end before the choice; three answers or more, each whole (no ellipsis, nothing cut),
// short, and said as an act the company does. What the engine does with them is test/road-meeting's; that the whole is
// intelligible to a player is the owner's reading (OR-2082).
// The first turns' (its turns: FirstTurns) are of the same shape, and held to the same: whoever is met there is named
// as a plan names them ({who}).
const folder = join(import.meta.dir, '../../data/origins');
const template = readFileSync(join(folder, 'prologue.kyrt'), 'utf8');
interface Meeting { who: string; name: string; text: string; answers: string[] }
// Each option with all its sections (one written only for some turns: "--- turn word if errand").
const parts = Map.groupBy(template.split(/^--- (?=\w)/m), s => /^\w+ \w+/.exec(s)?.[0] ?? '');
const told = [...parts.values()].map(of => of.join('\n')).filter(s => /^(road|turn) .*\n[^]*Observe meeting/.test(s));
const meetings = (): Meeting[] => told.map(section => {
  const who = /^\w+ (\w+)/.exec(section)![1]!;
  const near = /Observe meeting near (\w+)/.exec(section)![1]!;
  const name = new RegExp(`Person ${near} "([^"]+)"`).exec(section)![1]!;
  const text = /Observe meeting near \w+ when [^"]*"([^"]+)"/.exec(section)![1]!;
  // Each act of theirs, to the next: an answer where it is offered before the meeting is answered (not at the inn,
  // {inn}, which words name {{inn}}, nor their thanks after).
  const acts = section.split(/^(?=\s*(?:Action|Topic) )/m).slice(1);
  const answers = acts.flatMap(a => {
    const head = new RegExp(`^\\s*(?:Action|Topic) ${who}_\\w+[^"]*"([^"]+)"`).exec(a);
    return head && /not answered\(|ditched\)/.test(a) && !/[^{]\{inn\}/.test(a) ? [head[1]!] : [];
  });
  return { who, name, text, answers };
});

describe('the meetings on the road in, before the choice', () => {
  it('are each told whole, naming whom the company meets', () => {
    const all = meetings();
    expect(all.map(m => m.who).sort()).toEqual(['carter', 'dead', 'gatherer', 'gone', 'hire', 'pedlar', 'poacher', 'shut',
      'woodcutter', 'word', 'wreck']);
    for (const m of all) {
      expect([m.who, /…|\.\.\./.test(m.text)]).toEqual([m.who, false]);
      expect(m.text.toLowerCase()).toContain(m.name.replace(/^the /, ''));
      expect(m.text.split(/\s+/).length).toBeLessThanOrEqual(90);
      expect(m.text).toMatch(/[.!?]['’]?$/);
    }
  });
  it('offer three answers or more, each whole, short and said as an act', () => {
    for (const m of meetings()) {
      expect([m.who, m.answers.length >= 3]).toEqual([m.who, true]);
      for (const a of m.answers) {
        expect([m.who, a, /…|\.\.\./.test(a)]).toEqual([m.who, a, false]);
        expect([m.who, a, a.split(/\s+/).length <= 8]).toEqual([m.who, a, true]);
        expect([m.who, a]).toEqual([m.who, expect.stringMatching(/^[A-Z][a-z]+\b/)]);
      }
    }
  });
  // A gatherer had promised a supper "in Streamvillage", and sat in a house off its green that nobody joined to her:
  // she was never found (OR-13474).
  it('name the very house to whoever is told to look for somebody again', () => {
    const met = told.filter(s => /Look for (?:me|us) there/.test(s));
    expect(met.length).toBeGreaterThan(0);
    for (const section of met) {
      const says = section.split('\n').find(l => /Look for (?:me|us) there/.test(l))!;
      const [, who, house] = /Assert at\((\w+), \{(\w+)\}\)/.exec(section)!;
      expect([who, says]).toEqual([who, expect.stringContaining(`{{${house}}}`)]);
    }
  });
  // Installed as one module with the origin it opens: a sister's word asked of the host and a stranger asked along were
  // both word_come, and no life that had lost her could begin where he asked for help (OR-14015).
  it('declare nothing by a name an origin has for its own', () => {
    const said = new RegExp(`^\\s*(?:${['Action', 'Discovery', 'Entity', 'Item', 'Kind', 'Measure', 'Milestone',
      'Objective', 'Observe', 'Passage', 'Person', 'Place', 'Query', 'Relation', 'Rule', 'Thing', 'Topic'].join('|')}) `
      + '([a-z]\\w*)', 'gm');
    const named = (s: string) => new Set([...s.matchAll(said)].map(m => m[1]!));
    const origins = [...new Bun.Glob('**/*.{kyr,kyrt}').scanSync(folder)].filter(f => f !== 'prologue.kyrt');
    const theirs = named(origins.map(f => readFileSync(join(folder, f), 'utf8')).join('\n'));
    expect(theirs.has('word_come')).toBe(true);
    expect([...named(told.join('\n'))].filter(n => theirs.has(n))).toEqual([]);
  });
});
