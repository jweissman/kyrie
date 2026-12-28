import type { Call, Change } from 'kyr-lang';
import type { CampaignSave } from './campaign-types';

// A save's facts written apart from it (KeptFacts): every name in them once (words), and each fact as its relation's
// name, how many it is of, and each of those, by their places among the words. The first `held` are the world's, in
// its order; after them, what the module first asserted that is so no longer.
export interface WrittenFacts { words: string[]; facts: number[]; held: number }

// The facts of a world made ahead, each written once (OR-13225). A save holds its world's facts, and its module's
// first facts beside them, nearly all of them the same: some 48,000 and 26,000 in the site's own countries, 8 MB of
// the 19 a start is, every name of every one written out. Read back, they were most of what was parsed, had each of
// their names looked up to be held once (SharedStrings), and were gone through again for each fact to be held once
// (CommittedWorld.holdOnce), all between Play and the first press answered. Written so, a fact read back is one, and
// every name in it one, as in the world it was written from. The save itself is what it was, in the same order.
export class KeptFacts {
  private readonly words = new Map<string, number>();
  private readonly places = new Map<string, number>();
  private readonly facts: number[] = [];
  // The save without its facts, and the facts; the save as it stands where one of them holds more than names. The save
  // given (a live one's) is not changed.
  static written(save: CampaignSave): { save: CampaignSave; facts?: WrittenFacts } {
    const { module, state } = save, { initial } = module, { world } = state;
    const asserted = initial.flatMap(c => this.asserts(c) ? [c.call] : []);
    if (![...world.relations, ...asserted].every(c => this.plain(c))) { return { save }; }
    const kept = new KeptFacts();
    for (const c of world.relations) { kept.put(c); }
    const held = kept.places.size, first = initial.map(c => this.asserts(c) ? kept.put(c.call) : c) as Change[];
    return { facts: { words: [...kept.words.keys()], facts: kept.facts, held }, save: { ...save,
      module: { ...module, initial: first }, state: { ...state, world: { ...world, relations: [] } } } };
  }
  // Where a fact is among those written, written now where it was not.
  private put(c: Call): number {
    const key = JSON.stringify([c.name, ...c.args]), had = this.places.get(key);
    if (had !== undefined) { return had; }
    this.facts.push(this.word(c.name), c.args.length);
    for (const a of c.args) { this.facts.push(this.word(a)); }
    this.places.set(key, this.places.size);
    return this.places.size - 1;
  }
  private word(name: string): number {
    const had = this.words.get(name);
    if (had !== undefined) { return had; }
    this.words.set(name, this.words.size);
    return this.words.size - 1;
  }
  // The save whole again, its facts put back where they were taken from (in place: it was read for this alone); as it
  // is, where none were.
  static read(save: CampaignSave, written?: WrittenFacts): CampaignSave {
    if (!written) { return save; }
    const { words, facts, held } = written, calls: Call[] = [];
    for (let i = 0; i < facts.length;) {
      const name = words[facts[i++]!]!, args: string[] = [];
      for (let n = facts[i++]!; n; n--) { args.push(words[facts[i++]!]!); }
      calls.push({ kind: 'call', name, args });
    }
    save.module.initial = (save.module.initial as (Change | number)[])
      .map(c => typeof c === 'number' ? { kind: 'assert', call: calls[c]! } : c);
    save.state.world.relations = calls.slice(0, held);
    return save;
  }
  // An assertion and no more (none with a condition of its own, nor one that makes who it is of).
  private static asserts(c: Change): c is Extract<Change, { kind: 'assert' }> {
    return Object.keys(c).join() === 'kind,call' && c.kind === 'assert';
  }
  private static plain(c: Call): boolean {
    return Object.keys(c).join() === 'kind,name,args' && c.args.every(a => typeof a === 'string');
  }
}
