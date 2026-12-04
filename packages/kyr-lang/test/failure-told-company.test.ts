import { describe, expect, it } from 'bun:test';
import { ActionParts, ModuleParser, ModuleWriter, World } from 'kyr-lang';

// A failure is told as it is with whoever is there (cold play 5, CL-39's 11): with Gesk hauling on the bars beside
// her, the sea-gate's failure still said "It wants more weight than yours", true of no one alone and no longer advice.
// Iscoed's sea-gate, its two failures alone (OR-7494: the language's own, where a whole drawn country had told it).
const m = ModuleParser.parse(`Module gate "the sea-gate" {
  Kind person. Kind group. Kind place.
  Relation memberOf(person, group).
  Entity gatehouse: place "the gatehouse". Entity party: group "You".
  Entity wenna: person "Wenna". Entity gesk: person "Gesk".
  Initially Assert memberOf(wenna, party).
  Action wind_gate(actor: group, site: place) "Set the pawl in its socket and wind the sea-gate shut" {
    Requires true.
    Result "Something enormous seats itself in stone.".
    Otherwise "The drum will not come round, though every one of you is on the bars. It wants more weight than you have between you, or a fresh try." when count(memberOf(?m, party)) > 1.
    Otherwise "The drum will not come round. It wants more weight than yours, or a fresh try.".
  }
  Goal true.
}`);
describe('the sea-gate that will not come round', () => {
  it('is one pair of arms failing alone, and every back on the bars with a company', () => {
    const one = new World(m).apply(m.initial), wind = m.actions.find(a => a.id === 'wind_gate')!;
    expect(one.relatedTo('memberOf', 'party').length).toBe(1);
    expect(ActionParts.told(wind, false, one)).toContain('It wants more weight than yours');
    // A hand taken on (Gesk, in cold play 5) is one more of the company.
    const two = one.apply([{ kind: 'assert', call: ModuleWriter.call('memberOf', 'gesk', 'party') }]);
    const said = ActionParts.told(wind, false, two)!;
    expect(said).toContain('more weight than you have between you');
    expect(said).not.toContain('than yours');
  });
});
