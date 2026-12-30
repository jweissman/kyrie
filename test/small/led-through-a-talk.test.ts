import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Runner } from '../../src/cli/runner';
import { LedUnchosen } from '../../src/presentation/led-unchosen';

// A way led is not passed over for what was said in a talk (OR-10273; careful-reader-v3-6, P108-P120: "To Myriil's
// store", the player's strongest lead, was offered on coming to the shrine, and gone after the talk with Dayereth, the
// Wizard of the Wicks' shop in its place, and no word why). A row led turn after turn and never chosen gives its place
// (LedUnchosen, OR-5440), but only for commands chosen from a page that drew it: a question put to someone is chosen
// from the talk's own page, the place's four not on it, and neither counts against a row of the four nor ends its run.
// The shrine's bell is led first, so that the way stands beside the page's lead (never the lead itself is passed).
const bell = `Thing bell "the shrine bell" at shrine { State hung "A bell hangs over the door.". State rung "The bell still hums.".
    Change ring "Ring the shrine bell" from hung to rung. }`;
const shrine = (feature: string) => `
  Place shrine "the shrine" is room.
  Place store "the store" is room.
  Passage door "the store door" is path between shrine and store.
  Company party "You" of 1 at shrine.
  Person day "Dayereth" at shrine { Role "the priestess". Ancestry human. Peaceable. Pronouns she. }
  ${feature}
  ${[1, 2, 3, 4, 5, 6, 7, 8].map(n => `Topic t${n} with day "Ask Dayereth of thing ${n}" when true once {
    Says "'Thing ${n},' says Dayereth.". }`).join('\n  ')}
  Goal false.`;
describe('a way led beside a talk', () => {
  it('is still led after the talk, however much was asked in it', async () => {
    const t = await Tiny.start(shrine(bell), { horizon: ['probing'],
      party: [{ name: 'Sibyl', raceId: 'human', classId: 'warrior' }] });
    const four = () => (new Runner(t.session).said() as { offer: { primary: { label: string }[] } }).offer.primary
      .map(o => o.label);
    expect(four()).toContain('To the store');
    // Each step as the page draws it after, the place's glance worked out at every turn (LedUnchosen.led).
    for (const step of ['Talk to Dayereth', ...Array.from({ length: LedUnchosen.after + 2 },
      (_, n) => `Ask Dayereth of thing ${n + 1}`), 'Take your leave']) { await t.play(step); }
    // Her last answer is read on her page (DR-611), and the place turned back to.
    await t.session.command({ key: 'focus:place' });
    expect(t.campaign.history.filter(e => e.speaker).length).toBeGreaterThan(LedUnchosen.after);
    expect(four()).toContain('To the store');
  });
  it('counts only decisions on the scene toward resting its first ordinary way', async () => {
    const t = await Tiny.start(shrine(
      'Place yard "the yard" is room. Passage path "the path" is path between shrine and yard.'), {
      horizon: ['probing'], party: [{ name: 'Sibyl', raceId: 'human', classId: 'warrior' }],
    });
    const first = () => t.glance.offer!.primary[0]?.label;
    await t.play('Talk to Dayereth');
    for (let i = 1; i <= 8; i++) {
      await t.play(`Ask Dayereth of thing ${i}`);
    }
    await t.play('Take your leave');
    const way = first();
    expect(way).toMatch(/store|yard/);
    // Opening the conversation was the first decision from the scene.
    for (let i = 1; i < LedUnchosen.after; i++) {
      await t.perform('wait(party)');
      expect(first()).toBe(way);
    }
    await t.perform('wait(party)');
    expect(first()).not.toBe(way);
  });
});
