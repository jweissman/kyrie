import { describe, expect, it } from 'bun:test';
import { Likeness } from '../../src/paintings/likeness';
import { PresentationResources } from '../../src/ports/presentation-resources';
import type { Tiny } from '../support/tiny';
import { MillAlone } from '../support/mill-alone';

// Captain Morrow, someone to talk to and not a gate (the owner, 28 December; DR-390): a light under his floor brings
// him to the grate by act 3, where he asks who holds it, and makes his offer; what is said to him is kept.
const captain = 'oubliette__captain';
const rows = (t: Tiny) => t.campaign.offered().map(o => o.id.replace(/\(.*/, '').replace('oubliette__', ''))
  .filter(id => id.startsWith('captain_')).sort();
const paid = (t: Tiny) => t.campaign.readout.creatures.find(c => t.campaign.readout.partyIds.includes(c.id))!
  .state.experience;
const state = (t: Tiny, thing: string, s: string) => t.journey.holds('state', `oubliette__${thing}`, `oubliette__${s}`);

describe('Morrow at the grate', () => {
  it('comes down for the light, asks who holds it, and the page is his talk', async () => {
    const t = await MillAlone.lit();
    expect(t.session.focus).toMatchObject({ kind: 'talk', with: captain });
    expect(t.journey.latest).toMatch(/stops on the last one.*Who['’]s holding it\?/s);
    expect(rows(t)).toEqual(['captain_clerk', 'captain_loft', 'captain_silence']);
    // He has come to talk: he neither draws on the company nor warns it.
    expect(t.journey.holds('warned', captain, 'party')).toBe(false);
  });
  const reasons = { order: 'captain_letter', map: 'captain_map', lost: 'captain_sister' };
  it.each(Object.entries(reasons))('is told why a life came for its reason (%s: %s)', async (reason, answer) => {
    expect(rows(await MillAlone.lit({ reason }))).toContain(answer);
  });
  it('gives his word, which lets the ladder down, binds Kell, and pays nothing', async () => {
    const t = await MillAlone.lit(), before = paid(t);
    await t.play('Say you paid', 'Take his word');
    expect(t.journey.latest).not.toMatch(/on your own/);
    expect([state(t, 'pitgrate', 'raised'), t.journey.holds('admits', captain, 'party')]).toEqual([true, true]);
    await t.play('To the wheel cellar');
    expect(t.journey.holds('warned', 'oubliette__kell', 'party')).toBe(false);
    expect(paid(t)).toBe(before);
  });
  it('keeps his offer open to a company that refuses it, and comes back to a shout', async () => {
    const t = await MillAlone.lit();
    await t.play('Say nothing', 'Tell him to find it himself');
    expect([t.where(captain), t.session.focus.kind]).toEqual(['oubliette__yard', 'place']);
    await t.play('Call up to Morrow');
    expect(t.session.focus).toMatchObject({ kind: 'talk', with: captain });
    expect(rows(t)).toContain('captain_take');
  });
  // By the ordinary choice of a sitter for what is said of someone (DR-379), and never by name: which soldier may move
  // as others sit.
  it('is drawn as a soldier, and Aled Hale as an old man', async () => {
    const t = await MillAlone.lit();
    const drawn = (who: string) => PresentationResources.sittings().of(t.campaign, `oubliette__${who}`)!;
    expect(Likeness.sitter(drawn('captain'))).toMatchObject({ sex: 'man' });
    expect(Likeness.sittings[drawn('captain')]!.callings.split(' ')).toContain('soldier');
    expect(drawn('miller')).toMatch(/^sitting-/);
    expect(Likeness.sitter(drawn('miller'))).toMatchObject({ sex: 'man', age: 'old' });
  });
});
