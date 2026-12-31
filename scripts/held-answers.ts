#!/usr/bin/env bun
// Which placements may not wait (OR-13906). A placement held back (PendingPlacements) writes nothing until it is taken
// up, and a condition elsewhere that asks whether there is none of something, or how many, or all, or a number, would
// be answered without it. Each question of that kind in the library, in the shared rules and in a country of the
// generator's is read (kyr-lang's ExpressionWalk) against what each scenario and kit that may wait would have written
// by itself. What asks whether there is some is left aside: it is answered late, as the placement is caught up, and
// never wrongly before. What this cannot see: a question or a change of the engine's own (TypeScript), a teller's word
// written as a world is, a place told of by who is in it (within, of somebody's at), and what another country of the
// generator's has that s0 has not. What waits through the first frame alone, or to its day (`due`), is trusted for
// what its rules do by the clock or by a count before it is in.
//   bun scripts/held-answers.ts             each placement that may wait, and what its coming would change
//   bun scripts/held-answers.ts <word>…     those whose path has the word alone, every question said
import '../src/boot/preload';
import type { Call } from 'kyr-lang';
import { AnswersChanged, type Changed } from './held-answers/answers-changed';
import { CompanyAt } from './held-answers/company-at';
import { Elsewhere } from './held-answers/elsewhere';
import { HeldLibrary } from './held-answers/held-library';
import { PlacementWrites, type Waiting } from './held-answers/placement-writes';
import type { Asker } from './held-answers/asker';
import type { CountryAsker } from './held-answers/country-asker';
import { Questions, type Question } from './held-answers/questions';

export class HeldAnswers {
  private static askers?: Promise<[CountryAsker, ...Asker[]]>;
  // What the coming of each placement that may wait would change, by its manifest.
  static async all(paths = HeldLibrary.manifests()): Promise<Map<string, Changed[]>> {
    return this.of(await Promise.all(paths.map(p => HeldLibrary.waiting(p))));
  }
  static async of(placements: readonly Waiting[]): Promise<Map<string, Changed[]>> {
    const askers = await (this.askers ??= HeldLibrary.country().then(c => HeldLibrary.askers(c)));
    const at = { company: new CompanyAt(askers.map(a => a.module)), elsewhere: new Elsewhere(askers) };
    const waiting = placements.map(p => new PlacementWrites(p, at));
    const names = new Set(waiting.flatMap(w => w.writes.map(x => x.name)));
    const changed = new AnswersChanged(this.questions(askers, names), at);
    return new Map(waiting.map(w => [w.path, changed.of(w)]));
  }
  static questions(askers: readonly Asker[], names: ReadonlySet<string>): Map<string, Question[]> {
    const by = new Map<string, Question[]>();
    for (const q of askers.flatMap(a => Questions.of(a, names))) {
      const of = by.get(q.of.name);
      if (of) { of.push(q); } else { by.set(q.of.name, [q]); }
    }
    return by;
  }
  static said({ name, args }: Pick<Call, 'name' | 'args'>): string { return `${name}(${args.join(', ')})`; }
  // One line for each fact written, with whoever asks after it.
  static lines(changed: readonly Changed[], most = Infinity): string[] {
    const by = new Map<string, Set<string>>();
    for (const { write: w, question: q } of changed) {
      const key = `${w.kind} ${w.name}(${w.args.map(a => a.is === 'any' ? '?' : a.id).join(', ')}), ${w.by}`;
      by.set(key, (by.get(key) ?? new Set()).add(`${q.who} asks ${q.asks === 'none' ? 'for none of' : 'the number of'} ${
        [q.of, ...q.beside].map(c => this.said(c)).join(' and ')}`));
    }
    return [...by].flatMap(([k, who]) => [`  ${k}: ${who.size}`, ...[...who].slice(0, most).map(x => `    ${x}`)]);
  }
}
if (import.meta.main) {
  const words = Bun.argv.slice(2), all = HeldLibrary.manifests();
  const found = await HeldAnswers.all(words.length ? all.filter(p => words.some(w => p.includes(w))) : all);
  for (const [path, changed] of found) {
    console.log(`${path}: ${changed.length ? `${changed.length} answers` : 'may wait'}`);
    if (changed.length) { console.log(HeldAnswers.lines(changed, words.length ? Infinity : 2).join('\n')); }
  }
}
