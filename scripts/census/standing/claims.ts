import type { Entity, Module } from 'kyr-lang';

// What a line says is so of someone or something now (standing-words.ts): the entity named as the one a verb of the
// present is said of ("Kell sits on it", "The grate is bolted", "'…,' says Wenna"), never one only mentioned, and
// never a thing of theirs ("Kell's nose"). Named by its whole name, by a person's given name, or by the last word of
// a thing's name where nothing else of the module is called so ("the grate", the pit grate); or by the reference
// ({storekeeper}) the words were written with.
export class Claims {
  // Words cut or lettered somewhere (THE STONE KEEPS THEM) are the writing's, not the line's.
  private static readonly cut = /(?:\b[A-Z]{2,}\b[ ,.]*){2,}/g;
  // What a place is made of, or full of, is not the one thing of the module called so.
  private static readonly stuff = new Set(['stone', 'water', 'wood', 'iron', 'dust', 'earth', 'fire', 'light', 'way',
    'salt', 'mud', 'slime']);
  static readonly titles = new Set(['captain', 'mother', 'father', 'old', 'goodwife', 'widow', 'master', 'sir', 'dame',
    'brother', 'sister', 'lord', 'lady', 'the', 'a', 'an', 'aunt', 'uncle']);
  // Verbs of standing: where something is, how it is, what it goes on doing. Any other present verb ("Kell descends")
  // is of the moment, which its own condition is about.
  static readonly verb = '(?:is|are|stands?|sits?|lies|lie|hangs?|waits?|runs?|leans?|holds?|sleeps?|watch(?:es)?|'
    + '(?:has|have)(?! (?:been|gone|\\w+ed)\\b)|blocks?|bars?|shuts?|closes?|leads?|burns?|guards?|rests?|squats?|crouch(?:es)?|still)';
  private static readonly now = new RegExp(`^(?:, [^,.;!?]{2,60},)?(?: (?:still|all|both|now|only))* ${Claims.verb}\\b(?!')`);
  private static readonly short = new RegExp('^\'s (?:still |all )?(?:in|on|at|up|down|under|behind|there|here|asleep|alone|'
    + 'bolted|barred|shut|open|locked|bound|roped|chained|tied|gone|dead)\\b');
  private static readonly under = new RegExp('\\b(?:of|like|than|if|when|until|till|before|way|from|with|for|to|no|in|on|at|by|'
    + 'under|over|behind|beside|into|onto|through|across|along|against|between|above|below|inside|near|round|around) '
    + '(?:(?:the|a|an|his|her|their|its|your) )?$');
  // By each way of naming it, what is named: the one entity it can be.
  private readonly by = new Map<string, string>();
  private readonly first = new Map<string, [string, string][]>();
  private readonly own = new Map<string, Set<string>>();
  private readonly items: Set<string>;
  // By the last word of a thing's name alone: only where it is, or is put, does that word mean it.
  private readonly heads = new Map<string, string>();
  constructor(module: Module, changed: ReadonlySet<string>, private readonly places: (id: string) => Set<string>) {
    this.items = new Set(module.entities.filter(e => e.type === 'item').map(e => e.id));
    const named = new Map<string, Set<string>>();
    for (const e of module.entities.filter(x => Claims.thinglike(x))) {
      for (const w of Claims.names(e)) { Claims.name(named, w, e.id); }
      if (e.type !== 'group' && Claims.names(e)[1]) { this.heads.set(Claims.names(e)[1]!, e.id); }
      // A family's name is no one of theirs alone.
      const family = Claims.plain(e.name.split(',')[0]!).split(' ').at(-1)!;
      if (e.type === 'group' && !Claims.names(e).includes(family)) { Claims.name(named, family, `a family's: ${e.id}`); }
      this.own.set(e.id, new Set(Claims.plain(e.name).split(' ')));
    }
    for (const [word, ids] of named) {
      const id = [...ids][0]!;
      if (ids.size === 1 && changed.has(id)) { this.by.set(word, id); }
    }
    for (const id of changed) { this.by.set(`{${id.toLowerCase()}}`, id); }
  }
  private static name(named: Map<string, Set<string>>, word: string, id: string): void {
    named.set(word, (named.get(word) ?? new Set()).add(id));
  }
  // The installation a world holds an id under (oubliette__miller): one module's words name its own.
  static home(id: string): string { return id.includes('__') ? id.slice(0, id.indexOf('__')) : ''; }
  static thinglike(e: Entity): boolean {
    return ['group', 'thing', 'item', 'scenery', 'passage', 'place', 'feature'].includes(e.type);
  }
  static plain(text: string): string { return text.toLowerCase().replace(/[‘’]/g, '\'').replace(/(\w)-(?=\w)/g, '$1 '); }
  static names(e: Entity): string[] {
    const own = e.name.split(',')[0]!, person = e.type === 'group' && /^(?:[A-Z]|\{)/.test(own) && !/^The /.test(own);
    const words = this.plain(own).split(' ').filter(Boolean);
    while (words.length > 1 && this.titles.has(words[0]!)) { words.shift(); }
    const whole = words.join(' ');
    if (whole.length < 3 || this.stuff.has(whole)) { return []; }
    const given = words[0]!;
    if (person) {
      return given.length > 2 && !given.includes('\'') && !this.stuff.has(given) ? [...new Set([whole, given])] : [whole];
    }
    // A word a value is written onto ("the hungry dead{deadman}": the dead, or a dead man) is that word.
    const head = whole.split(/ (?:of|in|on|at|to|under|with|from|by|for|up|down|that|who) /)[0]!.split(' ').at(-1)!
      .replace(/(?<=\w)\{\w+\}$/, '');
    return [...new Set([whole, ...head.length > 2 && !head.includes('{') && !this.stuff.has(head) ? [head] : []])];
  }
  // Each entity a line says something of now, with the sentence it says it in. said: whether the one a quotation is
  // given to is claimed present by it (a place's own line; a talk's speaker is there already).
  of(text: string, said: boolean, at: { place?: string; id: string }): Map<string, string> {
    const out = new Map<string, string>();
    for (const sentence of text.split(/(?<=[.!?]['’]?)\s+/)) {
      const plain = Claims.plain(sentence.replace(Claims.cut, ''));
      for (const [word, id] of this.among(plain)) {
        const head = this.heads.get(word) === id;
        if (Claims.home(id) !== Claims.home(at.id) || (head && !this.around(id, at.place))) { continue; }
        const own = this.own.get(id) ?? new Set<string>();
        if (!out.has(id) && Claims.claims(plain, word, { said, head, own })) { out.set(id, sentence); }
      }
    }
    return out;
  }
  // The names a sentence may hold, by the word each begins with.
  private among(plain: string): [string, string][] {
    if (!this.first.size) {
      for (const [word, id] of this.by) {
        const f = Claims.begins(word)[0] ?? word;
        this.first.set(f, [...this.first.get(f) ?? [], [word, id]]);
      }
    }
    return [...new Set(Claims.begins(plain))].flatMap(w => this.first.get(w) ?? []);
  }
  private static begins(text: string): string[] { return text.match(/[\p{L}\d_]+/gu) ?? []; }
  // Whether something the module puts somewhere is ever there; one it puts nowhere (a grate, which its way presents)
  // is anywhere, but for an item, which someone carries.
  private around(id: string, place?: string): boolean {
    const where = this.places(id);
    return where.size ? !place || where.has(place) : !this.items.has(id);
  }
  private static claims(plain: string, word: string, at: { said: boolean; head: boolean; own: Set<string> }): boolean {
    for (let i = plain.indexOf(word); i >= 0; i = plain.indexOf(word, i + 1)) {
      const before = plain.slice(0, i), after = plain.slice(i + word.length);
      if (/[\w{]$/.test(before) || /^[\w}]/.test(after)) { continue; }
      // Under something else's name ("the head of the rope hangs", "like the chain"), it is not what is spoken of.
      if (this.under.test(before)) { continue; }
      // A thing by a word of its name, told apart by another ("the rusted bar" of a grate), is another thing; and "a
      // key" is any, but of what is itself called so ("a horn lantern").
      const [, kind, more = ''] = /(?:^|[^\w'])(the|an?|my|our|your|his|her|their|its|\w+'s) ((?:\w+ )*)$/.exec(before) ?? [];
      if (at.head && !kind) { continue; }
      const another = more.split(' ').some(w => w && !at.own.has(w)) || (/^an?$/.test(kind ?? '') && !at.own.has(kind!));
      if (another && !word.includes('{')) { continue; }
      if (this.now.test(after) || this.short.test(after) || (at.said && /\bsays $/.test(before))) { return true; }
    }
    return false;
  }
}
