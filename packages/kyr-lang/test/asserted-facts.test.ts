import { describe, expect, it } from 'bun:test';
import { DeclaredLines, ModuleSource, type Declared } from 'kyr-lang';

// A fact a generator asserts (OR-8067's first family: the facts a country begins with, 1 683 on s0) is its own line,
// its value in so many words and never JSON, its Kyr written only when something asks for it: read back, it is the
// fact its Kyr would have made; its Kyr, and how wide that is, are the text's own; a file parted holds it where its
// line was, as a value written as JSON is held.
describe('a fact a generator asserts', () => {
  const provenance = { generator: 'region-growth', construct: 'Initially' };
  const line = ModuleSource.asserted(provenance, 'crop', 'stand_1', 'stand');
  const kyr = '  Initially Assert crop(stand_1, stand).';
  it('is a line of its own, no JSON and no Kyr beside it', () => {
    expect(ModuleSource.is(line)).toBe(true);
    expect(line).not.toContain('{');
    expect(line).not.toContain('Initially');
  });
  it('is read back as the fact its Kyr would make, its Kyr written as it is asked for', () => {
    const d = ModuleSource.read(line);
    expect(d).toEqual({ initial: { kind: 'assert', call: { kind: 'call', name: 'crop', args: ['stand_1', 'stand'] } },
      provenance });
    expect(DeclaredLines.kyr(d)).toBe(kyr);
    expect(ModuleSource.twin(line)).toBe(kyr);
    expect(ModuleSource.width(line)).toBe(kyr.length);
    expect(ModuleSource.width(ModuleSource.asserted(provenance, 'established', 'x'))).toBe('  Initially Assert established(x).'.length);
  });
  it('is written as its Kyr where values are written so', () => {
    ModuleSource.asText = true;
    try { expect(ModuleSource.asserted(provenance, 'crop', 'stand_1', 'stand')).toBe(kyr); } finally { ModuleSource.asText = false; }
  });
  it('is held where its line was in a file parted, as any value is', () => {
    const json = ModuleSource.value({ initial: { kind: 'assert', call: { kind: 'call', name: 'grows', args: ['s'] } },
      kyr: '  Initially Assert grows(s).', provenance } as Declared);
    const { text, source } = ModuleSource.parted('f', ['  Kind thing "a thing".', line, json, '  Goal false.']);
    expect(text).toEqual(['  Kind thing "a thing".', '', '', '  Goal false.']);
    expect(source.declared.map(d => d.at)).toEqual([24, 25]);
    expect(ModuleSource.whole(text.join('\n'), source)).toContain(kyr);
  });
  it('and what is written of a value, its Kyr, its width and its JSON, is read from its line as it stands', () => {
    const named = { field: { field: 'description', value: 'a "kyr": of 3' }, kyr: '  Description "a \\"kyr\\": of 3".\n  .',
      provenance, pad: 2 } as unknown as Declared, set = { initial: ModuleSource.set('depth', ['s'], 3), provenance } as Declared;
    const lines = [line, DeclaredLines.line(named), DeclaredLines.line(set), ModuleSource.sharing([named, set], true)];
    for (const l of lines) {
      expect(ModuleSource.twin(l)).toBe(DeclaredLines.kyr(ModuleSource.read(l)));
      expect(ModuleSource.width(l)).toBe(DeclaredLines.width(ModuleSource.read(l)));
    }
    const { text, ir, kyr: twins } = ModuleSource.filed('f', lines, 5), all = lines.map(l => DeclaredLines.all(l));
    expect(text).toHaveLength(twins!.split('\n').length);
    expect(JSON.parse(ir!)).toEqual({ file: 'f', declared: [[5, 0], [6, 1], [8, 2], [9, 3]].flatMap(([at, i]) =>
      all[i!]!.map(d => ({ ...d, at }))) });
    expect(ModuleSource.filed('f', ['  Goal false.'])).toEqual({ text: ['  Goal false.'] });
  });
});
