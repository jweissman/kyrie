import { describe, expect, it } from 'bun:test';
import { ModuleParser, ModuleWriter, World, type Change } from 'kyr-lang';

// A product before a sum, and parentheses that group (Low Water's and Tessary's friction, LW-7 and TS-W7, the
// register's AUT-05): arithmetic ran left to right, so "watch(clock) * 10 - tallyWaitFrom(ossel)" worked only because
// the start was stored already multiplied. A dice roll in parentheses is still a Deem expression, rolled at install.
class Reckon {
  static world() {
    const m = ModuleParser.parse(`Module r "R" { Kind group. Measure n(group). Measure m(group). Entity a: group "A".
      Initially Set m(a) to 3. }`);
    return new World(m).apply(m.initial);
  }
  static value(expression: string) {
    const change = ModuleParser.parse(`Module c "C" { Kind group. Measure n(group). Measure m(group).
      Initially Set n(a) to ${expression}. }`).initial[0] as Change & { value: unknown };
    return this.world().apply([change]).number({ kind: 'call', name: 'n', args: ['a'] });
  }
  // A measure set to a number, as it is written out.
  static set(value: number): string {
    return ModuleWriter.change({ kind: 'set', call: ModuleWriter.call('n', 'a'), value: ModuleWriter.number(value) });
  }
}
describe('arithmetic', () => {
  it('takes a product before a sum, and parentheses group', () => {
    expect(Reckon.value('2 + m(a) * 4')).toBe(14);
    expect(Reckon.value('(2 + m(a)) * 4')).toBe(20);
    expect(Reckon.value('m(a) * 4 - 2')).toBe(10);
    expect(Reckon.value('10 - m(a) - 2')).toBe(5);
    expect(Reckon.value('2 * (m(a) - 1) * 3')).toBe(12);
  });
  it('still reads a roll in parentheses as Deem\'s', () => {
    const change = ModuleParser.parse('Module c "C" { Kind group. Measure n(group). Initially Set n(a) to (2d6). }')
      .initial[0] as Change & { value: { kind: string } };
    expect(change.value.kind).toBe('deem');
  });
  // A number below nothing has no figure in Kyr (`Set storey(x) to -1` is refused), and a module made with one, a
  // storey under the ground, could not be read again once written out (OR-10486).
  it('writes a number below nothing as text it reads again, to the same number', () => {
    expect(Reckon.set(2)).toBe('Set n(a) to 2.');
    expect(Reckon.set(-1)).toBe('Set n(a) to (0 - 1).');
    expect(Reckon.value(ModuleWriter.value(ModuleWriter.number(-1)))).toBe(-1);
    expect(Reckon.value(`m(a) * ${ModuleWriter.value(ModuleWriter.number(-4))}`)).toBe(-12);
    const made = ModuleParser.parse('Module c "C" { Kind group. Measure n(group). Entity a: group "A". }');
    // A module made with one, written out whole, reads again, sets the measure there, and is written the same.
    const written = ModuleWriter.write({ ...made, initial: [{ kind: 'set', call: ModuleWriter.call('n', 'a'),
      value: ModuleWriter.number(-1) }] });
    expect(written).toContain('Initially Set n(a) to (0 - 1).');
    const read = ModuleParser.parse(written);
    expect(new World(read).apply(read.initial).number(ModuleWriter.call('n', 'a'))).toBe(-1);
    expect(ModuleWriter.write(read)).toBe(written);
  });
});
