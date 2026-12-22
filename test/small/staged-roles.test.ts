import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { OverlayBundleSource } from '../../src/campaign/overlay-bundle-source';

// What a situation's role may be (OR-10450): a condition its staging binds as it binds a name, a role left to the
// situation's own default, someone its strings can speak of by their pronoun and their calling, and never a name of
// the shared rules', which is refused where the role is declared. Proved on the kernel, with a caller at a door laid
// over the library: his coming is a condition of his host's, whom he comes for and where he waits may be left out.
class Caller {
  static readonly situation = `Module caller "A caller" {
  Entity party: group "You".
  Place door "the door" is room.
  Entity guest: group "the guest".
  Entity sought: group "whoever is in".
  Query due() means at(party, door).
  Relation answered(group).
  Entity knock: fact "{Calling guest} has {their guest} hand up to knock.".
  Observe knocking at door as sign when due() and not answered(party) "{knock}".
  Topic ask_guest with guest "Ask {calling guest} who {they guest} came for" when due() and not answered(actor) once {
    Says "'For {sought},' says {guest}, {calling guest}, and takes off {their guest} hat.".
    On discuss { Assert answered(actor). }
  }
  Goal false.
}`;
  static readonly manifest = { version: 1, source: 'situation.kyr', rules: ['core'], globals: ['party'],
    imports: ['party', 'door', 'guest', 'sought', 'due'], optional: ['sought', 'due'], at: 'door',
    roles: { party: { type: 'group' }, door: { type: 'place' }, guest: { type: 'group' }, sought: { type: 'group' },
      due: { type: 'query' } } };
  static library(situation = this.situation, manifest: object = this.manifest): OverlayBundleSource {
    return new OverlayBundleSource(NodeBundleSource.shared, {
      'data/situations/caller/module.json': JSON.stringify(manifest), 'data/situations/caller/situation.kyr': situation });
  }
  static town(bindings: string): string {
    return `Module t "A house" {
  Place hall "the hall" is room at 0, 0.
  Place yard "the yard" is room at 1, 0 outdoors.
  Passage out "the back door" is path between hall and yard taking 5 minutes.
  Company party "You" of 1 at hall.
  Person hobb "Ezra Hobb" at hall { Role "a carter". Peaceable. Pronouns he. }
  Person nell "Nell Rook" at yard { Role "a dairymaid". Peaceable. Pronouns she. }
  Relation sentFor(group). Relation rung().
  Query sent() means sentFor(hobb). Query sentWho(who: group) means sentFor(who).
  Action send "Send for the carter" at hall { Requires not sentFor(hobb). On success { Assert sentFor(hobb). } Result "Sent.". }
  Stage call "a caller at the house" of caller at hall {
    ${bindings}
  }
}`;
  }
  static start(bindings: string, base = this.library()): Promise<Tiny> {
    return Tiny.start(this.town(bindings), { horizon: [], base });
  }
  static refused(bindings: string, base = this.library()): Promise<string> {
    return this.start(bindings, base).then(() => 'loaded', (e: Error) => e.message);
  }
}

describe('a situation\'s role', () => {
  it('is bound to a condition, which holds and lapses as its host has it', async () => {
    const t = await Caller.start('guest bound to hobb. due bound to sentFor(hobb) and at(party, hall).');
    expect(t.journey.offers('Ask a carter')).toBe(false);
    await t.play('Send for the carter');
    expect(t.journey.offers('Ask a carter')).toBe(true);
    expect(t.world.test({ kind: 'call', name: 't__call_due', args: [] })).toBe(true);
    await t.play('To the yard');
    expect(t.world.test({ kind: 'call', name: 't__call_due', args: [] })).toBe(false);
  }, 10000);
  it('is bound to a Query\'s name as to the condition it means', async () => {
    const t = await Caller.start('guest bound to hobb. due bound to sent.');
    expect(t.journey.offers('Ask a carter')).toBe(false);
    await t.play('Send for the carter');
    expect(t.journey.offers('Ask a carter')).toBe(true);
  }, 10000);
  it('takes the situation\'s own default where it is left unbound', async () => {
    const t = await Caller.start('guest bound to hobb.');
    await t.play('Ask a carter');
    expect(t.journey.latest).toContain('For whoever is in');
    const bound = await Caller.start('guest bound to hobb. sought bound to nell.');
    await bound.play('Ask a carter');
    expect(bound.journey.latest).toContain('For Nell Rook');
  }, 10000);
  it('is spoken of by the pronoun and the calling of whoever it is bound to', async () => {
    const he = await Caller.start('guest bound to hobb.');
    expect(he.journey.seen()).toContain('A carter has his hand up to knock.');
    await he.play('Ask a carter who he came for');
    expect(he.journey.latest).toContain('says Ezra Hobb, a carter, and takes off his hat.');
    const she = await Caller.start('guest bound to nell. due bound to at(party, yard).');
    await she.play('To the yard', 'Ask a dairymaid who she came for');
    expect(she.journey.latest).toContain('says Nell Rook, a dairymaid, and takes off her hat.');
  }, 10000);
  it('refuses at the staging\'s line a condition where it wants a name, a name where it wants a condition', async () => {
    expect(await Caller.refused('guest bound to sent() and rung().'))
      .toMatch(/site\.kyr:11: Stage call binds guest to a condition, where guest is a group/);
    expect(await Caller.refused('guest bound to hobb. due bound to rung.'))
      .toMatch(/:11: Stage call binds due to rung, a relation, where due is a query/);
    expect(await Caller.refused('guest bound to hobb. due bound to sentWho.'))
      .toMatch(/:11: Stage call binds due to sentWho, which is asked of who: say of whom, due bound to sentWho\(…\)/);
    expect(await Caller.refused('sought bound to nell.'))
      .toMatch(/:11: Stage call leaves caller's role guest unbound/);
    // What the condition itself says wrong is said where it says it.
    expect(await Caller.refused('guest bound to hobb.\n    due bound to sentFor(nobody).'))
      .toMatch(/site\.kyr:13: Invalid argument nobody in sentFor\(nobody\)/);
  }, 10000);
  it('is refused at its own line where it is named as the shared rules\' own, or asks of someone', async () => {
    const settled = Caller.library(
      Caller.situation.replace('Relation answered', 'Relation settled(group). Relation answered'),
      { ...Caller.manifest, imports: [...Caller.manifest.imports, 'settled'],
        roles: { ...Caller.manifest.roles, settled: { type: 'relation' } } });
    expect(await Caller.refused('guest bound to hobb. settled bound to sentFor.', settled)).toMatch(
      /caller\/situation\.kyr:7: The role settled is named as the shared rules' own relation: a role needs a name/);
    const asked = Caller.library(Caller.situation.replace('Query due()', 'Query due(who: group)')
      .replaceAll('due() and', 'due(party) and'));
    expect(await Caller.refused('guest bound to hobb.', asked))
      .toMatch(/situation\.kyr:6: The role due is a query, a condition asked of nothing: declare it Query due\(\)/);
  }, 10000);
});
