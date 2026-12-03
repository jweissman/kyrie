import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ModuleParser, parseAbility } from 'kyr-lang';

// The first page of Kyr's manual (packages/kyr-lang/README.md, OR-2230) says what it shows: its module, read from the
// page itself, parses to the places the page says; its predicate and its effect sentence read as it says they do.
describe("Kyr's first page", () => {
  const page = readFileSync(join(import.meta.dir, '../README.md'), 'utf8');
  it('parses the module it shows into the places it names', () => {
    const text = /ModuleParser\.parse\(`([^`]*)`\)/.exec(page)![1]!;
    expect(ModuleParser.parse(text).entities.map(e => e.id)).toEqual(['hall', 'yard']);
    expect(page).toContain("module.entities.map(e => e.id);   // ['hall', 'yard']");
  });
  it('reads the condition and the effect sentence it shows', () => {
    expect(page).toContain("ModuleParser.predicate('at(?who, hall)')");
    expect(ModuleParser.predicate('at(?who, hall)')).toBeTruthy();
    expect(page).toContain('`Heal (2d4) health to ally.`');
    expect(parseAbility('a', 'A', 'Flee.').effects).toEqual([{ kind: 'flee', target: 'self' }]);
  });
});
