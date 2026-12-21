import { Consequence, type Module, type Operator } from 'kyr-lang';
import { ClaimLint } from './claim-lint';

// The consequence census (OR-2352; the fiction review of 29 November, review-2026-11-29-fiction.md: "a claimed
// consequence has a write"). Each act of the player's in a country is read for what its words claim it changes now, in
// the present tense and in the narrator's voice (or in an "I will" given to what the company asks): something handed
// over, a way opened, a skill learned, a promise made, someone won over, someone killed or set free. Told things (the
// past, rumour, myth, what someone says of others) claim nothing and are not counted. Each claim is then classed by
// what the act writes, the review's levels read from the module:
//   shared:  a write of the claim's own kind in the shared vocabulary (quantity, at, willing, promiseMade, state…) or
//            the rules' own resolution of it, which any independently authored situation can read (level 3);
//   local:   a write of the adventure's own that something besides the act reads (a rule, another act, an aim), or a
//            shared write of another kind: real here, not what the claim says to the rest of the world (level 2);
//   private: only a flag of its own that nothing else reads, the talk's bookkeeping, or a relation its schema keeps
//            private (level 1);
//   opaque:  resolved by the rules (endow, acquire…) where the census cannot see what is written;
//   absent:  words alone (level 0).
// A diagnostic: test/consequence-census holds its counts over the reference country as a ratchet, and a new absent
// fails at once. The reference loop's acts (the first settlement's, and the opening's) are listed first.
export type Kind = 'custody' | 'passage' | 'capability' | 'promise' | 'bond' | 'harm' | 'freeing';
export type Class = 'shared' | 'local' | 'private' | 'opaque' | 'absent';
export interface Counted { id: string; kinds: Kind[]; class: Class; loop: boolean }
export class ConsequenceCensus {
  static readonly classes: readonly Class[] = ['shared', 'local', 'private', 'opaque', 'absent'];
  // What the narrator says happens now, by kind (quoted words removed first: they are someone's talk).
  static readonly said: Partial<Record<Kind, RegExp>> = {
    custody: new RegExp(String.raw`\b(hands?|gives?|passes|presses|slides|tosses|counts out|pays?) (you|it|over|him|her`
      + String.raw`|them|the company|\{)(?! (back|the Look|a look)\b)|\b(comes?|goes) (back|out) with (a|the) (purse|coin|bag)`
      + String.raw`|\bis yours\b|\byou (take|pocket|pick up|lift out|carry off|keep)\b`),
    passage: new RegExp(String.raw`\b(door|gate|grate|grille|hatch|trapdoor|lid|seal|bars?|shutters?|slab|stone|way)`
      + String.raw`( \w+)? (swings? (open|back|wide)|opens|gives? way|comes? away|falls? in|is open)\b|\b(unlocks?|unbars?|prises?`
      + String.raw` open|breaks? (open|through|down)|forces? (it|the \w+) open)\b|\bopens? the (door|gate|grate|hatch|trapdoor|lid`
      + String.raw`|way|lock|chest|tomb|cell|seal)\b`),
    promise: /\b(agrees? to|promises?|swears? to|gives? (you )?(his|her|their) word)\b/,
    bond: new RegExp(String.raw`\b(joins (you|the company)|falls in (with|beside) you|comes with you|takes you on`
      + String.raw`|signs on|is one of (you|the company))\b`),
    harm: /\b(kills?|slays?|dies|is dead|falls dead|drowns)\b/,
    freeing: /\b(frees?|sets? (him|her|it|them) free|lets? (him|her|it|them) go|releases?|unties?)\b/,
  };
  // What an act's label claims of itself, by kind.
  static readonly named: Partial<Record<Kind, RegExp>> = {
    custody: new RegExp(String.raw`^(Give|Hand|Sell|Buy|Pay|Trade|Steal|Return|Bring|Take(?! (him|her|them|it) to\b)`
      + String.raw`(?!.*\bby the\b)) (?!.*\b(the Look|a look|look|back)\b)`),
    passage: /^(Open|Unlock|Break|Force|Pry|Prise|Shoulder|Unbar|Clear) /,
    bond: /^(Recruit|Hire|Take on) |^Ask .+ to (join|come with) /,
    harm: /^(Kill|Slay|Execute) /,
    freeing: /^(Free|Release|Untie|Let .+ go)\b/,
  };
  // The shared vocabulary each kind is written in: a write of one of these is what the claim says to the world.
  static readonly writes: Record<Kind, ReadonlySet<string>> = {
    custody: new Set(['quantity', 'at', 'handed', 'gifts', 'usesUp', 'pays', 'onTheHouse', 'price', 'carried', 'holds']),
    passage: new Set(['state', 'intact', 'unlit', 'inside', 'at', 'open', 'locked', 'blocked', 'connected']),
    capability: new Set(['knows', 'learned', 'proficient', 'learnedFrom', 'canTrain', 'established', 'teaches']),
    promise: new Set(['promiseMade', 'willing', 'hire', 'following', 'engaged_in', 'keepsRoom', 'onTheHouse']),
    bond: new Set(['willing', 'following', 'hire', 'standingWith', 'tolerates', 'grateful', 'honored', 'memberOf',
      'refusesService', 'peaceable', 'deedsFor', 'rankIn']),
    harm: new Set(['state', 'peaceable', 'hp', 'dead', 'assails', 'intact']),
    freeing: new Set(['at', 'state', 'captive', 'bound', 'willing', 'following', 'peaceable']),
  };
  // The talk's own bookkeeping, written by every topic: no consequence of what it claims.
  private static readonly bookkeeping = new Set(['addressed', 'toldBy', 'toldMatter', 'confided', 'hushed', 'asks',
    'strikes', 'acquainted', 'receipt']);
  // Every act of the player's in the module that claims a change now, with its class.
  static census(module: Module): Counted[] {
    const withoutTopicMemory = module.actions.map(a => ({ ...a,
      success: a.success.filter(c => c.call.name !== 'acquainted'),
      failure: a.failure.filter(c => c.call.name !== 'acquainted') }));
    const claimed = { ...module, actions: withoutTopicMemory };
    const inert = new Set([...Consequence.census(claimed, 'adventure'), ...Consequence.census(claimed, 'region')]
      .map(x => x.id));
    const ids = new Set(module.actions.map(a => a.id)), kept = new Set([...module.relations, ...module.measures]
      .filter(r => r.private).map(r => r.name));
    return module.actions.filter(a => this.authored(a.id) && !a.movement && !a.searchPlace && !this.again(a.id, ids))
      .flatMap(a => {
      const kinds = this.claims(a);
      if (!kinds.length) { return []; }
      return [{ id: a.id, kinds, class: this.classed(a, kinds, { inert, kept }), loop: this.loop(a.id) }];
    });
  }
  // Counts by class, and by kind and class: the ratchet's shape.
  static counts(rows: readonly Counted[]): Record<Class, number> & { byKind: Record<string, number> } {
    const out = Object.fromEntries(this.classes.map(c => [c, 0])) as Record<Class, number>, byKind: Record<string,
      number> = {};
    for (const r of rows) {
      out[r.class]++;
      for (const k of r.kinds) { byKind[`${k} ${r.class}`] = (byKind[`${k} ${r.class}`] ?? 0) + 1; }
    }
    return { ...out, byKind: Object.fromEntries(Object.entries(byKind).sort(([a], [b]) => a.localeCompare(b))) };
  }
  // What an act claims it changes now, by kind.
  static claims(a: Operator): Kind[] {
    const words = [a.report, ...(a.told ?? []).filter(t => !t.failed).map(t => t.text)]
      .filter((t): t is string => !!t);
    const narrated = words.map(w => this.unquoted(w)).join(' ');
    const kinds = (Object.keys(this.writes) as Kind[]).filter(k => !!this.said[k]?.test(narrated)
      || !!this.named[k]?.test(a.name));
    if (this.lesson(a)) { kinds.push('capability'); }
    if (ClaimLint.request.test(a.name) && words.some(w => ClaimLint.future.test(w)) && !kinds.includes('promise')) {
      kinds.push('promise');
    }
    return kinds.sort();
  }
  // The kinds an act's words claim that nothing it writes is of (the scene script's seams, OR-5631): told, not done.
  static unwritten(a: Operator): Kind[] {
    const writes = [...a.success, ...a.failure].map(c => this.base(c.call.name));
    return this.claims(a).filter(k => !writes.some(w => this.writes[k].has(w)));
  }
  // What would write a kind, said for an author: the shared vocabulary's words for it.
  static writing(k: Kind): string { return `${k}: ${[...this.writes[k]].slice(0, 4).join(', ')}…`; }
  // The narrator's words: what is in quotes is someone's talk (single quotes only where they open and close a saying).
  static unquoted(text: string): string {
    return text.replace(/(^|[\s(—])['‘][^]*?(?:[.,!?;:—…]['’]|['’]$)/g, '$1').replace(/["“][^"”]*["”]/g, '');
  }
  private static lesson(a: Operator): boolean {
    return ClaimLint.lesson.test(a.name) && !ClaimLint.question.test(a.name) && !/^Ask .+ about\b/.test(a.name);
  }
  // read: the acts nothing reads (inert), and the relations the module's schemas keep private (Signature.private: the
  // latches the language lowers, tried_ among them, and an author's own bookkeeping).
  private static classed(a: Operator, kinds: readonly Kind[],
    read: { inert: ReadonlySet<string>; kept: ReadonlySet<string> }): Class {
    const { inert, kept } = read;
    const writes = [...a.success, ...a.failure].map(c => this.base(c.call.name));
    const ruled = !!a.resolve && a.resolve.name !== 'check';
    if (kinds.every(k => writes.some(w => this.writes[k].has(w)))) { return 'shared'; }
    if (ruled) { return 'opaque'; }
    const real = [...a.success, ...a.failure].filter(c => !kept.has(c.call.name)).map(c => this.base(c.call.name))
      .filter(w => !this.bookkeeping.has(w));
    if (real.length && (!inert.has(a.id) || real.some(w => !this.own(a, w)))) { return 'local'; }
    return writes.length ? 'private' : 'absent';
  }
  // A write of the act's own module (its namespace), not the shared rules'.
  private static own(a: Operator, written: string): boolean {
    return [...a.success, ...a.failure].some(c => this.base(c.call.name) === written && c.call.name.includes('__'));
  }
  // A topic asked again answers in other words what it answered once: the census reads the first.
  private static again(id: string, ids: ReadonlySet<string>): boolean {
    return id.endsWith('_again') && ids.has(id.slice(0, -'_again'.length));
  }
  // An authored act, an adventure's or a drawn country's (never the shared rules').
  private static authored(id: string): boolean { return id.includes('__'); }
  // The reference loop's: the first settlement's acts (Oakhythe's, s1) and the opening's.
  private static loop(id: string): boolean { return /^region__s1_|^(origin|arrival)__/.test(id); }
  private static base(name: string): string { return name.includes('__') ? name.slice(name.lastIndexOf('__') + 2) : name; }
}
