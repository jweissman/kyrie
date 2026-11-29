import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ModuleParser } from 'kyr-lang';
import { CanonVocabulary } from '../canon/canon-vocabulary';
import { SourceLiterals, type SourceLiteral } from '../frame/source-literals';
import { SpeechProse } from '../presentation/speech-prose';
import { EffectStringLint } from './effect-string-lint';
import type { Finding } from './kyr-lint';

// `kyrie lint --module <file>…` (Studio's guard, OR-3820): a module's file linted as an author changed it, against the
// file as it was (the checkout's last commit of it), in a second, where the whole corpus's lint takes half a minute and
// a drawn world's a minute. A Kyr module that read before must read now, within the canonical vocabulary; a table must
// read as JSON; a template's or a kit's text (which reads only once a generator has filled it) must keep every word
// outside its strings as it was. A string changed may name only what the module declares or what the string named
// before ({town}, {owain}): a name it does not declare is never filled, and the page would show the braces. An effect
// is never written as a string (EffectStringLint). Each speech fault a changed string has that it did not is advice.
export class ModuleLint {
  // Each file given, as the checkout holds it, against its last commit: what is wrong, and 1 where any is an error.
  static main(files: string[], root = process.cwd()): number {
    let failed = false;
    for (const file of files) {
      const now = readFileSync(join(root, file), 'utf8');
      const shown = Bun.spawnSync(['git', '-C', root, 'show', `HEAD:${file}`]);
      const was = shown.exitCode === 0 ? shown.stdout.toString() : now;
      const findings = this.findings(file, was, now), errors = findings.filter(f => f.level === 'error');
      console.log(`${file} [module]: ${errors.length} errors, ${findings.length - errors.length} to look at`);
      for (const f of findings) { console.log(`  ${f.level} ${f.check}: ${f.where}: ${f.message}`); }
      failed ||= errors.length > 0;
    }
    return failed ? 1 : 0;
  }
  static findings(file: string, was: string, now: string): Finding[] {
    const form = SourceLiterals.form(file);
    if (!form || form === 'typescript') { return [this.error(file, 'module', 'not an authored module: Kyr, a template or a table')]; }
    const read = this.read(file, form, was, now);
    if (read) { return [read]; }
    const changed = this.changed(file, was, now);
    return [...this.names(file, form, now, changed), ...this.speech(file, was, changed),
      ...form === 'kyr' ? EffectStringLint.lines(file, now) : []];
  }
  // Whether it still reads as it read: the error where it does not.
  private static read(file: string, form: string, was: string, now: string): Finding | undefined {
    if (form === 'table') {
      try { JSON.parse(now); return undefined; } catch (e) { return this.error(file, 'parse', (e as Error).message); }
    }
    if (form === 'kyr' && this.parses(was)) {
      try { ModuleParser.parseWithin(CanonVocabulary.context(), now); return undefined; } catch (e) {
        return this.error(file, 'parse', (e as Error).message.slice(0, 400));
      }
    }
    return this.bare(file, was) === this.bare(file, now) ? undefined
      : this.error(file, 'parse', 'a template\'s words outside its strings changed: only its strings may be drafted');
  }
  private static parses(text: string): boolean {
    try { ModuleParser.parseWithin(CanonVocabulary.context(), text); return true; } catch { return false; }
  }
  // The text with every string's words taken out, as it reads before a generator fills it.
  private static bare(file: string, text: string): string {
    let out = '', from = 0;
    for (const l of SourceLiterals.of(file, text)) { out += text.slice(from, l.at); from = l.end; }
    return out + text.slice(from);
  }
  // The strings whose words changed, paired with what they were where the file still has as many.
  static changed(file: string, was: string, now: string): { before?: SourceLiteral; after: SourceLiteral }[] {
    const a = SourceLiterals.of(file, was), b = SourceLiterals.of(file, now);
    return b.flatMap((after, i) => a[i]?.text === after.text ? []
      : [{ ...a.length === b.length ? { before: a[i] } : {}, after }]);
  }
  private static names(file: string, form: string, now: string,
    changed: { before?: SourceLiteral; after: SourceLiteral }[]): Finding[] {
    const declared = form === 'kyr' && this.parses(now) ? this.declared(now) : undefined;
    return changed.flatMap(({ before, after }) => {
      const had = new Set(before?.holes ?? []);
      return after.holes.filter(h => !had.has(h) && !(declared?.has(h.split('.')[0]!) ?? false))
        .map(h => this.error(`${file}:${after.line}`, 'placeholder',
          `names {${h}}, which this ${form === 'kyr' ? 'module does not declare' : 'string was never filled with'}`));
    });
  }
  private static declared(text: string): Set<string> {
    const m = ModuleParser.parseWithin(CanonVocabulary.context(), text);
    return new Set([...m.entities.map(e => e.id), ...m.measures.map(x => x.name), ...m.relations.map(r => r.name)]);
  }
  private static speech(file: string, _was: string, changed: { before?: SourceLiteral; after: SourceLiteral }[])
    : Finding[] {
    return changed.flatMap(({ before, after }) => {
      const had = new Set(before ? SpeechProse.faults(before.text).map(f => f.rule) : []);
      return [...new Set(SpeechProse.faults(after.text).map(f => f.rule))].filter(r => !had.has(r))
        .map(rule => ({ level: 'advice' as const, check: 'speech', where: `${file}:${after.line}`,
          message: `the words said now break the prose rule on dialogue "${rule}" (test/small/speech-prose)` }));
    });
  }
  private static error(where: string, check: string, message: string): Finding {
    return { level: 'error', check, where, message };
  }
}
