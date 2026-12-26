import { describe, expect, it } from 'bun:test';
import { Journey } from '../src/session/journey';
import type { BundleSource } from '../src/campaign/bundle-source';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { City, Q, campaign } from './support/quittance';

// The Scuttled Barge (doc/adventures/quittance/quests/barge.md (archived: docs-prune-2026-12-28)): the Prudent
// Margaret, a calm owner, an adjuster who
// has been paid, two salvor crews, a girl in a cellar; and the bell's hatch, the Reach's way down.
const person = (name: string, classId: string) => ({ name, raceId: 'human', classId });
const plain = {};
// A company with a tongue, a book and a pair of light fingers.
const smooth = { party: [person('Lys', 'bard'), person('Orrin', 'mage'), person('Pip', 'thief')] };

const start = (seed: string, party: object = plain, way: string[] = City.honest) =>
  City.start(seed, party).then(async j => { await j.play(...way); return j; });
const has = (j: Journey, relation: string, ...args: string[]) => City.has(j, relation, ...args);
// What other authors' rewards would put in the company's hands (a forged writ, the Teague combination): until their
// files land, a stand-in for the Forger's file (q_forger.kyr is a stub) offers them in a pocket action, and nothing
// else changes.
const pocket = `Module quittance "Quittance" {
  Description "A stand-in for the rewards of other adventures.".
  Item test_writ "a writ of the Lamprey & River, not quite" is forged_writ at nowhere.
  Action test_pocket_writ(actor: group) "Pocket a writ" { Requires able(actor) and company(actor). Time 0. On success { Give test_writ to actor. } }
  Action test_pocket_combination(actor: group) "Recall the combination" { Requires able(actor) and company(actor). Time 0. On success { Assert teagueCombination(actor). } }
}`;
const standIn: BundleSource = { resolve: (r, f) => NodeBundleSource.shared.resolve(r, f),
  read: p => /q_forger\.kyr$/.test(p) ? NodeBundleSource.shared.read(p).then(real => real.replace(/\}\s*$/, pocket.replace(/^Module[^\n]*\n/, '').replace(/^\s*Description[^\n]*\n/m, ''))) : NodeBundleSource.shared.read(p) };
const startWith = (seed: string, party: object = plain) =>
  Journey.start(campaign, seed, { source: standIn, ...party })
    .then(async j => { await j.play(...City.honest); return j; });
// A way that is open, not one the page only shows shut ("... — look at the bell's hatch").
const goes = (j: Journey, label: string) => j.choices().some(c => c.label === label);

describe('The Scuttled Barge: caught in Skell\'s yard', () => {
  const caught = ['>quittance__skell_yard', '=21:00', 'Slip into Skell'];

  it('caught, and shown the licence: premises named in a claim are open to its adjuster', async () => {
    const j = await City.start('a', smooth).then(async g => { await g.play(...City.slip); return g; });
    await j.play(...caught);
    expect(j.offers('Show Skell')).toBe(true);
    await j.play('Show Skell');
    expect(j.holds('tolerates', Q('bg_sons'), 'party')).toBe(true);
    expect(j.offers('Attack')).toBe(false);
  }, 240000);

  it('caught, and shown the licence, and not believed: it says adjuster, and it does not say at night', async () => {
    const j = await City.start('c', smooth).then(async g => { await g.play(...City.slip); return g; });
    await j.play(...caught, 'Show Skell');
    expect(j.holds('tolerates', Q('bg_sons'), 'party')).toBe(false);
    expect(j.offers('Show Skell')).toBe(false);
    expect(j.offers('Pay Skell')).toBe(true);
  }, 240000);
});

describe('The Scuttled Barge: the bell\'s hatch', () => {
  const hatch = ['>quittance__cradle'];
  it('shut, to a company with nothing: no way down', async () => {
    const j = await start('hatch');
    await j.play(...hatch);
    expect(City.page(j)).toContain('dogged shut');
    expect(goes(j, 'To the foot of the diving shaft')).toBe(false);
  }, 120000);

  it('Dree\'s leave: out-bargained, the Captain\'s chit has the hatch dogged back, and the way down is bad air for twenty minutes', async () => {
    const j = await start('c', { party: [person('Lys', 'bard'), person('Orrin', 'mage'), person('Bran', 'warrior')] });
    await j.play('>quittance__salvor_yard', 'Examine', '>quittance__dree_room', 'Bargain Captain Dree down', ...hatch);
    expect(j.offers('Show the bellman Captain Dree')).toBe(true);
    await j.play('Show the bellman Captain Dree');
    expect(City.state(j, 'bg_hatch', 'open')).toBe(true);
    const before = j.minutes();
    await j.play('risk the bell.s hatch');
    expect(j.at('party')).toBe(Q('bell_foot'));
    expect(j.minutes() - before).toBeGreaterThanOrEqual(20);
    // The first of them down breathes the shaft for the rest, the one who bears it best (OR-11675): it hurts, once, and
    // the shaft is aired.
    expect(City.page(j)).toMatch(/Bran takes \d+ physical damage/);
    expect(City.state(j, 'bg_hatch', 'aired')).toBe(true);
    await j.play('^To the diving-bell cradle$', 'To the foot of the diving shaft');
    expect(j.at('party')).toBe(Q('bell_foot'));
    expect(City.page(j)).not.toMatch(/\btakes?\b/);
    // The way is open both ways: the hatch is not wrecked.
    expect(goes(j, 'To the diving-bell cradle')).toBe(true);
  }, 240000);

  it('the Teague combination: six dials, and the plate comes up on its hinge', async () => {
    const j = await startWith('hatch');
    await j.play('Recall the combination');
    await j.play(...hatch, 'Set the six dials');
    expect(City.state(j, 'bg_hatch', 'open')).toBe(true);
  }, 120000);

  it('a writ of the Lamprey, not quite: the bellman takes it in his hat, and the hatch is opened or the Lamprey told', async () => {
    const j = await startWith('hatch', smooth);
    await j.play(...hatch);
    expect(j.offers('Show the bellman a writ')).toBe(false);
    await j.play('Pocket a writ');
    expect(j.offers('Show the bellman a writ')).toBe(true);
    expect(j.offers('Show the bellman a writ')).toBe(true);
    await j.play('Show the bellman a writ');
    expect(City.state(j, 'bg_hatch', 'open') || has(j, 'bg_writ_caught', 'party')).toBe(true);
  }, 120000);

  it('force: three hours of chain, and the bell is wrecked; the shaft is shut behind, the diving is over, the Captain has been slighted', async () => {
    const j = await start('a', { party: [person('Bran', 'warrior'), { name: 'Bor', raceId: 'dwarf', classId: 'warrior' }, person('Pip', 'thief')] });
    await j.play(...hatch);
    expect(j.offers('Break the hatch with the bell')).toBe(true);
    const before = j.minutes();
    await j.play('Break the hatch with the bell');
    expect(j.at('party')).toBe(Q('bell_foot'));
    expect(j.minutes() - before).toBeGreaterThanOrEqual(180);
    expect(City.state(j, 'bg_hatch', 'wrecked')).toBe(true);
    expect(has(j, 'bg_bell_wrecked', 'party')).toBe(true);
    expect(has(j, 'bg_slighted_dree', 'party')).toBe(true);
    // One way: nothing leads back up the shaft.
    expect(goes(j, 'To the diving-bell cradle')).toBe(false);
    expect(City.page(j)).toContain('choked');
  }, 240000);

  it('a wrecked bell is no bell: the long way round, up the Exchange stair, the cradle has nothing to dive with', async () => {
    const j = await start('a', { party: [person('Bran', 'warrior'), { name: 'Bor', raceId: 'dwarf', classId: 'warrior' }, person('Pip', 'thief')] });
    await j.play(...hatch, 'Break the hatch with the bell');
    await j.play('>quittance__cellar_foot', '?— (unlock|work|put your)', '>quittance__cradle');
    expect(City.pages(j)).toContain('chain parted');
    await j.play('=day 2 17:00');
    expect(j.at('party')).toBe(Q('cradle'));
    expect(j.offers('Crank the diving-bell')).toBe(false);
    expect(j.offers('Pay the lightermen six coin')).toBe(false);
    expect(goes(j, 'To the foot of the diving shaft')).toBe(false);
  }, 300000);
});

