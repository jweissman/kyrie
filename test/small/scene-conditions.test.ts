import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Grammars, MercyPhrases, SceneLowering } from 'kyr-lang';

// A guard's conditions as Mercy's (OR-5980; data/rules/scene.mercy): `[when Ama is here]`, `[when the tide is
// known]`, `[when not paid]` read as the Kyr they mean, for whoever acts where they are written (the actor in a
// situation's choice, the company elsewhere), within the guard's own `or`s, `not`s and parentheses. What no condition
// reads stays Kyr, as written; nothing is guessed.
const root = join(import.meta.dir, '../..');
const phrases = MercyPhrases.library(readFileSync(join(root, 'data/rules/scene.mercy'), 'utf8'), 'scene.mercy');
const cast = `---
id: harbour
title: The Harbour
cast: ama (the harbourmaster)
---
\`\`\`kyr
Place quay "the quay" is room at 0, 0 outdoors.
Person ama "Ama Venn" at quay { Role "the harbourmaster". Pronouns she. Peaceable. }
Relation paid(group). Relation fateTold(entity). Measure tide(). Query ebbing() means tide() < 3.
Discovery tide_known "The bar is dry at the ebb.".
\`\`\`
---
THING bell: the harbour bell, at quay
SILENT. The bell hangs still.
RUNG. The bell is still humming.
`;
const lower = (body: string) => SceneLowering.lower([{ file: 'h.scene', text: `${cast}---\n${body}` }], phrases);
const kyr = (body: string) => lower(body).modules[0]!.kyr;
describe('a guard\'s conditions', () => {
  it('reads a choice\'s guard for whoever acts, at the site', () => {
    const text = kyr('SITUATION berth at quay\n> [when Ama is here and the tide is known and not paid] Ask for a berth\n');
    expect(text).toContain('Requires able(actor) and company(actor) and at(actor, site) and at(actor, quay) and '
      + 'at(ama, site) and knows(actor, tide_known) and not paid(actor).');
  });
  it('reads a page\'s `when` and a line\'s guard for the company, keeping its or, not and parentheses', () => {
    const text = kyr('EVENT ring heard at quay when ebbing and (the bell is rung or tide over 4) and not fate told for Ama\n'
      + '*It rings.*\n---\nSITUATION look at quay\n[when tide is 2 and not the bell is rung] *The bell is quiet.*\n');
    expect(text).toContain('when ebbing() and (state(bell, rung) or tide() > 4) and not fateTold(ama)');
    expect(text).toContain('when tide() == 2 and not state(bell, rung) "The bell is quiet."');
  });
  it('says she for whom the talk is with, and keeps as Kyr what no condition reads', () => {
    const text = kyr('SCENE talk with ama\n> [when she trusts you and knows(actor, tide_known)] Ask\nAMA. Yes.\n');
    expect(text).toContain('when trustsYou(ama, party) and knows(actor, tide_known)');
    expect(() => kyr('SCENE talk with ama\n> [when the bell is shouting] Ask\nAMA. Yes.\n'))
      .toThrow(/\[the bell is shouting\] is not a Kyr condition \(nor one Mercy reads/);
  });
  it('counts the lines carrying a condition, and those still writing Kyr', () => {
    const counts = lower('SITUATION s at quay\n[when paid] *One.*\n[when paid(party)] *Two.*\n[always] *Three.*\n').counts;
    expect(Object.values(counts.guards)).toEqual([false, true]);
  });
  it('lowers every condition of the library to a Kyr condition', () => {
    const conditions = phrases.phrases().filter(p => p.means !== undefined);
    expect(conditions.length).toBeGreaterThan(20);
    for (const p of conditions) { expect(Grammars.kyr.match(p.means!, 'Predicate').failed()).toBe(false); }
    expect(phrases.vocabulary('condition')).toContain('[when {fact} is known]');
  });
});
