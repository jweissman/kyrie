import { describe, expect, it } from 'bun:test';
import { MercyCommands } from 'kyr-lang';
import { MercyCensus } from '../../scripts/mercy-census';

// The command language, Mercy's first spike (OR-2157;
// packages/kyr-lang/doc/design/direction-2026-11-28-two-kyrs.md (archived: docs-prune-2026-12-28)): a
// command any client sends is a Mercy expression (Mercy.ohm, on World Kyr), read as a value with parts and printed back
// as it was sent. Each shape the clients send, read into its parts; every act the warrior's golden walk and the cold
// plays' kept lines sent, read and printed back unchanged (what the engine offers along the walk: test/mercy-census).
describe('a command as Mercy reads it', () => {
  it('reads each shape the clients send into its parts', () => {
    const name = (n: string) => ({ kind: 'name' as const, name: n });
    expect(MercyCommands.read('take_item(origin__stick,region__member_party_1)')).toEqual({ within: [],
      step: { kind: 'act', verb: 'take_item', args: ['origin__stick', 'region__member_party_1'] } });
    expect(MercyCommands.read('focus:talk:pans__ianto').step).toEqual({ kind: 'lens', lens: 'focus',
      of: { kind: 'lens', lens: 'talk', of: name('pans__ianto') } });
    expect(MercyCommands.read('adit__bait#look').step).toEqual({ kind: 'facet', of: 'adit__bait', facet: 'look' });
    expect(MercyCommands.read('drove__owain/0:Talk/0:Ask Owain how many head came down')).toEqual({
      step: name('drove__owain'), within: [{ kind: 'row', index: '0', label: 'Talk' },
        { kind: 'row', index: '0', label: 'Ask Owain how many head came down' }] });
    expect(MercyCommands.read('ability:cleave/region__s1_u_shamblers_person_2').within).toEqual([
      { kind: 'at', step: name('region__s1_u_shamblers_person_2') }]);
    expect(MercyCommands.read('focus:page:1').step).toEqual({ kind: 'lens', lens: 'focus',
      of: { kind: 'lens', lens: 'page', of: name('1') } });
    expect(MercyCommands.read('wait')).toEqual({ step: name('wait'), within: [] });
  });
  it('refuses what is no command, saying so', () => {
    for (const text of ['', 'take_item(a,', ' wait', 'a b']) {
      expect(() => MercyCommands.read(text)).toThrow(/^Not a Mercy command: /);
    }
  });
  it('reads every act the golden walk and the cold plays sent, and prints it back unchanged', () => {
    const sent = MercyCensus.sent();
    expect(sent.length).toBeGreaterThan(700);
    expect(MercyCensus.unread(sent)).toEqual([]);
  });
});
