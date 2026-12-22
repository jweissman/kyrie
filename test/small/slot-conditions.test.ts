import { describe, expect, it } from 'bun:test';
import { ModuleParser } from 'kyr-lang';
import { Content } from '../../src/content';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { Binder } from '../../src/world/compose/binder';
import { Composer } from '../../src/world/compose/composer';
import { Composition } from '../../src/world/compose/composition';
import { Kits, type SlotSpec } from '../../src/world/compose/kit';
import { Ledger } from '../../src/world/compose/ledger';
import { Trace } from '../../src/world/compose/trace';

// What a kit's slot asks holds of one set of things together (OR-10485): the world spike's keep asked that a stair's
// host stand on some level, and that some level be the ground's, each true of a different level, and joined storeys
// that do not adjoin. A tower of three storeys here, no country.
class Tower {
  static readonly rooms = [['hall', 'ground'], ['gallery', 'middle'], ['garret', 'top']];
  static ledger(): Ledger {
    const ledger = new Ledger(ModuleParser.parse(`Module tower "A tower" {
  Relation on(place, place). Relation above(place, place). Relation shut(place). Relation warm(place). Goal false.
}`));
    for (const [room, level] of this.rooms) { ledger.commit('on', [room!, level!], { by: 'the tower' }); }
    ledger.commit('above', ['middle', 'ground'], { by: 'the tower' });
    ledger.commit('above', ['top', 'middle'], { by: 'the tower' });
    return ledger;
  }
  static bind(slots: Record<string, SlotSpec>, ledger = this.ledger(), fixed: Record<string, string> = {}) {
    const trace = new Trace();
    return { found: new Binder(ledger, trace).bind(slots, { fixed, step: 'stair', seed: 's0' }), trace };
  }
  static failed(trace: Trace): Record<string, string | undefined> {
    return Object.fromEntries(trace.entries.flatMap(e => e.kind === 'candidate' ? [[e.candidate, e.failed]] : []));
  }
}
describe('what a slot asks, asked together', () => {
  it('joins a stair only to the storey its requirements are all true of, and says which ruled the others out', () => {
    const { found, trace } = Tower.bind({ host: { is: 'on(?host, ?level)', requires: ['above(?level, ?under)', 'on(hall, ?under)'] } });
    expect(found).toEqual({ bindings: { host: 'gallery' } });
    expect(Tower.failed(trace)).toEqual({ hall: 'above(?level, ?under)', gallery: undefined, garret: 'on(hall, ?under)' });
    // Each true of something, and never of one level: nothing will do.
    const none = Tower.bind({ host: { is: 'on(?host, ?level)',
      requires: ['above(?level, ground)', 'above(top, ?level)', 'above(?level, middle)'] } });
    expect(none.found).toEqual({ refused: 'nothing can be host: every candidate fails a requirement' });
    // A place its author fixes is asked the same.
    expect(Tower.bind({ host: { is: 'on(?host, ?level)', requires: ['above(?level, ?under)', 'on(hall, ?under)'] } },
      Tower.ledger(), { host: 'garret' }).found).toEqual({ refused: 'nothing can be host: the fixed garret does not meet the requirements' });
  });
  it('reads them in any order: a negation written first is of what a later one names', () => {
    const ledger = Tower.ledger();
    ledger.commit('shut', ['ground'], { by: 'the tower' });
    for (const requires of [['not shut(?under)', 'above(?level, ?under)'], ['above(?level, ?under)', 'not shut(?under)']]) {
      expect(Tower.bind({ host: { is: 'on(?host, ?level)', requires } }, ledger).found).toEqual({ bindings: { host: 'garret' } });
    }
  });
  it('prefers by the same things it requires', () => {
    const ledger = Tower.ledger();
    ledger.commit('warm', ['ground'], { by: 'the tower' });
    const { found, trace } = Tower.bind({ host: { is: 'on(?host, ?level)', requires: ['above(?level, ?under)'],
      prefers: [{ when: 'warm(?under)', weight: 3 }] } }, ledger);
    expect(found).toEqual({ bindings: { host: 'gallery' } });
    expect(trace.entries.flatMap(e => e.kind === 'candidate' && !e.failed ? [[e.candidate, e.score]] : []))
      .toEqual([['gallery', 3], ['garret', 0]]);
  });
  it('keeps a name that is no slot\'s to its slot, and refuses a kit that asks of a slot before it is bound', () => {
    // ?level is the middle for the one and the top for the next.
    expect(Tower.bind({ low: { is: 'on(?low, ?level)', requires: ['above(?level, ground)'] },
      high: { is: 'on(?high, ?level)', requires: ['above(?level, middle)'] } }).found)
      .toEqual({ bindings: { low: 'gallery', high: 'garret' } });
    expect(() => Tower.bind({ host: { is: 'on(?host, ?level)' }, level: { is: 'above(?level, ground)' } }))
      .toThrow('The slot host asks of ?level, which is bound after it');
  });
});
describe('the bounty kit where two bands rob one town', () => {
  // Read each by itself, "not bountyOn(?victim, ?raider)" had refused a town with any price set at all.
  it('prices each band once', async () => {
    const source = NodeBundleSource.shared, vocabulary = await Composition.vocabulary(Content.vocabulary(), source);
    const ledger = new Ledger(vocabulary);
    ledger.commit('company', ['party'], { by: 'the spec' });
    for (const band of ['hobs', 'outlaws']) {
      for (const [fact, ...args] of [['power', band], ['raids', band, 'green'], ['chief', band, `${band}_chief`],
        ['band', band, `${band}_men`], ['holds', band, `${band}_hold`]]) { ledger.commit(fact!, args, { by: 'the spec' }); }
    }
    const kit = await Kits.load(source, source.resolve('data/kits/bounty/kit.json'));
    for (const seed of ['a', 'b', 'c', 'd']) {
      const each = Ledger.restore(vocabulary, ledger.commitments);
      const composer = new Composer(each, { seed, source, context: {} });
      const priced = ['one', 'two', 'three'].map(id => composer.place(kit, { kit: 'bounty', id })?.bindings.power);
      expect([priced.slice(0, 2).sort(), priced[2]]).toEqual([['hobs', 'outlaws'], undefined]);
      expect(composer.trace.refusals()).toEqual(['bounty#three: nothing can be victim: every candidate fails a requirement']);
    }
  });
});
