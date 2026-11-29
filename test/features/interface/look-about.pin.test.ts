import { describe, expect, it } from 'bun:test';
import { Tiny } from '../../support/tiny';
import { MenuTree } from '../../../src/frame/menu-tree';
import { QuestionAsked } from '../../../src/frame/question-asked';
import { PlaceLook } from '../../../src/presentation/place-look';
import { PlaceQuestion } from '../../../src/frame/place-question';
import { Terminal } from '../../../src/cli/terminal';
import { Digest } from '../../../src/session/digest';
import type { Frame } from '../../../src/creation/protocol';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › Looking about (OR-2820; the nightly of
// 29 November: what a place tells past its three sentences at a glance, Low Water's "the ring is mud", had been read
// nowhere since the Look lens went with the one menu). The ring, a place of five sentences, tells three at a glance
// and holds the rest; its question offers Look about on the first page after the four, never among them nor beside
// them, and looking about (the session's own command, no time, nothing of the world changed) tells the ring whole,
// once a visit. A place told within its three offers none, nor does an act done there.
const ring = `
  Place ring "the ring" is room at 0, 0 outdoors.
  Place lane "the lane" is room at 1, 0 outdoors.
  Passage gap "the gap in the bank" is path between ring and lane.
  Company party "You" of 1 at ring.
  Observe ring_bank at ring as fixture when true "A ring of earth bank stands round a bare floor. Thorn grows along its top.".
  Observe ring_floor at ring as fixture when true "The floor of the ring is mud. Water stands in the hoof-marks. Somebody has driven sheep through here.".
  Observe lane_scene at lane as fixture when true "A lane between hedges.".
  Goal false.`;
const framed = (t: Tiny) => MenuTree.framed({ title: '', screen: t.screen, entries: [], leaf: t.leaf, opening: [],
  chronicle: [], transcript: { steps: [] } } as unknown as Frame);
const rows = (t: Tiny, page = 0) => {
  const q = QuestionAsked.settle(t.session, framed(t)).place!;
  return page ? MenuTree.question(framed(t), { kind: 'place', page, ...t.session.unlooked ? { unlooked: true } : {} })
    .place! : q;
};
const offered = (t: Tiny) => {
  const first = rows(t);
  const pages = Array.from({ length: first.page.of }, (_, n) => (n ? rows(t, n) : first).rows);
  return pages.findIndex(p => p.some(r => r.id === PlaceLook.id));
};
describe('Interface › Looking about', () => {
  it('holds the ring\'s telling past three sentences, and offers Look about after the four to read it', async () => {
    const t = await Tiny.start(ring, { horizon: [] });
    const told = t.leaf.glanced!.situation.join(' ');
    expect(told).not.toMatch(/Somebody has driven sheep through here/);
    const place = rows(t);
    const at = place.rows.findIndex(r => r.id === PlaceLook.id);
    // Never one of the four: after them, on the page they lead, or on the first page after it.
    expect(at === -1 ? offered(t) : at >= place.promoted ? 0 : -1).toBeGreaterThanOrEqual(0);
    expect(offered(t)).toBeLessThanOrEqual(1);
  });
  it('tells the ring whole as the session\'s own command, no time and nothing of the world changed, once', async () => {
    const t = await Tiny.start(ring, { horizon: [] });
    QuestionAsked.settle(t.session, framed(t));
    const watch = t.campaign.tickState.current.elapsed, digest = Digest.of(t.campaign);
    const said = (await t.session.perform(PlaceLook.command)).response!;
    expect(PlaceLook.paragraphs(said).join(' ')).toMatch(/A ring of earth bank .* Somebody has driven sheep through here\./);
    expect([t.campaign.tickState.current.elapsed, Digest.of(t.campaign)]).toEqual([watch, digest]);
    // Told whole past the budget, in every client: the exchange is a deliberate look.
    expect(PlaceLook.exchange(said).whole).toBe(true);
    // Looked about, it is not offered again here: not on the same glance told again, nor after an act done here.
    t.look();
    expect(offered(t)).toBe(-1);
    await t.play('Wait a while');
    expect(offered(t)).toBe(-1);
    // Gone elsewhere and come back (each frame told, as every client tells it), it is offered again.
    await t.play('To the lane');
    expect(offered(t)).toBe(-1);
    await t.play('To the ring');
    expect(offered(t)).toBeGreaterThanOrEqual(0);
  });
  it('offers none where the place is told within its three, nor where an act done there holds the place', async () => {
    const t = await Tiny.start(ring, { horizon: [] });
    await t.play('To the lane');
    expect(offered(t)).toBe(-1);
    await t.play('Wait a while');
    expect(offered(t)).toBe(-1);
  });
  it('is listed by the terminal and the runner as the page draws it', async () => {
    const t = await Tiny.start(ring, { horizon: [] });
    const question = QuestionAsked.settle(t.session, framed(t));
    const page = PlaceQuestion.paged(question.place!).map(r => r.command);
    const shown = Terminal.foreground(t.session, t.glance, t.screen, { question }).first.map(c => c.id);
    expect(page.includes(PlaceLook.command) || question.place!.page.of > 1).toBe(true);
    expect(page.includes(PlaceLook.command) ? shown.includes(PlaceLook.command) : true).toBe(true);
  });
});
