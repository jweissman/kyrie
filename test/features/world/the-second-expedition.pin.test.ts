import { describe, expect, it } from 'bun:test';
import { TwoExpeditions } from '../../support/two-expeditions';
import { Wounded } from '../../support/wounded';

// Feature pins: see test/features/choice/consequence.pin.test.ts. World › The second expedition (the owner's focus
// strike, 29 November, late night: "make the second expedition categorically different from the first";
// data/generation/town/notice.kyrt's return groups). The reference life on s0 (TwoExpeditions): a warrior's first job
// off the tally-board, down under the stones and out; met at the board by name and by what the world records of the
// trip; told who is overdue below the portal stone; given one of two things the Company stands, the other closed; down
// again by the way chalked on the board in one act, to a different problem (a delver to get up and bring out past the
// dead, a fight for the one who took a hand, no fight for the blessed); and back with a deed, coin and a man who owes
// the company his life. A gold-follower plays it, and at every turn the trust contracts hold (MarkTruth, TrustCensus:
// no mark without its witness, no gold without its aim, no reward unmarked). About a minute each, CI's suite.
const P = TwoExpeditions.P;
describe('World › The second expedition', () => {
  // A literal table, so that the feature file's names are read without running the spec (haystack).
  it.each([["the Company's hand", "hand"], ["the blessing", "bless"]] as const)(
    'meets the first return by name and deed, and sends the company down again to a new problem, with %s', async (_, choice) => {
      const w = await TwoExpeditions.start({ follow: true, census: true });
      await w.first();
      await w.back(choice);
      // Someone in town remembers the first expedition, by name and by deed, read from the world (whoever held the
      // first level's gate, dead).
      expect(w.told.hail).toContain(`Wenna, who put down ${w.name('ud_barrow_back_stone_dwellers')},`);
      expect(w.told.hail).toMatch(/Your way down to the back-stone is chalked on the tally-board/);
      expect(w.told.hail).toMatch(/party went down the stair behind the portal stone three days ago and is not up/);
      // Two preparations, one stood: the other closed.
      expect(w.told.stands).toMatch(/One of two/);
      expect(w.holds(P('kit'), 'party')).toBe(true);
      expect(w.holds(P('blessed'), 'party')).toBe(choice === 'bless');
      // The dead at the stair's foot worn down first: on the SRD's blows (OR-11018) they put down a company that comes
      // straight back with Thea at four of fifteen, and this is of the trip they are met on, not of that fight's odds.
      Wounded.at(w.campaign, P('ud_halls_stair_foot_dwellers'), 3);
      // Nor of who else goes about the two levels: the savage of a level come on the company by its own draw
      // (sites.kyrt's wanders; the beetles at the back-stone, wraiths on the dead), so those are laid low before it.
      const others = Object.keys(w.campaign.readout.inhabitants).filter(g => w.holds('able', g)
        && /_ud_(barrow|halls)_.*_dwellers$/.test(g) && g !== P('ud_halls_stair_foot_dwellers'));
      for (const band of others) { Wounded.at(w.campaign, band, 0); }
      // The second descent: the way walked chalked on the board, gone down in one act; far fewer routine presses.
      await w.second(choice);
      expect(w.count('two')).toBeLessThan(w.count('one') / 2);
      // A different problem, changed by the choice: a fight for the hand with whoever is at the stair's foot (they come
      // at the company, or let it by and are fought for the delver), none for the blessed.
      expect(w.steps.filter(x => x.trip === 'two' && x.kind === 'fight').length).toBe(choice === 'hand' ? 1 : 0);
      expect(w.told.foot).toMatch(choice === 'bless' ? /turn from the ash on your brow/ : /come at you|are here|The fight is won/);
      // Back with something durable: the delver up, the deed recorded, and owing the company his life.
      expect(w.holds(P('saved'), 'party')).toBe(true);
      expect(w.n('standingWith', P('overdue'), 'party')).toBe(6);
      expect(w.told.owed).toMatch(/I go down with you, for nothing/);
      expect([w.breaches, w.path.breaches]).toEqual([[], []]);
      expect(w.path.judged).toBeGreaterThan(0);
    }, 600000);
  it('leads by gold that explains itself on the board\'s own second trip: the search where the stick lies, the next job asked', async () => {
    const w = await TwoExpeditions.start({ follow: true, census: true });
    await w.first(); await w.back('main'); await w.next();
    // At the back-stone the stick is searched for there, not the way on past the portal stone (the gold had gone to
    // its counterweight).
    const at = w.steps.findLast(x => x.trip === 'two' && /^(Down to|To) the back-stone/.test(x.label));
    expect(at?.gold).toContain('Search here');
    expect([w.breaches, w.path.breaches]).toEqual([[], []]);
    expect(w.path.judged).toBeGreaterThan(0);
  }, 600000);
});
