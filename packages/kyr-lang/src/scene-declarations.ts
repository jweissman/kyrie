import { PersonaScript } from './persona-script';

// A script as far as what it declares (OR-8411): its front matter, its lead, its sections (## Cast, ## Places …),
// its PERSON and THING pages whole, and of every other page its head and its fenced Kyr; every other line of such a
// page left blank, so that each line kept stays at its own line. What only asks what a folder declares (a country
// known by an entity no other declares) reads the scene grammar over that much, not over every page's play.
export class SceneDeclarations {
  // The pages read whole: those that declare what they are.
  private static readonly whole = /^[ \t\r]*(PERSON|THING)[ \t\r]/;
  private static readonly page = /^[ \t\r]*(SCENE|SITUATION|EVENT|QUEST|ENDING|CHAPTER)[ \t\r]/;
  static reduced(text: string, file: string): string {
    if (PersonaScript.is(file)) { return text; }
    const lines = text.split('\n'), out = [...lines];
    let i = 0;
    while (i < lines.length && /^[ \t\r]*$/.test(lines[i]!)) { i++; }
    // The front matter, as the grammar reads it: from its dashes to the next.
    if (/^---[ \t\r]*$/.test(lines[i] ?? '')) {
      i++;
      while (i < lines.length && !/^---[ \t\r]*$/.test(lines[i]!)) { i++; }
      i++;
    }
    let fence = false, head: 'none' | 'whole' | 'page' = 'none';
    for (; i < lines.length; i++) {
      const l = lines[i]!;
      if (fence) { if (/^[ \t\r]*```/.test(l)) { fence = false; } continue; }
      if (/^[ \t\r]*```kyr[ \t\r]*$/.test(l)) { fence = true; continue; }
      if (/^---[ \t\r]*$/.test(l)) { head = 'none'; continue; }
      if (head === 'none') {
        if (/^[ \t\r]*$/.test(l) || /^[ \t\r]*\/\//.test(l)) { continue; }
        head = this.page.test(l) ? 'page' : 'whole';
        continue;
      }
      if (head === 'page') { out[i] = ''; }
    }
    return out.join('\n');
  }
}
