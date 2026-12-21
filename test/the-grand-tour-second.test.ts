import { describe, expect, it } from 'bun:test';
import { Placed } from './support/placed';
import { Sennet, steps } from './support/sennet';

// The rest of these tests moved into the adventure's own specs (data/adventures/<id>/specs). Those left here are what
// the spec dialect cannot yet say: a support's own waits, arguments and claims (OR-5873: 2 tests).

// What the second pass added to Sennet
// (doc/adventures/the-grand-tour/12-second-pass.md (archived: docs-prune-2026-12-28)): the Sexton in the drowned
// belfry, which the bell keeps up; the Rector's memoirs in the Courant, whose printed lie is a witness; and the wrong
// answer to the fall, carried to the Watch.
const whelm = () => steps('outcomes', 'undertow').slice(0, steps('outcomes', 'undertow').indexOf('Tell the guards Ha\'penny') + 1);
describe('The Grand Tour, second pass', () => {
  it('lets the company buy Miss Sone a month away from the Mottram race', async () => {
    const g = await Sennet.start();
    g.j.coin(20);
    g.j.assert('soneAsked', 'sone');
    Placed.at(g.j, 'sennet__glass_market');
    g.j.put('sennet__sone', 'sennet__glass_market');
    g.j.roll('pass');
    await g.play('Offer Miss Sone twelve coin to turn the Mottram Tour into a holiday');
    g.j.roll();
    expect(g.holds('soneHired', 'sone')).toBe(true);
    expect(g.holds('florianStopped', 'florian')).toBe(true);
    expect(g.gold()).toBe(8);
  }, 10000);

  // In the shared world a company is warned of what lies in wait before it goes in (GTR-25), so it meets the Sexton
  // ready: up the tower at the wrong hour is a fight to the death, the company's or the Sexton's.
  it('the Sexton: up the tower at the wrong hour it fights; at the turn, while the bell rings, it lies still', async () => {
    const wrong = await Sennet.start(undefined, 'sennet', Sennet.one('warrior', 'laborer', 'human', 'Brann'));
    await wrong.play(...whelm(), '>sennet__drowned_church');
    expect(wrong.page).toContain('the ground is scuffed where a body has lain a long while');
    await wrong.play('>sennet__belfry');
    expect(wrong.holds('dead', 'sexton') || !wrong.holds('able', 'party')).toBe(true);
    const right = await Sennet.start(undefined, 'sennet', Sennet.one('warrior', 'laborer', 'human', 'Brann'));
    await right.play(...whelm(), '=day 1 17:55', '>sennet__belfry', '=day 1 18:05');
    expect(right.page).toContain('head under its tail');
    expect(right.holds('able', 'party')).toBe(true);
  }, 600000);

  it('the wrong answer: Aubrey\'s own story, carried to Bassett, puts him in the Watch-house, and pleases the Rector', async () => {
    const g = await Sennet.start();
    await g.play(...steps('tour', 'fire', 'fabian_earth', 'whelm'));
    const cg = steps('tour', 'cloudgate');
    await g.play(...cg.slice(0, cg.indexOf('a man who meant to say sorry')));
    await g.play('>sennet__landing_stage', 'Go down in the basket', '>sennet__glasshouse', 'Tell Sergeant Bassett that it was Aubrey', '=+8');
    expect(g.holds('aubreyTaken', 'aubrey')).toBe(true);
    expect(g.at('aubrey')).toBe('sennet__offstage');
    await g.play('>sennet__air_bell', 'his brother is in the Watch-house');
    expect(g.holds('perrinWantsUp', 'perrin')).toBe(true);
  }, 600000);
});
