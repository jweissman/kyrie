#!/usr/bin/env bun
// What the ear cannot follow (DR-407, OR-11198: the owner, on the game's TV: "actively hostile in some cases to
// listening"). A line is heard by somebody who sees no page and has heard only what came before it. Three faults a
// reader of words alone can find, each an editor's worklist:
// - unmoored: a telling that opens on a person it has not said ("Her last letter is in your coat");
// - related: someone known only by somebody else who has not been said ("The child's mother calls out to you", before
//   any child);
// - stranger: a person first said by a bare name, with no word of who they are ("Bess gets up and stretches").
// The first two are counted over every telling an author wrote as Kyr that stands by itself (what is seen, what
// happens, what is found, what is known), and are a ratchet (test/small/heard-lint). The answer to an act or a question
// is passed over: the act has said who it is of. The third needs who is a person, and is read over an opening's pages
// and over a life as it is told (--life), which is how the lines the first two cannot reach are found.
//   bun scripts/heard-lint.ts [--show]
//   bun scripts/heard-lint.ts --life <moves> --world <seed> --as <race/calling/Name> [--origin <id>]
import '../src/boot/preload';
import { readFileSync } from 'node:fs';
import { Glob } from 'bun';
import { Typography } from '../src/presentation/typography';

export type HeardRule = 'unmoored' | 'related' | 'stranger';
export interface HeardFault { rule: HeardRule; line: string; match: string }
export class HeardLint {
  private static readonly kin = 'mother|father|brother|sister|son|daughter|wife|husband|widow|uncle|aunt|cousin';
  private static readonly opens = /^(?:He|She|Him|Her|His|Hers|They|Them|Their)\b/;
  private static readonly relation = new RegExp(`\\b[Tt]he ([a-z-]+)’s (?:elder |younger |old )?(?:${this.kin})\\b`, 'g');
  // The statements a telling of its own is written in: never what an act or a question is answered with.
  private static readonly telling =
    /^\s*(?:(?:Observe|Event|Discovery|State)\b[^"]*|Rule\b.*? says |Entity \S+: fact )"([^"\n]{20,})"/;
  // One line, heard after those before it.
  static faults(line: string, before: readonly string[] = []): HeardFault[] {
    const said = Typography.curl(line), out: HeardFault[] = [];
    const opens = before.length ? null : this.opens.exec(said);
    if (opens) { out.push({ rule: 'unmoored', line, match: opens[0] }); }
    for (const m of said.matchAll(this.relation)) {
      const earlier = `${before.join(' ')} ${said.slice(0, m.index)}`;
      if (!new RegExp(`\\b${m[1]}s?\\b`, 'i').test(earlier)) { out.push({ rule: 'related', line, match: m[0] }); }
    }
    return out;
  }
  // The people first said by their names alone, over lines in the order they are told. Who they are is a word beside
  // the name, before it ("your aunt Tegwen", "Hild the carter") or after it ("Tuck, who keeps the store"), or their own
  // word for themselves ("I'm Nest").
  static strangers(lines: readonly string[], people: readonly string[]): HeardFault[] {
    const said = lines.map(l => Typography.curl(l));
    return people.flatMap(name => {
      const at = said.findIndex(l => new RegExp(`\\b${name}\\b(?!’s)`).test(l)), line = said[at];
      if (!line) { return []; }
      const who = new RegExp(`\\b(?:the|an?|your|my|his|her|their) (?:[\\w-]+ ){1,4}(?:is |called |named )?${name}\\b`
        + `|\\b${name},? (?:the|an?|who|whose|your) |(?:I’m|I am|call me|[Nn]ame is|[Ss]he is|[Hh]e is) ${name}\\b`, 'i');
      return who.test(line) ? [] : [{ rule: 'stranger' as const, line: lines[at]!, match: name }];
    });
  }
  static files(): string[] {
    return [...new Glob('data/{origins,generation,situations,goings-on}/**/*.{kyr,kyrt}').scanSync('.')].sort();
  }
  static tellings(text: string): string[] {
    return text.split('\n').flatMap(l => { const said = this.telling.exec(l)?.[1]; return said ? [said] : []; });
  }
  static census(): (HeardFault & { file: string })[] {
    return this.files().flatMap(file => this.tellings(readFileSync(file, 'utf8'))
      .flatMap(t => this.faults(t).map(f => ({ file, ...f }))));
  }
  // A life played and read as it is told, its people named by the world they are of.
  private static async life(args: string[]): Promise<HeardFault[]> {
    const { Teleplay } = await import('./teleplay');
    const at = args.indexOf('--life'), moves = Number(args[at + 1]);
    const beats = await Teleplay.follow(moves, args.toSpliced(at, 2), true);
    const lines = beats.flatMap(b => b.said.map(l => l.text));
    const people = [...new Set(beats.flatMap(b => b.people ?? []))];
    return [...lines.flatMap((l, i) => this.faults(l, lines.slice(0, i))), ...this.strangers(lines, people)];
  }
  static async main(args: string[]): Promise<number> {
    const found: (HeardFault & { file?: string })[] = args.includes('--life') ? await this.life(args) : this.census();
    const rules: HeardRule[] = ['unmoored', 'related', 'stranger'];
    console.log(rules.map(r => `${r} ${found.filter(f => f.rule === r).length}`).join(' · '));
    if (args.includes('--show') || args.includes('--life')) {
      for (const f of found) { console.log(`  ${f.rule} [${f.match}] ${f.file ? `${f.file}: ` : ''}${f.line.slice(0, 170)}`); }
    }
    return 0;
  }
}
if (import.meta.main) { process.exit(await HeardLint.main(process.argv.slice(2))); }
