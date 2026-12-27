import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// Each probe on the kernel and the packages it reads (OR-407).
const start: typeof Tiny.start = (kyr, options = {}) => Tiny.start(kyr, { horizon: ['probing'], ...options });

// A calling's own act is told as an act (the blind playtest, 13 November: BP-06): a thief's lock picked had only
// "hung open on its hasp", the capability acknowledged and the act skipped. Now a sentence of how it went, from the
// voice tables (data/voice/feat.json), before what it came to; picking with care, forcing loud.
const store = `
  Place lane "the lane" is room outdoors.
  Place store "the corn-store" is room indoors.
  Passage door "the corn-store door" is door between lane and store.
  Thing lock "the padlock" on door {
    State locked blocking "".
    State open "The padlock hangs open on its hasp.".
    State torn "The hasp hangs out of the door by one bolt.".
    Change pick "Pick the padlock" from locked to open needing lockwork.
    Change wrench "Wrench the hasp out of the door" from locked to torn needing brawn.
  }
  Company party "You" of 1 at lane.
  Goal false.`;

describe('a calling\'s own act', () => {
  it('is told as it was done, picked by feel, before what it came to', async () => {
    const t = await start(store, { party: [{ name: 'Haze', raceId: 'human', classId: 'thief' }] });
    await t.perform('change_thing(t__lock_pick)');
    const told = t.campaign.history.at(-1)?.voiced ?? [];
    expect(told.map(v => v.kind)).toContain('feat');
    expect(told.find(v => v.kind === 'feat')?.id).toMatch(/^feat\.lockwork\./);
    // Told on the page and in the terminal before what it came to.
    const lines = (t.leaf.exchange?.lines ?? []).map(l => l.text).join(' ');
    expect(lines).toContain(told.find(v => v.kind === 'feat')!.text);
    expect(lines).toMatch(/hangs open on its hasp/);
    expect(lines.indexOf(told.find(v => v.kind === 'feat')!.text)).toBeLessThan(lines.indexOf('hangs open'));
    expect([t.costs.region, t.costs.world]).toEqual([undefined, undefined]);
  });
  it('is loud when it is forced', async () => {
    const t = await start(store, { party: [{ name: 'Brann', raceId: 'human', classId: 'warrior' }] });
    await t.perform('change_thing(t__lock_wrench)');
    expect((t.campaign.history.at(-1)?.voiced ?? []).find(v => v.kind === 'feat')?.id).toMatch(/^feat\.brawn\./);
  });
  it('is told as the companion\'s who did it, by name, not as the one who plays (GR-19)', async () => {
    const t = await start(store.replace('of 1', 'of 2'), { party: [{ name: 'Brann', raceId: 'human', classId: 'warrior' },
      { name: 'Haze', raceId: 'human', classId: 'thief' }] });
    await t.perform('change_thing(t__lock_pick)');
    const feat = (t.campaign.history.at(-1)?.voiced ?? []).find(v => v.kind === 'feat');
    expect(feat?.id).toMatch(/^feat\.lockwork\.companion\./);
    expect(feat?.text).toMatch(/^(Haze|It is an old, stiff lock\. Haze) /);
    expect(feat?.text).not.toMatch(/\b[Yy]ou (work|take)\b/);
  });
  it('is told in the pronouns of whoever joined the company and did it (OR-12457)', async () => {
    const t = await start(`
      Person thea "Thea" at lane { Role "a hired hand". Ancestry human. Calling warrior. Peaceable. Pronouns she. }
      ${store.replace('Goal false.', 'Initially Assert willing(thea, party). Initially Set hire(thea) to 0. Goal false.')}`,
    { party: [{ name: 'Iselde', raceId: 'elf', classId: 'mage' }] });
    await t.perform('recruit(t__thea)');
    await t.perform('change_thing(t__lock_wrench)');
    expect((t.campaign.history.at(-1)?.voiced ?? []).find(v => v.kind === 'feat')?.text)
      .toStartWith('Thea sets her shoulder to it and heaves');
  });
  it('is never told as the act of someone outside the company who brings the skill (cold play 1 and 3, 25 November)', async () => {
    // "Samwise sets their shoulder to it and heaves", Samwise in no company of the player's: a hand waiting to be hired
    // brings brawn, and whoever brought it anywhere in the world was taken for the one who did it. Here the company has
    // the strength for a while (granted), and nobody in it brings it: the one who plays did it.
    const t = await start(`
      Person sam "Samwise" at lane { Role "a hired hand". Ancestry human. Calling warrior. Peaceable. Pronouns he. }
      ${store.replace('Goal false.', 'Initially Assert granted(party, brawn). Goal false.')}`,
    { party: [{ name: 'Iselde', raceId: 'elf', classId: 'mage' }] });
    await t.perform('change_thing(t__lock_wrench)');
    const feat = (t.campaign.history.at(-1)?.voiced ?? []).find(v => v.kind === 'feat');
    expect(feat?.id).toMatch(/^feat\.brawn\.\d/);
    expect(feat?.text).not.toMatch(/Samwise/);
  });
});

// A tool the company carries, of those a change could be done with, is what did it, and is told (OR-10195; the
// impatient presser's first run, impatient-presser-v3-1, P145): the shaft head's wheel "needing brawn or crowbar" was
// freed "You set your shoulder to it" while Tam carried Aled's iron bar, a crowbar, that a notebook said would free it.
describe('a change made with a tool carried', () => {
  const wheel = `
    Place head "the shaft head" is room.
    Thing wheel "the winding wheel" at head {
      State seized "The wheel is seized.".
      State turning "The wheel turns.".
      Change free "Work the seized wheel free" from seized to turning needing brawn or crowbar.
    }
    Item bar "an iron bar" is crowbar at head.
    Company party "You" of 1 at head.
    Goal false.`;
  it('is told as done with it, not by shoulder', async () => {
    const t = await start(wheel, { horizon: ['probing', 'belongings'], party: [{ name: 'Tam', raceId: 'human', classId: 'warrior' }] });
    t.journey.give('t__bar');
    await t.perform('change_thing(t__wheel_free)');
    const feat = (t.campaign.history.at(-1)?.voiced ?? []).find(v => v.kind === 'feat');
    expect([feat?.id, feat?.text]).toEqual(['feat.crowbar.1',
      'You get the bar under it and lean your weight on the end. It gives with a groan that carries.']);
  });
  it('is told by shoulder where no tool is carried', async () => {
    const t = await start(wheel, { horizon: ['probing', 'belongings'], party: [{ name: 'Tam', raceId: 'human', classId: 'warrior' }] });
    await t.perform('change_thing(t__wheel_free)');
    expect((t.campaign.history.at(-1)?.voiced ?? []).find(v => v.kind === 'feat')?.id).toMatch(/^feat\.brawn\./);
  });
});
