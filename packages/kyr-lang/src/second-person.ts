// The one who plays, in a telling (DR-383, OR-10936; the owner, 28 December: "I want to semantically structure almost
// all non-dialogical output and put it through a normalizer so the protag is always 'you'"). Whoever words a sentence
// knows by id who stands in each of its places. Where that is the one who plays, it puts the mark there and no name,
// and the sentence is worded here, once, as it is said to them: "you" where they act, the verb with it, "your" for
// what is theirs, "yourself" for what they do to themselves. A name is never looked for in words already written, so
// anyone else of that name, and whatever is said in quotation marks, stand as they are.
export class SecondPerson {
  // Stands in a sentence for the one who plays, and for a pronoun of theirs; never drawn (worded takes them all out).
  static readonly mark = '\uE0F0';
  static readonly their = '\uE0F1';
  static called(name: string, you: boolean): string { return you ? this.mark : name; }
  static whose(name: string): string { return name === this.mark ? this.their : 'their'; }
  // Who a line was made of, as it is said apart from its sentence: "you", or their name.
  static who(name: string): string { return name === this.mark ? 'you' : name; }
  // An authored sentence of one person ("{target} grows to twice their size."), said of them: its pronouns are theirs.
  static of(template: string, slot: string, name: string): string {
    if (name !== this.mark) { return template.replaceAll(slot, name); }
    const said = template.replace(/\b(they|them|their|theirs|themselves)\b/g, (_, p: string) => this.pronouns[p]!)
      .replace(/\byou (is|has|was)\b/g, (_, v: string) => `you ${this.irregular[v]!}`);
    return this.worded(said.replaceAll(slot, this.mark), true);
  }
  private static readonly pronouns: Record<string, string> = { they: 'you', them: 'you', their: 'your', theirs: 'yours',
    themselves: 'yourself' };
  // authored: the words are an author's, whose places are not filled yet, so every verb joined to theirs is said of
  // them too ("fills {vessel} and tests its wick"). In a sentence the engine has filled only the verbs it joins itself
  // are (joined), or a thing's name would be read as one ("takes rope and arrows").
  static worded(text: string, authored = false): string {
    if (!text.includes(this.mark) && !text.includes(this.their)) { return text; }
    return text.split(this.stops).map(s => this.sentence(s, authored)).join('');
  }
  // Whether a place in a text stands within what someone says, in quotation marks.
  static spoken(text: string, at: number): boolean {
    return [...text.matchAll(this.quoted)].some(m => at >= m.index && at < m.index + m[0].length);
  }
  private static readonly quoted = /(?<![\w.,!?])['‘“"](?=\S)[\s\S]*?[.,!?—…:;]['’”"](?!\w)/g;
  private static readonly stops = /(?<=[.!?]['’”"]?\s)/;
  private static sentence(text: string, authored: boolean): string {
    const parts = text.split(this.mark), out = [parts[0]!];
    let acts = false;
    parts.slice(1).forEach((after, i) => {
      const verb = this.placed.test(parts[i]!) ? undefined : this.acting(after, authored);
      if (/^['’]s\b/.test(after)) { out.push('your', after.slice(2)); return; }
      out.push(verb !== undefined || !acts ? 'you' : 'yourself', verb ?? after);
      acts ||= verb !== undefined || (!i && !parts[0]!.trim());
    });
    return out.join('').replaceAll(this.their, 'your').replace(/^(\s*)you/, (_, space: string) => `${space}You`);
  }
  // A word before them that makes them what the sentence is about no longer: "The curse on {target} lifts."
  private static readonly placed = new RegExp(`\\b(${['on', 'upon', 'of', 'to', 'at', 'in', 'into', 'from', 'for', 'with',
    'by', 'over', 'under', 'beneath', 'round', 'around', 'about', 'before', 'behind', 'beside', 'against', 'through',
    'between', 'past', 'off', 'near', 'after'].join('|')}) $`);
  // What follows the one who acts, its verb said of "you", and each verb joined to it while they are still who acts;
  // nothing where no verb follows.
  private static acting(after: string, authored: boolean): string | undefined {
    const m = /^( (?:\w+ly |still |no longer )?)([a-z]+)\b/.exec(after), verb = m && this.verb(m[2]!);
    if (!m || !verb) { return undefined; }
    const rest = after.slice(m[0].length), until = this.another.exec(rest)?.index ?? rest.length;
    return m[1]! + verb + rest.slice(0, until).replace(this.joining, (all, joined: string, word: string) => {
      const v = this.verb(word);
      return v && (authored || this.joined.has(v)) ? joined + v : all;
    }) + rest.slice(until);
  }
  // Where someone else is who acts from there on ("until {lesson} comes easily", ", and it falls"); a she-bear shot at
  // is none ("You shoot at the she-bear and misses": OR-12512).
  private static readonly another = /\b(it|he|she|they|who|which|that|until|as|while|before)\b(?!-)/;
  private static readonly joining = /((?:,? and|,? or|,? then|,)(?: then)?(?: \w+ly| still| no longer)? )([a-z]+)\b/g;
  private static readonly joined = new Set(['miss', 'yield', 'do']);
  private static readonly irregular: Record<string, string> = { is: 'are', has: 'have', does: 'do', goes: 'go',
    was: 'were', lies: 'lie', dies: 'die', ties: 'tie' };
  private static readonly none = new Set(['as', 'its', 'this', 'his', 'us', 'yes', 'towards', 'besides', 'always']);
  // The other way: authored words that say "you" of whoever stands for the company, said of the one who does it by
  // name, where the one who plays does not ("{Actor} gets up against you" beside a player lying senseless: OR-12803).
  // What is said in quotation marks stands as it is.
  static other(text: string, name: string): string {
    return text.replace(/\b(you|your|yours|yourself)\b( [a-z]+)?/gi, (all, word: string, next: string | undefined,
      at: number) => {
      if (this.spoken(text, at)) { return all; }
      const before = text.slice(0, at), whose = Object.hasOwn(this.others, word.toLowerCase()), rest = next ?? '';
      if (/\b(neither|both|each|one|two) of $/i.test(before)) { return `them${rest}`; }
      const said = whose ? this.others[word.toLowerCase()]!.replace('{name}', name) : name;
      const acts = !whose && !!next && (/^ (are|have|were)$/.test(next)
        || this.subject.test(before) && !this.settled.test(next));
      const head = /(^|[.!?]['’”"]? )$/.test(before) ? said.charAt(0).toUpperCase() + said.slice(1) : said;
      return `${head}${acts ? ` ${this.third(next.trim())}` : rest}`;
    }).replace(new RegExp(`^(${name} [^.!?]*? and )(hold|lift)\\b`),
      (_, led: string, verb: string) => led + this.third(verb));
  }
  private static readonly others: Record<string, string> = { your: '{name}’s', yours: '{name}’s', yourself: 'themselves' };
  private static readonly subject = new RegExp(`(^|[.!?,;:]['’”"]? |\\b(${['when', 'as', 'if', 'until', 'before', 'after',
    'that', 'what', 'while', 'where', 'than', 'since', 'and', 'or', 'little', 'much'].join('|')}) )$`, 'i');
  // Said the same of anyone: a verb in the past, one that helps another, and what is no verb.
  private static readonly settled = new RegExp(`^ (${['had', 'did', 'came', 'said', 'can', 'will', 'would', 'could', 'might',
    'must', 'may', 'shall', 'should', 'went', 'took', 'ran', 'and', 'or', 'on', 'in', 'to', 'the', 'a', 'over', 'up',
    'down', 'from', 'with', 'by', 'at', 'as', '\\w+ed'].join('|')})$`);
  // A verb as it is said of one other than you: "ask" is "asks", "carry" "carries".
  static third(verb: string): string {
    const odd = Object.entries(this.irregular).find(([, v]) => v === verb)?.[0];
    return odd ?? (/[^aeiou]y$/.test(verb) ? `${verb.slice(0, -1)}ies` : /(s|sh|ch|x|z|o)$/.test(verb) ? `${verb}es` : `${verb}s`);
  }
  // A verb said of one other than you, as it is said of you; nothing where the word is no such verb.
  static verb(word: string): string | undefined {
    if (this.none.has(word) || /ss$/.test(word)) { return undefined; }
    return this.irregular[word] ?? (/ies$/.test(word) ? word.replace(/ies$/, 'y')
      : /(sh|ch|ss|x|zz|o)es$/.test(word) ? word.slice(0, -2) : /\ws$/.test(word) ? word.slice(0, -1) : undefined);
  }
}
