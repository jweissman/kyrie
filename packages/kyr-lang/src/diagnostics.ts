import { SceneMap } from './scene-map';

// Where a load error is in the author's files, and what else has the name it is about. Kyr's errors name an entity
// or a call; this finds the line that declares or uses it in the module's own files, and, for a name that collides,
// the line in the shared rules that already has it ("marsh" is a terrain kind in data/rules/core.kyr).
export interface SourceFile { path: string; text: string }

export class Diagnostics {
  static readonly declares = 'Place|Item|Thing|Person|Entity|Passage|Hazard|Discovery|Company|Topic|Rule|Event|Action'
    + '|Observe|Objective|Relation|Measure|Query|Kind|State|Source|Change';
  static explain(error: unknown, authored: SourceFile[], shared: SourceFile[]): Error {
    const message = error instanceof Error ? error.message : String(error);
    if (/^\S+:\d+: /.test(message)) { return error instanceof Error ? error : new Error(message); }
    const names = this.names(message);
    // The call it is wrong in, where the files write it as it is said; else the name alone, which had put a guard's
    // `at(ann, site)` at the first line of another file that says "site" (OR-11863), and told its author that a rule's
    // parameter has the name, which is no trouble to a name that is only used.
    // So a call no one declares, and whatever a refusal begins by naming: both had been refused with no place at all
    // once the module was installed (OR-1843).
    const call = /^(?:Invalid argument \w+ in|Unknown function or arity:) (\w+\([^()]*\))/.exec(message)?.[1];
    const here = (call && this.line(authored, new RegExp(this.escape(call).replaceAll(', ', ',\\s*'))))
      || [...names, ...this.about(message)].map(n => this.locate(authored, n)).find(Boolean);
    const also = names.flatMap(n => [this.collide(shared, n, !call), this.twice(authored, n)])
      .filter((x): x is string => !!x);
    // A name that collides is seldom the only one: every other is said with it, so that one load finds them all.
    const others = names.length ? this.clashes(authored, shared).filter(c => !names.some(n => c.startsWith(`'${n}'`))) : [];
    return new Error([`${here ? `${here}: ` : ''}${message}`, ...new Set([...also, ...others])].join('\n  '));
  }
  // A parse error in one file, said with that file's path, and in the words of what was being written: not every
  // keyword of the language after a stop that ended a declaration too soon (Quittance's 20 and A05: `Observe … "…".
  // teaches x.` was told the thirty declarations that could come next).
  static parse(error: unknown, path: string): Error {
    const message = this.said(error instanceof Error ? error.message : String(error));
    const at = /Line (\d+), col (\d+)(: )?/.exec(message);
    const file = this.short(path), bare = at?.[3] ? message.replace(at[0], '') : message;
    return new Error(at ? `${file}:${at[1]}:${at[2]}: ${bare}` : `${file}: ${message}`);
  }
  private static said(message: string): string {
    const pointed = /^> *\d+ \| (.*)$/m.exec(message)?.[1], col = Number(/col (\d+)/.exec(message)?.[1] ?? 0);
    const expected = /^Expected (.*)$/m.exec(message)?.[1] ?? '';
    if (!pointed || !col) { return message; }
    const kind = /^\s*([A-Z]\w+)/.exec(pointed)?.[1] ?? 'declaration', next = /^\w+/.exec(pointed.slice(col - 1))?.[0];
    const instead = (expected.match(/"[A-Z]\w+"/g) ?? []).length >= 8
      ? next && /^[a-z]/.test(next) ? `the ${kind} ended at the stop before "${next}": "${next}" goes before its final "."`
        : `the ${kind} is finished; a new declaration (Place, Person, Rule, …) or "}" comes next`
      : kind === 'Rule' && expected === '"{"' ? 'a Rule ends with its changes in braces, "{ }" if it only says something'
        : kind === 'Action' && expected.includes('"{"') && /^(?:once|at|with|before|for)$/.test(next ?? '') ? this.actionHead
          : undefined;
    if (!instead) { return message; }
    const line = expected.length > 60 ? `${instead.charAt(0).toUpperCase()}${instead.slice(1)}`
      : `Expected ${expected}: ${instead}`;
    return message.replace(/^Expected .*$/m, line);
  }
  // `Action … with broker at comet` was refused with no word of the order (Tethys's favour, papercut 1).
  private static readonly actionHead = 'an Action says its parts in one order: its words, `once`, `at` its place, '
    + '`with` or `before` whom, `for` its price, then "{"';
  // The names an error is about: "Duplicate entity a, b", "Parameter shadows entity x", "Invalid argument x in …",
  // "Text names unknown entity {x}", "Unknown predicate x".
  private static names(message: string): string[] {
    const patterns = [/Duplicate (?:entity|observation) ([\w, ]+)/, /Parameter shadows entity (\w+)/,
      /Invalid argument (\w+) in/,
      /unknown entity \{(\w+)\}/, /Unknown predicate (\w+)/];
    for (const p of patterns) {
      const m = p.exec(message);
      if (m) { return m[1]!.split(/,\s*/).map(n => n.trim()).filter(Boolean); }
    }
    return [];
  }
  // What a refusal begins by naming: "Rule word_old teaches …", "seen is noticed by …".
  private static about(message: string): string[] {
    const m = new RegExp(`^(?:(?:${this.declares}|Observation) )?(\\w+)(?: is| teaches| speaks| cannot|:) `).exec(message);
    return m ? [m[1]!] : [];
  }
  // Where the author declares a name, or else first uses it.
  private static locate(files: SourceFile[], name: string): string | undefined {
    return this.line(files, new RegExp(`\\b(${this.declares})\\s+${this.escape(name)}\\b`))
      ?? this.line(files, new RegExp(`\\b${this.escape(name)}\\b`));
  }
  // What the shared rules already call by the name: an entity they declare, or a parameter of one of their rules.
  private static collide(shared: SourceFile[], name: string, given = true): string | undefined {
    const declared = this.line(shared, new RegExp(`\\b(${this.declares})\\s+${this.escape(name)}\\b`));
    if (declared) { return `'${name}' is already declared by the shared rules at ${declared}; choose another name`; }
    const parameter = given && this.line(shared, new RegExp(`[(,]\\s*${this.escape(name)}:\\s*\\w+`));
    return parameter ? `'${name}' is a parameter of a shared rule at ${parameter}; choose another name` : undefined;
  }
  // Every name in the author's files that collides (Thrume F3 renamed five, one load at a time; the Road's F16, F21,
  // F22; The Patient Star's 35): two things of one name, a state named as a thing is, two observations of one id, a
  // thing or state named as the shared rules name something. Several things' states may share a name.
  static clashes(authored: SourceFile[], shared: SourceFile[]): string[] {
    const declared = new Map<string, { kind: string; at: string }[]>();
    for (const f of authored) {
      f.text.split('\n').forEach((l, i) => {
        if (/^\s*\/\//.test(l)) { return; }
        for (const m of l.matchAll(new RegExp(`(?:^|[{.]\\s)\\s*(${this.named})\\s+(\\w+)`, 'g'))) {
          declared.set(m[2]!, [...declared.get(m[2]!) ?? [], { kind: m[1]!, at: `${this.short(f.path)}:${i + 1}` }]);
        }
      });
    }
    return [...declared].flatMap(([name, all]) => {
      const things = all.filter(d => !['State', 'Observe'].includes(d.kind)), states = all.filter(d => d.kind === 'State');
      const seen = all.filter(d => d.kind === 'Observe'), twice = [...things, ...states.slice(0, 1)];
      return [
        ...twice.length > 1 && things.length ? [`'${name}' names two things, at ${twice.map(d => d.at).join(' and ')}; give one of them another name`] : [],
        ...seen.length > 1 ? [`'${name}' is two observations, at ${seen.map(d => d.at).join(' and ')}; give one another id`] : [],
        ...(things.length || states.length) ? [this.collide(shared, name)].filter((x): x is string => !!x) : []];
    });
  }
  private static readonly named = 'Place|Item|Thing|Person|Entity|Passage|Hazard|Discovery|Company|State|Observe';
  // A name the author gave to two things (a place and a state both called 'yard').
  private static twice(authored: SourceFile[], name: string): string | undefined {
    const pattern = new RegExp(`\\b(${this.declares})\\s+${this.escape(name)}\\b`);
    const all = authored.flatMap(f => f.text.split('\n').map((l, i) => pattern.test(l) && !/^\s*\/\//.test(l)
      ? `${this.short(f.path)}:${i + 1}` : '').filter(Boolean));
    return all.length < 2 ? undefined
      : `'${name}' names two things, at ${all.join(' and ')}; give one of them another name`;
  }
  private static line(files: SourceFile[], pattern: RegExp): string | undefined {
    for (const f of files) {
      const i = f.text.split('\n').findIndex(l => pattern.test(l) && !/^\s*\/\//.test(l));
      // A script's text is the Kyr it lowered to: said at the script's own line (a manner misspelt had been said at
      // its second, whoever's it was: OR-12862).
      if (i >= 0) { return `${this.short(f.path)}:${SceneMap.at(f.text, i + 1)?.line ?? i + 1}`; }
    }
    return undefined;
  }
  // A path as the author would write it, from the repository's root.
  static short(path: string): string {
    const root = typeof process !== 'undefined' ? `${process.cwd()}/` : '';
    return root && path.startsWith(root) ? path.slice(root.length) : path;
  }
  private static escape(name: string): string { return name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
}
