import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { CampaignLint } from '../../src/cli/campaign-lint';

// A fact read only by a guard is read (OR-1842): when two rules split on it became one rule with If, the write-only
// advice had taken the guard for nothing and told the fact as a thread not taken up (the Margravine's cracked letter,
// the Patient Star's felt-clad). A rule's guard and an act's are read as its condition is.
const yard = `Place yard "the yard" is room at 0, 0 outdoors. Company party "You" of 1 at yard.
  Entity lamp: entity "the lamp". Relation cracked(entity). Relation lit(entity). Relation mended(entity).
  Action crack(actor: group) "Crack the lamp" { Requires at(actor, yard). On success { Assert cracked(lamp). } }
  Action light(actor: group) "Light the lamp" { Requires at(actor, yard) and not lit(lamp). On success { Assert lit(lamp). } }
  Rule burns when lit(lamp) { Retract lit(lamp). If cracked(lamp), Assert mended(lamp). }
  Observe mended_told at yard when mended(lamp) "The lamp is whole.".`;
describe('the write-only advice', () => {
  it('counts what a guard reads as read', async () => {
    const l = new CampaignLint('tiny', (await Tiny.start(yard, { horizon: [] })).session);
    l.writeOnly();
    expect(l.findings.map(f => f.message)).toEqual([]);
  });
});
