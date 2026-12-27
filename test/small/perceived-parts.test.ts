import { afterEach, describe, expect, it } from 'bun:test';
import type { Predicate } from 'kyr-lang';
import { SingleModule } from '../../src/campaign/single-module';
import { Tiny } from '../support/tiny';
import { KeptParts } from '../../src/presentation/kept-parts';
import { PerceivedParts } from '../../src/presentation/perceived-parts';
import { PlayerView } from '../../src/presentation/player-view';
import { FeedbackSights } from '../../src/presentation/feedback-sights';
import { CharacterFacts } from '../../src/rules/character-facts';
import { PartyCapabilities } from '../../src/rules/party-capabilities';

// What the company perceives assembled part by part (OR-8596): what is sensed kept by where the company stands, what
// it carries and its members by their records, each by what it read of the world (KeptParts), the snapshot assembled
// fresh each revision; held by the oracle, every perception worked out whole beside its parts' assembly.
const yard = `
  Place yard "the yard" is room outdoors.
  Company party "You" of 1 at yard.
  Observe well at yard when true "A well stands in the middle of the yard.".
  Goal false.`;
afterEach(() => { PerceivedParts.oracle = false; KeptParts.told = undefined; });

describe('the perception in parts', () => {
  it('is the perception worked out whole, by the oracle, across acts', async () => {
    PerceivedParts.oracle = true;
    const t = await Tiny.start(yard, { horizon: [] }), c = t.campaign, was = PerceivedParts.compared.perceptions;
    PlayerView.observe(c);
    await t.perform('wait');
    await t.perform('wait');
    PlayerView.observe(c);
    expect(PerceivedParts.compared.perceptions).toBeGreaterThan(was);
    expect(PerceivedParts.compared.differed).toEqual([]);
  });
  it('recognises a sight added to an existing life when a new place joins', async () => {
    const t = await Tiny.start(yard, { horizon: [] }), c = t.campaign;
    const log = c.history;
    expect(PlayerView.observe(c).knowledge.some(k => k.placed)).toBe(false);
    const { source, campaign } = SingleModule.source(`
      Entity party: group "The company".
      Place hill "the hill" is room outdoors.
      Entity spire: fact "The spire stands to the east".
      Initially Assert established(spire). Initially Assert knows(party, spire).
      Observe east at hill view sight east near "the spire" when true "The spire stands to the east." teaches spire.
    `, { id: 'ridge', rules: ['core'] });
    await c.install({ id: 'ridge', bundle: source.resolve('module.json', campaign) }, source);
    expect(c.history).toBe(log);
    const sight = PlayerView.observe(c).knowledge.find(k => k.id === 'ridge__spire');
    expect(sight?.text).toContain('spire');
    expect(sight?.placed).toBe(true);
  });
  it('keeps the first document that teaches a fact, in declaration order', async () => {
    const t = await Tiny.start(`${yard}
      Entity ledger: item "the ledger". Entity warrant: item "the warrant".
      Entity debt: fact "The inn owes a crown.".
      Initially Assert established(debt). Initially Assert knows(party, debt). Initially Assert readIn(party, debt).
      Observe first at yard of ledger as reading when true "One crown outstanding." teaches debt.
      Observe second at yard of warrant as reading when true "A crown is due." teaches debt.
    `, { horizon: [] });
    const note = () => PlayerView.observe(t.campaign).knowledge.find(k => k.id === 't__debt');
    expect(note()).toMatchObject({ source: 'read', from: 'the ledger' });
    await t.perform('wait');
    expect(note()).toMatchObject({ source: 'read', from: 'the ledger' });
  });
  it('keeps the members and what they carry while their records stand, and reads the clock apart', async () => {
    const t = await Tiny.start(yard, { horizon: [] }), c = t.campaign, worked: string[] = [];
    const first = PlayerView.observe(c);
    expect(first.observations.map(o => o.text)).toContain('A well stands in the middle of the yard.');
    KeptParts.told = key => { worked.push(key.split('\u0000')[0]!); };
    await t.perform('wait');
    const again = PlayerView.observe(c);
    expect(again.elapsed).toBeGreaterThan(first.elapsed);
    expect(worked).not.toContain('members');
    expect(worked).not.toContain('sensed');
    expect([again.party, again.observations]).toEqual([first.party, first.observations]);
    expect(again.party).toBe(first.party);
    expect(again.observations).toBe(first.observations);
  });
  // "Your rites of the dead makes it out": every skill of the catalog's, as whoever brings it is told to (OR-12146).
  it('says whose skill made a sight out, of a skill told as one or as several', async () => {
    const t = await Tiny.start(yard, { horizon: [], party: [{ name: 'Wynn', raceId: 'human', classId: 'thief', level: 1 }] });
    const known = Object.keys(CharacterFacts.given.skills())
      .find(id => PartyCapabilities.has(t.campaign.catalog, id, [...t.campaign.readout.creatures]))!;
    const seen: Predicate = { kind: 'call', name: 'capable', args: ['party', known] };
    const said = Object.values(CharacterFacts.given.skills())
      .map(k => FeedbackSights.credit(t.campaign, seen, () => k)!);
    expect(said.filter(l => l.includes(' make it out')).sort())
      .toEqual(['Your rites of the dead make it out.']);
    expect(said).toEqual(expect.arrayContaining(['Your mathematics makes it out.', 'Your reading the dead makes it out.']));
  });
});
