import { describe, expect, expectTypeOf, it } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ModuleParser, DeclarationParses, type BoundUnit, type ConformedModule, type ParsedUnit } from 'kyr-lang';

// A text parsed a declaration at a time, each declaration's field kept by its text and the kinds it names, makes the
// module its whole parse makes (AX-04: a new world's declarations, half of them written as a world before had them,
// matched again). Every module text of the shared rules, the origins, the kits and three adventures, split, whole and
// again from the kept fields alone; and a text the split does not bear (a placed declaration, a stray brace) parsed
// whole. A drawn world's own new texts are checked so in test/new-world-warm.
class Texts {
  static all(): { file: string; text: string }[] {
    const root = join(import.meta.dir, '../..'), out: { file: string; text: string }[] = [];
    const walk = (d: string): void => {
      for (const e of readdirSync(join(root, d), { withFileTypes: true })) {
        if (e.isDirectory()) { walk(join(d, e.name)); } else if (e.name.endsWith('.kyr')) {
          const text = readFileSync(join(root, d, e.name), 'utf8');
          if (/^\s*(\/\/[^\n]*\n\s*)*Module\b/.test(text)) { out.push({ file: join(d, e.name), text }); }
        }
      }
    };
    for (const d of ['data/rules', 'data/origins', 'data/kits', 'data/adventures/quittance', 'data/adventures/hessel',
      'data/adventures/the-dorothea']) { walk(d); }
    return out;
  }
  static same(text: string): unknown {
    try { return JSON.parse(JSON.stringify(ModuleParser.whole(text))); } catch (e) { return String(e); }
  }
}

describe('a module parsed a declaration at a time', () => {
  it('keeps phase types distinct without adding serialized fields', () => {
    const text = 'Module m "M" { Goal false. }';
    const whole = ModuleParser.whole(text), fresh = ModuleParser.parse(text), cached = ModuleParser.parse(text);
    expectTypeOf(fresh).toEqualTypeOf<ConformedModule>();
    expectTypeOf<ParsedUnit>().not.toMatchTypeOf<BoundUnit>();
    expect(JSON.stringify(fresh)).toBe(JSON.stringify(whole));
    expect(JSON.stringify(cached)).toBe(JSON.stringify(whole));
  });
  it('is the module its whole parse is, split and again from what was kept', () => {
    const texts = Texts.all();
    expect(texts.length).toBeGreaterThan(30);
    let split = 0;
    const differ: string[] = [];
    for (const { file, text } of texts) {
      const whole = Texts.same(text);
      if (typeof whole === 'string') { continue; }
      const first = ModuleParser.chunked(text), again = ModuleParser.chunked(text);
      if (!first) { continue; }
      split++;
      if (JSON.stringify(first) !== JSON.stringify(whole) || JSON.stringify(again) !== JSON.stringify(whole)) {
        differ.push(file);
      }
    }
    expect(differ).toEqual([]);
    // Most texts split; those that do not are parsed whole.
    expect(split).toBeGreaterThan(texts.length / 2);
  }, 120000);
  // A Riddle keeps where it was written (its record's span), as a Situation does: split, where its part begins in the
  // whole text, not line 1 of its part (lang2-1201's whole lane, test/new-world-warm: the old woods' rite in a drawn
  // region, line 3 of its part split and line 115 whole).
  it('keeps where a Riddle was written, split as whole', () => {
    const text = `Module m "M" {
  Place shrine "the shrine" is room. Company party "You" of 1 at shrine.
  Person priest "Mother Ash" at shrine { Role "the keeper". Ancestry human. }
  Entity named: fact "a name". Entity asks: fact "a question". Entity look: fact "a look".
    Riddle rite with priest "Ask her" when true until knows(actor, named) {
    Asks "'Tell me.'" teaches asks.
    Answer rite_door "Say a door" rightly "'So.'".
    Wrong teaches look.
    Solved { Assert knows(actor, named). } }
  Goal true.
}`;
    const split = ModuleParser.chunked(text), whole = ModuleParser.whole(text);
    expect(split).toBeDefined();
    expect(split!.semantic!.find(r => r.kind === 'riddle')!.span).toEqual({ line: 5, column: 5 });
    expect(JSON.stringify(split)).toBe(JSON.stringify(whole));
  });
  it('parses whole what does not split as one module of declarations', () => {
    expect(DeclarationParses.split('Module m "M" {\n  Route r "R" from a to b.\n}')).toBeUndefined();
    expect(DeclarationParses.split('Module m "M" {\n  Relation r(group).\n} }')).toBeUndefined();
    expect(DeclarationParses.split('Module m "M" {\n  Relation r(group).\n  Measure n(group).\n}')?.chunks
      .map(c => c.text)).toEqual(['Relation r(group).', 'Measure n(group).']);
  });
});
