import { describe, expect, it } from 'bun:test';
import { Diagnostics, ModuleParser } from 'kyr-lang';

// A parse error says what was being written and what went wrong with it, not the thirty declarations that could have
// come next (Quittance's friction 20 and A05).
class Parsed {
  static error(line: string): string {
    try { ModuleParser.parse(`Module m "x" {\n  Place a "a" is settlement.\n  ${line}\n}`); } catch (e) {
      return Diagnostics.parse(e, 'data/adventures/x/a.kyr').message;
    }
    return '';
  }
}
describe('a parse error', () => {
  it('says a clause comes before the stop, a Rule wants its braces, and a finished declaration what may follow', () => {
    expect(Parsed.error('Observe o at a when true "text". teaches x.'))
      .toContain('The Observe ended at the stop before "teaches": "teaches" goes before its final "."');
    expect(Parsed.error('Rule r when at(a, b) says "hi".'))
      .toContain('Expected "{": a Rule ends with its changes in braces, "{ }" if it only says something');
    const finished = Parsed.error('Place b "b" is settlement. Bogus');
    expect(finished).toContain('The Place is finished; a new declaration (Place, Person, Rule, …) or "}" comes next');
    expect(finished).not.toContain('"Milestone"');
    expect(finished).toMatch(/^data\/adventures\/x\/a\.kyr:3:/);
  });
  // The Hill Goes Home's friction (OR-12861): `Expected "\"", "<", ">"…` of an `as sign` after its condition, and
  // `Expected a letter or "?"` of gold spent.
  it('says the order of an Observe, and that gold is a measure, where each is written as it is said', () => {
    expect(Parsed.error('Observe o at a when at(b, a) as sign "It is coming up the lane.".'))
      .toContain('Hint: what a line is, and how it is perceived, stand before its condition: Observe <id> at <place> as sign');
    expect(Parsed.error('Action pay "Pay them" at a { On success { Spend 15 gold. } }'))
      .toContain('Hint: gold is a measure of whoever has it: Decrease quantity(actor, gold) by 15.');
    expect(Parsed.error('Observe o at a when at(b, a) also "It is coming.".')).not.toContain('Hint');
  });
  // The Common Fire's friction: `Expected "when", "within", "beside"…` of a `once` written first (OR-13551).
  it('says that a Rule\'s condition comes before how often it is told', () => {
    const order = 'Hint: a Rule says when it holds before it is told, once or each time: Rule <id> when <condition> once says';
    expect(Parsed.error('Rule r once when at(a, b) says "hi" { }')).toContain(order);
    expect(Parsed.error('Rule r says "hi" when at(a, b) { }')).toContain(order);
    expect(Parsed.error('Rule r bogus { }')).not.toContain('Hint');
  });
  // Tethys's papercut 1: `with` before `at` was answered `Expected "{" or "for"`.
  it('says the order of an Action\'s head where its parts are said in another', () => {
    const order = 'an Action says its parts in one order: its words, `once`, `at` its place, `with` or `before` whom';
    expect(Parsed.error('Action pay "Pay them" with ann at a { }')).toContain(order);
    expect(Parsed.error('Action pay "Pay them" at a once { }')).toContain(order);
    expect(Parsed.error('Action pay "Pay them" at a { Bogus }')).not.toContain(order);
  });
});
