import { expect, it } from 'bun:test';
import { ModuleParser, ModuleWriter, ObservationText, World } from 'kyr-lang';
import { ActionSchemas } from '../../src/campaign/action-schemas';

// A sized ware sold (OR-7365, found by the long soak: warrior and monk on s4). A composed kind keeps its variations
// after a slash (dagger/small, a small foe's), and the sell rule's Result names its price, "{dealerPays(form)}": the
// grounded text had spliced the bound kind into Kyr ("dealerPays(dagger/small)"), which threw "Invalid predicate" on
// every press of the offered Sell row. A reference's arguments are read as the values they are bound to.
const source = `Module counter "Counter" { Kind group. Kind item. Kind itemkind. Measure dealerPays(itemkind).
  Relation itemKind(item, itemkind).
  Entity party: group "You". Entity smith: group "Wyn". Entity blade: item "a small dagger".
  Action sell_ware(actor: group, ware: item, form: itemkind, buyer: group) "Sell {ware} to {buyer}" {
    Requires itemKind(ware, form).
    Result "{buyer} looks {ware} over and pays you {dealerPays(form)} coin for {form}.". }
  Goal false. }`;

it('says the price of a sized ware sold, its kind bound whatever its id', () => {
  const module = ModuleParser.parse(source);
  module.entities.push({ id: 'dagger/small', type: 'itemkind', name: 'a small dagger' });
  const world = new World(module).apply([{ kind: 'set', call: ModuleWriter.call('dealerPays', 'dagger/small'),
    value: ModuleWriter.number(1) }]);
  const sell = ActionSchemas.instance(module.actions[0]!,
    { actor: 'party', ware: 'blade', form: 'dagger/small', buyer: 'smith' }, ActionSchemas.labels(module));
  expect(sell.report).toBe('{smith} looks {blade} over and pays you {dealerPays(dagger/small)} coin for {dagger/small}.');
  expect(ObservationText.render(sell.report!, world))
    .toBe('Wyn looks a small dagger over and pays you 1 coin for a small dagger.');
  // What a reference names is read alike (the facets and the aims read a text's ids so).
  expect(ObservationText.references(sell.report!).map(c => c.args)).toEqual([['dagger/small']]);
  // An authored reference that is not a call is still the grammar's to refuse.
  expect(() => ObservationText.references('{dealerPays(form) and true}')).toThrow('requires a measure reference');
});
