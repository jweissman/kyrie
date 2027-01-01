import { AimWaits } from '../src/presentation/aim-waits';
import { Undertakings } from '../src/presentation/undertakings';
import { describe, expect, it } from 'bun:test';
import key from '../data/generation/deep/mint.json';
import book from '../data/generation/deep/mint-bonds.json';
import hunts from '../data/generation/deep/mint-hunts.json';
import { GlanceLines } from '../src/presentation/glance-lines';
import { Sentences } from '../src/presentation/sentences';
import { Typography } from '../src/presentation/typography';
import { at, body, offered, play, start } from './support/mint';
import type { Tiny } from './support/tiny';

// The Mint's rooms read as places (returner-v3-1: "The mint has a wonderful idea and unreadable rooms"). A glance tells
// two sentences of a place at most, and one where much came of coming there: the court's signet and the hall's drums
// stood in a third, so the rows offered things no word on the page had named; and the loft was told by a note on its
// wall, never what it is.
const rooms = [...key.rooms, ...book.alternates.map(a => ({ ...a, id: a.room }))];
const small = new Set(['the', 'and', 'with', 'from', 'both', 'back', 'down', 'through', 'between', 'before', 'into',
  'your', 'one', 'out', 'for', 'that', 'its']);
const told = (t: Tiny) => [t.glance.sight?.text, t.glance.life?.text, ...t.glance.changed,
  ...t.screen.observed.map(o => o.text), ...t.leaf.exchange?.lines.map(l => l.text) ?? []].join('\n');
describe('the rooms of the Mint', () => {
  it('are each told whole at a glance, and name what their rows would have done', () => {
    const cut = rooms.filter(r => GlanceLines.trim(Typography.curl(r.seen)) !== Typography.curl(r.seen));
    expect(cut.map(r => `${r.id}: ${r.seen}`)).toEqual([]);
    // Where a sign stands too, the page has room for the place's first sentence alone (SceneBudget.typed).
    const signed = new Set([2, ...hunts.watches.map(w => w.room)]);
    const unnamed = rooms.flatMap(r => {
      const seen = (signed.has(r.id) ? Sentences.first(r.seen) : r.seen).toLowerCase();
      return r.answers.filter(a => !a.toLowerCase().split(/[^a-z]+/).slice(1).filter(w => w.length > 2)
        .some(w => !small.has(w) && seen.includes(w.replace(/s$/, '')))).map(a => `${r.id}: ${a}`);
    });
    expect(unnamed).toEqual([]);
  });
  it('tell the court whole though the alarm is told first, the rope hand and the signet with it', async () => {
    const t = await start('town_taproom');
    await play(t, 'go(t__mint_road', 'go(t__mint_enter');
    // What breathes in the next room is told beside them (DR-707), and the glance keeps the court's first sentence.
    expect(t.leaf.glanced!.situation.join(' '))
      .toContain('One hand holds a frayed end of cart rope, and another wears a signet');
    expect(t.glance.life?.text).toContain('breathes out and never breathes in');
    expect(told(t)).toContain('The living are in the Court');
    expect(told(t)).not.toContain('Orders by the door');
    await play(t, '1_try0');
    expect(told(t)).toContain('Orders by the door');
  });
  it('tell the loft by what it is, and its note whole beside it', async () => {
    const t = await start('mint_1');
    await play(t, 'go(t__mint_1_mint_2');
    const page = t.leaf.glanced!.situation.join('\n');
    expect(page).toContain('This pay loft has two drain boards');
    expect(page).toContain('one marked with waves');
    const note = t.screen.observed.find(o => o.id === 't__mint_posts')!.text;
    expect(note).toMatch(/^By the chutes: ‘.*’\.?$/);
  });
  it('say which side of the west gate the hounds are shut on', async () => {
    const early = await start('mint_2');
    await play(early, 'dogs', 'birds');
    expect(at(early, 'hounds')).toBe('t__mint_3');
    expect(told(early)).toContain('You have shut the hounds in the hall of six');
    const late = await start('mint_2');
    await play(late, 'dogs', 'listen');
    expect(told(late)).toContain('Nothing bars their way back');
    await play(late, 'birds');
    expect(at(late, 'hounds')).toBe('t__mint_4');
    expect(told(late)).toContain('You have shut the hounds in the west vault, out of the hall of six');
  });
});

const near = `Initially Assert established(mint_debt). Initially Assert knows(party, mint_debt).
  Passage deep "a way down" is passage between mint_1 and mint_6.`;
describe('Senn and the dead carter', () => {
  it('are at the cart till he is buried, and she is asked, and shown the penny', async () => {
    const t = await start('town_taproom');
    await play(t, 'go(t__mint_road');
    expect(t.glance.sight?.text).toContain('A cart lies overturned');
    expect(t.glance.life?.text).toContain('He’s my father');
    expect(t.screen.observed.map(o => o.id)).not.toContain('t__mint_writ');
    expect(offered(t, 't__mint_shown')).toBeUndefined();
    // What names a contact in town waits till she has been heard out: it had pushed her own words off the page, and
    // then come in the middle of them, found by nobody (OR-12960). Her talk is over with her last word (OR-13285), and
    // it is told after that.
    await play(t, 'talk_to(t__mint_senn');
    expect(t.screen.observed.map(o => o.id)).not.toContain('t__mint_writ');
    await play(t, 'wages_due');
    expect(told(t)).toContain('under the hand with the cart rope');
    expect(t.leaf.exchange!.lines.map(l => l.source)).toEqual(['act:t__mint_wages_due', 'observation:t__mint_writ']);
    await play(t, 'go(t__mint_enter', '1_try0', 'go(t__mint_enter');
    expect(t.glance.sight?.text).toContain('A cart lies overturned');
    expect(t.glance.life?.text).toContain('Did you find the penny');
    expect(t.screen.people.map(p => p.id)).toContain('t__mint_senn');
    await play(t, 'shown');
    expect(told(t)).toContain('Roll it into his mouth');
  });
  // The careful reader's P49: ten minutes over it, and all her questions of the innkeeper took none (OR-12962).
  it('is a notice of seven words at first, read in a minute', async () => {
    const t = await start('town_taproom');
    await play(t, 'notice');
    expect(told(t)).toContain('Father walks again');
    expect(t.screen.clock).toBe('Day 1, 8:01 a.m.');
  });
  it('are told of till the grave is dug, and Senn is at the inn after', async () => {
    const t = await start('mint_1', near);
    await play(t, '1_try0', 'go(t__deep', '6_try1', 'erase', 'go(t__deep', 'go(t__mint_enter');
    expect(told(t)).toContain('The carter lies still by his cart');
    expect(told(t)).toContain('Senn holds out a spade');
    await play(t, 'bury');
    expect(at(t, 'senn')).toBe('t__town_taproom');
    expect(at(t, 'hire')).toBe('t__mint_stone');
  });
  const aims = (t: Tiny) => (t.screen.aims ?? []).map(a => a.id).filter(a => a.startsWith('t__mint_'));
  it('are an aim from the telling to the grave, each step with its end', async () => {
    const t = await start('town_taproom', near, body, 10);
    expect(aims(t)).toEqual(['t__mint_to_cart']);
    await play(t, 'go(t__mint_road');
    expect(aims(t)).toEqual(['t__mint_to_penny']);
    await play(t, 'go(t__mint_enter', '1_try0');
    expect(aims(t)).toEqual(['t__mint_to_king']);
    await play(t, 'go(t__deep', '6_try1', 'erase');
    expect(aims(t)).toEqual(['t__mint_to_grave']);
    await play(t, 'go(t__deep', 'go(t__mint_enter', 'bury');
    expect(aims(t)).toEqual([]);
  });
  // A novice is told of him all the same, and is led no further than the cart: an aim's own way in is led, warded or
  // not (Guarded.warded).
  it('wait, for a company the signpost turns back, and lead it into nothing', async () => {
    const t = await start('mint_stone', near);
    expect(aims(t)).toEqual(['t__mint_waits']);
    const into = () => t.follow('mint_waits').glance.acts.filter(a => a.command?.startsWith('go(t__mint_enter'));
    expect(into()).toEqual([]);
    await play(t, 'wages_due');
    expect(into()).toEqual([]);
    // The page says so and what it waits for, and never that it is still to be found (OR-12492, OR-12954).
    expect(t.glance.continuance?.said).toMatch(/^Your aim waits\. That wants four of the tenth level\./);
    // And the count of led lives holds to nothing that only waits, by what it is and not by its words (OR-12678).
    const held = Undertakings.held(t.campaign).find(o => o.id === 't__mint_waits')!;
    expect(AimWaits.idle(t.campaign, held)).toBe(true);
  });
});
