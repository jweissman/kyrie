#!/usr/bin/env bun
// The Kyr grammars kept as ohm's recipes (src/*.recipe.json), for the parser to load rather than
// compile from their source in every process: compiling Kyr.ohm and the effect grammar had been 0.22 s of every
// worker's, every command's and the page's start, and a recipe loads in 7 ms (the loading boundaries, 14 November). The
// grammars stand base first (OR-2156), each on the one below: KyrCore, KyrEffect, Kyr (World), KyrQuick, and Mercy on
// World; read as one namespace, and each recipe holds those beneath it. Run after any change to a .ohm file;
// test/grammar-recipes fails while a recipe and its source differ.
//   bun packages/kyr-lang/scripts/grammar-recipes.ts
import * as ohm from 'ohm-js';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export class GrammarRecipes {
  static readonly dir = join(import.meta.dir, '../src');
  // The grammars, base first: each extends the one before it and names none after it.
  static readonly layers = ['KyrCore', 'KyrEffect', 'Kyr', 'KyrQuick', 'Mercy'] as const;
  // Beside them, a grammar of its own that names none of theirs: the scene script (Scene.ohm), lowered to World Kyr.
  static readonly beside = ['Scene'] as const;
  // What a whole text of each level is. Ohm gives a grammar its supergrammar's first rule to start from (KyrCore's,
  // a typed parameter), so each recipe says its own, as it was before the grammars stood base first: a module of
  // World, a program of Effect, a command of Mercy.
  static readonly starts: Record<string, string> = { KyrEffect: 'Program', Kyr: 'Module', KyrQuick: 'Module',
    Mercy: 'command', Scene: 'script' };
  // Each grammar the parser loads as its recipe, built from the sources; KyrCore is read within KyrEffect's.
  static built(): Record<string, string> {
    const all = [...this.layers, ...this.beside];
    const sources = all.map(n => readFileSync(`${this.dir}/${n}.ohm`, 'utf8'));
    const made = ohm.grammars(sources.join('\n'));
    return Object.fromEntries(all.slice(1).map(n => [`${n}.recipe.json`, this.recipe(made[n]!)]));
  }
  // ohm writes a grammar's recipe (its typings do not declare it): its kind, what it was made from, its name, its
  // supergrammar's recipe, the rule it starts from and its rules. Each grammar's and its supergrammars' start said.
  private static recipe(grammar: ohm.Grammar): string {
    const recipe = JSON.parse((grammar as unknown as { toRecipe(): string }).toRecipe()) as unknown[];
    for (let r = recipe; r[0] === 'grammar'; r = r[3] as unknown[]) {
      const start = this.starts[r[2] as string];
      if (start) { r[4] = start; }
      if (!Array.isArray(r[3])) { break; }
    }
    return JSON.stringify(recipe);
  }
  static main(): number {
    for (const [file, recipe] of Object.entries(this.built())) { writeFileSync(`${this.dir}/${file}`, `${recipe}\n`); }
    console.log('grammar recipes written');
    return 0;
  }
}
if (import.meta.main) { process.exit(GrammarRecipes.main()); }
