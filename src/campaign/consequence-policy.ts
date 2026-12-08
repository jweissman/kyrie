import { ActConsequences, type ActConsequence } from './act-consequences';

// How each change an act committed is told (the relevance policy of the critical path review of 9 December: committed
// event, typed consequences, relevance, narration): every change in an event's record (CampaignEvent.changes, "+ fact"
// and "- fact") is one of
// - told: the engine tells it, after the act's own words (an ActConsequence told: ToldConsequences);
// - covered: a line tells it already (the authored rule that wrote it, a fall, a fight's end, the place come to,
//   "learns", a condition's words, a note in the journal);
// - merged: told within another (a thing's place gone as it is taken, a shelf one fewer as it is bought);
// - deferred: told by the focused page it opens (an occasion engaged, the tricks of a hand of cards);
// - silent: bookkeeping, of the clock, the dice, the rules' own reckoning, or the world elsewhere.
// A kernel relation has its class here; a module's own (namespaced, "drove__paid") is the authored rule's, covered by
// its words. A relation of neither is unclassified, which the census counts (scripts/continuity-census.ts): a new
// kernel fact arrives with how it is told.
export type ChangeClass = 'told' | 'covered' | 'merged' | 'deferred' | 'silent';
const silent = ['canTrain', 'relieves', 'untilTurn', 'dice', 'watch', 'untilDark', 'untilMorning', 'untilLight', 'hour',
  'nightCount', 'day', 'dayDice', 'season', 'lastSlept', 'lingered', 'treatable', 'needsCare', 'carried', 'brings',
  'capable', 'stale', 'changedBy', 'patience', 'recovered', 'tried', 'unopened', 'nextMeal', 'swappable', 'canCast',
  'price', 'goodsPrice', 'itemKind', 'thanksPriced', 'thanksPricedItem', 'withheld', 'objected', 'searched', 'stage',
  'stageDue', 'tolerates', 'peaceable', 'addressed', 'acquainted', 'greeted', 'been', 'tookWay', 'stoodAt',
  'arrivedAt', 'toldMatter', 'toldBy', 'warned', 'dark', 'unlit', 'persona', 'keeps', 'able', 'awake'] as const;
const covered = ['knows', 'learned', 'weary', 'fallen', 'dead', 'yields', 'yielded', 'routed', 'willing', 'grateful',
  'achieved', 'keyholder', 'hire'] as const;
const merged = ['forSale', 'shelf', 'travelsWith'] as const;
const deferred = ['engaged_in', 'tricksHers'] as const;
export class ConsequencePolicy {
  static readonly kernel: Readonly<Record<string, ChangeClass>> = Object.fromEntries([
    ...silent.map(n => [n, 'silent'] as const), ...covered.map(n => [n, 'covered'] as const),
    ...merged.map(n => [n, 'merged'] as const), ...deferred.map(n => [n, 'deferred'] as const)]);
  // A change's relation and arguments, from its line ("+ ownedItem(lamp, wenna)", "- quantity(party, gold) = 3").
  static read(line: string): { name: string; args: string[] } {
    const call = line.slice(2).split(' = ')[0]!, open = call.indexOf('(');
    const name = open < 0 ? call : call.slice(0, open), inner = open < 0 ? '' : call.slice(open + 1, call.lastIndexOf(')'));
    return { name, args: inner ? inner.split(', ') : [] };
  }
  // The class of one change of an act, by its consequences (what the act did to the company); undefined, unclassified.
  static classify(line: string, consequences: readonly ActConsequence[], company: string): ChangeClass | undefined {
    const { name, args } = this.read(line);
    const told = this.told(name, args, consequences, company);
    if (told) { return told; }
    return Object.hasOwn(this.kernel, name) ? this.kernel[name] : name.includes('__') ? 'covered' : undefined;
  }
  // Each class, and the changes unclassified, of an event's record.
  static tally(lines: readonly string[], consequences: readonly ActConsequence[],
    company: string): { classes: Map<ChangeClass, number>; unclassified: string[] } {
    const classes = new Map<ChangeClass, number>(), unclassified: string[] = [];
    for (const line of lines) {
      const c = this.classify(line, consequences, company);
      if (c) { classes.set(c, (classes.get(c) ?? 0) + 1); } else { unclassified.push(line); }
    }
    return { classes, unclassified };
  }
  // The relations the engine tells, as the act's consequences say: a thing, a count, someone, a way, the company's
  // place; of the company's, told (or covered, or merged into a thing taken); of the world elsewhere, silent.
  private static told(name: string, args: string[], consequences: readonly ActConsequence[],
    company: string): ChangeClass | undefined {
    const things = consequences.filter(ActConsequences.thing);
    switch (name) {
      case 'ownedItem': return things.some(c => c.item === args[0]) ? 'told' : 'silent';
      case 'quantity': return consequences.some(c => ActConsequences.held(c) && c.of === args[1]) ? 'told' : 'silent';
      case 'memberOf': return consequences.some(c => (c.kind === 'joined' || c.kind === 'parted') && c.who === args[0])
        ? 'told' : 'silent';
      case 'state': return consequences.some(c => c.kind === 'opened') ? 'told' : 'covered';
      case 'at': return args[0] === company ? 'covered' : things.some(c => c.item === args[0]) ? 'merged' : 'silent';
      default: return undefined;
    }
  }
}
