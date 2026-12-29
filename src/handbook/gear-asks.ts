import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

// One asking for a kind of thing in the world's own rules: a way that wants it (Passage … needing rope), a change made
// with it (Change … needing crowbar), or an act that wants it held (Requires … holding(actor, chalk)).
// spent: whether the asking uses it up; as: what is asked with, a way's kind ("shaft") or an act's own words.
export interface GearAsk { by: 'way' | 'change' | 'act'; as?: string; spent: boolean; file: string; tale: boolean }
// What a try wants (data/rules/probing.kyr: needs(prying, crowbar)), as its own act says it and refuses it.
export interface GearTry { verb: string; does: string; once: boolean; light: boolean }

// Which kinds of thing the world asks for by name, read from data/ as the entries are made (OR-13536: an entry says no
// more than the game does). Only a kind named as code in a need, a holding or a spending is asked for: a word of prose
// is none, nor a thing of a story's own that has a kind's name (tallow's `lantern`, taken apart on its bench).
export class GearAsks {
  // The stories a life may never meet, apart from the country's own rules and tables.
  static readonly tales = /^(adventures|openings|campaigns|kits|goings-on)\//;
  static readonly apart = /^(catalog|paintings|sources|imbar)\/|\/specs\//;
  // A file with none of these asks for nothing; nor a line, but it may begin the act whose line does.
  static readonly asking = /\bneeding [a-z]|\bholding\(|\bitemKind\(\?|\bSpend /;
  static readonly begins = /^\s*(Action|Topic|Rule|Query|Objective|Observe|Event)\b/;
  private static read?: GearAsks;
  static get all(): GearAsks { return this.read ??= new GearAsks(join(process.cwd(), 'data')); }
  private readonly asks = new Map<string, GearAsk[]>();
  private readonly rules = new Map<string, string>();
  private readonly only = new Set<string>();
  constructor(readonly root: string) { this.walk(root); }
  of(kind: string): GearAsk[] { return this.asks.get(kind) ?? []; }
  private walk(dir: string) {
    for (const name of readdirSync(dir).sort()) {
      const full = join(dir, name), file = relative(this.root, full);
      if (GearAsks.apart.test(statSync(full).isDirectory() ? `${file}/` : file)) { continue; }
      if (statSync(full).isDirectory()) { this.walk(full); continue; }
      if (/\.(kyrt?|scene)$/.test(name)) { this.kyr(file, readFileSync(full, 'utf8')); }
      if (/^generation\/deep\/.*\.json$/.test(file)) { this.ways(file, readFileSync(full, 'utf8')); }
    }
  }
  private note(kind: string, ask: Omit<GearAsk, 'tale'>) {
    if (!this.asks.has(kind)) { this.asks.set(kind, []); }
    this.asks.get(kind)!.push({ ...ask, tale: GearAsks.tales.test(ask.file) });
  }
  private kyr(file: string, text: string) {
    if (file.startsWith('rules/')) { this.rules.set(file.slice(6), text); }
    if (!GearAsks.asking.test(text)) { return; }
    let act: string | undefined;
    for (const raw of text.split('\n').filter(l => GearAsks.begins.test(l) || GearAsks.asking.test(l))) {
      const line = raw.replace(/(^|\s)\/\/.*$/, ''), code = line.replace(/"(?:[^"\\]|\\.)*"/g, '""');
      const said = /"((?:[^"\\]|\\.)*)"/.exec(line)?.[1];
      if (GearAsks.begins.test(code)) {
        act = /^\s*Action\b/.test(code) ? said : undefined;
      }
      const needing = /\bneeding ([a-z_]+(?: or [a-z_]+)*)(?:.*\bconsuming ([a-z_]+))?/.exec(code);
      const way = /^\s*Passage\b.*"" is ([a-z]+) /.exec(code)?.[1], change = /^\s*Change\b/.test(code);
      if (way && needing && !needing[1]!.includes(' or ') && !GearAsks.tales.test(file)) { this.only.add(needing[1]!); }
      for (const kind of needing && (way || change) ? needing[1]!.split(' or ') : []) {
        this.note(kind, { by: way ? 'way' : 'change', as: way ?? said, spent: needing![2] === kind, file });
      }
      for (const m of code.matchAll(/(not )?\bholding\((?:actor|party|\?\w+), ([a-z_]+)\)/g)) {
        if (!m[1]) { this.note(m[2]!, { by: 'act', ...act ? { as: act } : {}, spent: false, file }); }
      }
      for (const m of /\b(?:carries|ownedItem)\(/.test(code) ? code.matchAll(/\bitemKind\(\?\w+, ([a-z_]+)\)/g) : []) {
        this.note(m[1]!, { by: 'act', ...act ? { as: act } : {}, spent: false, file });
      }
      for (const m of code.matchAll(/\bSpend (?:\d+ )?([a-z_]+) from\b/g)) {
        this.note(m[1]!, { by: 'act', ...act ? { as: act } : {}, spent: true, file });
      }
    }
  }
  // The ways of the deep places' tables: {"kind": "crawl", …, "needs": ["climbing", "rope"]}.
  private ways(file: string, text: string) {
    for (const m of text.matchAll(/"kind": "([a-z]+)"[^{}]*"needs": \[([^\]]*)\]/g)) {
      for (const k of m[2]!.matchAll(/"([a-z_]+)"/g)) { this.note(k[1]!, { by: 'way', as: m[1]!, spent: false, file }); }
    }
  }
  // Whether some way of the country's wants this and will take nothing else (needing rope): a ladder is no rope there.
  alone(kind: string): boolean { return this.only.has(kind); }
  // The tries that want this in hand, each by its act's own words less the thing's ("Pry at {target} with the bar").
  tries(means: string): GearTry[] {
    const text = this.rules.get('probing.kyr') ?? '';
    return [...text.matchAll(/needs\((\w+), (\w+)\)/g)].filter(m => m[2] === means).flatMap(([, verb]) => {
      const acts = text.split(/(?=^ {2}Action )/m).filter(a => a.startsWith('  Action '));
      const act = acts.find(a => a.includes(`suits(target, ${verb})`)), label = /"([^"]+)"/.exec(act ?? '')?.[1];
      return act && label ? [{ verb: verb!, once: act.includes(`not tried(target, ${verb})`),
        light: act.includes('not benighted(actor)'),
        does: label.replace(/ with the \w+$/, '').replace(/\{\w+\}/g, 'a thing') }] : [];
    });
  }
  // How much longer a meal lasts for a pot carried, in hours, as the day's meal says (needs.kyr).
  get cooked(): number {
    const watches = /servesAs\(\?k, cooking\).*Increase nextMeal\(\?g\) by (\d+)/.exec(this.rules.get('needs.kyr') ?? '')?.[1];
    return Number(watches ?? 0) / 6;
  }
}
