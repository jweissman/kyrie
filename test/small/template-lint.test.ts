import { describe, expect, it } from 'bun:test';
import { KyrLint } from '../../src/cli/kyr-lint';
import { TemplateLint } from '../../src/cli/template-lint';

// A template of Kyr linted by its file alone, though nothing says what its holes stand for (OR-8707): what each may be
// is found by what the grammar takes there, and a line that reads with none of it is told where it stands. The whole
// corpus's are read by the night's `bin/kyrie lint` (templates); a few of them here.
class Written {
  static readonly text = `# inn: a template
// {nobody} reads this.
--- room
  Place {t}_room {!name} is room within {t} outdoors{!seen}.
>> not Kyr at all: "
  Observe {t}_fire at {t}_room when {!dark}not {t}_lit() "A fire, in {town}.".
--- keeper lean 2
  Person {t}_keeper "{name}" at {t}_room { Role {!role}. Species human.{runts} Numbers {many}.
--- end
    Peaceable. }
  {!more}
--- asked if open
  Topic {t}_ask with {who} {!title} when {!heard} {
    Says {!says}.
    On discuss { Assert {!latch}. {!gain} }
  }`;
  // What is said of it with one thing written otherwise.
  static said(from: string, to: string): string[] {
    expect(this.text).toContain(from);
    return TemplateLint.findings('inn.kyrt', this.text.replace(from, to)).map(f => f.message);
  }
}

describe('a template linted by its file', () => {
  it('reads whatever its holes stand for: a name, a number, words, a condition, a clause, nothing', () => {
    expect(TemplateLint.findings('inn.kyrt', Written.text)).toEqual([]);
  });
  it('is told what is wrong at its own line', () => {
    expect(Written.said('Observe {t}_fire', 'Obsreve {t}_fire')).toEqual(
      ['inn.kyrt:6: nothing of Kyr\'s begins with "Obsreve" here']);
    expect(Written.said('in {town}."', 'in {town}.')).toEqual(['inn.kyrt:6: a string of this line is never closed']);
    expect(Written.said('at {t}_room { Role', '{t}_room { Role')[0]).toStartWith('inn.kyrt:8: expected ');
    expect(Written.said(' when {!heard}', ' wen {!heard}')[0]).toStartWith('inn.kyrt:13: expected ');
    expect(Written.said('    Says', '    Sings')[0]).toStartWith('inn.kyrt:14: ');
    expect(Written.said('{!gain} }\n  }', '{!gain}\n  }')[0]).toContain('is never closed');
  });
  it('is clean for the corpus\'s own, by their files', async () => {
    const files = ['wild/astray', 'deep/argument', 'deep/sites', 'scenes/sights', 'scenes/travellers']
      .map(f => `data/generation/${f}.kyrt`).concat('data/generation/deep/shapes.json');
    expect(await KyrLint.run(files)).toEqual(Object.fromEntries(files.map(f => [f, []])));
  });
});
