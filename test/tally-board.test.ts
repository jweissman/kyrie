import { describe, expect, it } from 'bun:test';
import { TallyTown as T } from './support/tally-town';
import { TownTally } from '../src/world/town-tally';

// The town's tally-board and its Company (data/generation/town/notice.kyrt's tally groups;
// doc/design/direction-2026-11-29-anchors.md (archived: docs-prune-2026-12-28);
// the owner, 29 November, evening: "some kind of reliable quest-giver in town, some kind of institutions you can get
// involved with"), in a fragment (TallyTown): the keeper always has work that pays, a job or the standing bounty; the
// jobs are drawn, each a different kind on the first level and a level further on after; rank in the Company is a
// measure of the world, had by a fee or a vouching and risen by the deeds it records; and a delver is called on, a
// duty left a shirking the board holds against them until it is paid off.
const work = '^Ask Finnan what work there is$', matter = '?^Ask Finnan how things are';
// Been below once: the Company takes nobody alone who has not (DR-510), and is not asked about before.
const below = 'Initially Set oak_deepest(party) to 1.';
const asks = (t: Awaited<ReturnType<typeof T.start>>) => T.labels(t).filter(label => label.startsWith('Ask Finnan about'));
describe('the tally-board', () => {
  // "Below the drowned cistern is under the cisterns, the old hands say" (the second outings, 27 December, OR-12510).
  it('says what is below a level by where it is, where that is all it is called', () => {
    expect([TownTally.beneath('the choir', 'the still halls'), TownTally.beneath('the drowned cistern', 'under the cisterns'),
      TownTally.beneath('the drowned cistern'), TownTally.beneath('where the song stopped')]).toEqual([
      'Below the choir is the still halls, the old hands say',
      'Go down from the drowned cistern and you are under the cisterns, the old hands say',
      'Nobody of ours has chalked anything below the drowned cistern', 'Nobody of ours has chalked anything below that']);
  });
  it('draws three different kinds of job on the first level, then deeper, and varies them over twenty towns', () => {
    const drawn = Array.from({ length: 20 }, (_, i) => TownTally.jobs(T.town(`town${i}`)));
    for (const jobs of drawn) {
      expect(new Set(jobs.slice(0, 3).map(j => j.kind)).size).toBe(3);
      expect(jobs.map(j => j.level)).toEqual([0, 0, 0, 1, 1, 2, 2]);
      // Each pays more the deeper it is.
      expect(jobs.at(-1)!.pay).toBeGreaterThan(jobs[5]!.pay);
      expect(jobs[5]!.pay).toBeGreaterThan(Math.max(...jobs.slice(0, 3).map(j => j.pay)));
    }
    const shapes = new Set(drawn.map(jobs => jobs.map(j => `${j.kind}@${j.room}`).join()));
    expect(shapes.size).toBeGreaterThanOrEqual(12);
    expect(new Set(drawn.flatMap(jobs => jobs.slice(0, 3).map(j => j.kind)))).toEqual(new Set(['lamp', 'mark', 'slay',
      'lost']));
    // What each job is, said: where in the deep, and its pay.
    const offers = [...T.kyr().matchAll(/Topic oak_job\d_ask [^\n]*\n\s*Says "([^\n]*)"\./g)].map(m => m[1]!);
    expect(offers.length).toBe(7);
    for (const o of offers) { expect(o).toMatch(/\d+ coin/); }
  });
  // On s0 the first job was the bats in the light-box, whose way in is found only by searching (25 December).
  it('sends nobody after a band whose way in is found only by searching', () => {
    const [top, ...below] = T.layout.levels, vent = top!.rooms.map((r, i) => i === 1 ? { ...r, role: 'vent' } : r);
    const beetles = { id: 'oak_beetles', name: 'the beetles', room: top!.rooms[2]!.id, level: 0, rank: 13 };
    const slain = Array.from({ length: 20 }, (_, i) => TownTally.jobs({ ...T.town(`town${i}`),
      layout: { ...T.layout, levels: [{ ...top!, rooms: vent }, ...below] }, bands: [...T.bands, beetles] }))
      .flatMap(jobs => jobs.filter(j => j.kind === 'slay' && j.level === 0)).map(j => j.band!.name);
    expect(new Set(slain)).toEqual(new Set(['the beetles']));
  });
  it('recognizes a band already driven off and pays the posted price once', async () => {
    const key = Array.from({ length: 80 }, (_, i) => `s${i}`).find(k => TownTally.jobs(T.town(k))[0]!.kind === 'slay')!;
    const job = TownTally.jobs(T.town(key))[0]!;
    const before = await T.start(key, 30);
    await before.play(matter, work);
    expect(T.told(before)).toContain('Dead or driven off.');
    expect(T.labels(before).some(label => label.startsWith('Tell Finnan the work'))).toBe(false);
    const t = await T.start(key, 30, [`Initially Assert routed(${job.band!.id}).`]);
    await t.play(matter, work);
    expect(T.told(t)).toContain(`Your company is owed ${job.pay} coin`);
    expect(T.n(t, 'quantity', 'party', 'gold')).toBe(30);
    await t.play('^Tell Finnan the work');
    expect(T.n(t, 'quantity', 'party', 'gold')).toBe(30 + job.pay);
    expect(T.labels(t).some(label => label.startsWith('Tell Finnan the work'))).toBe(false);
  });
  it('names the coin actually paid for the standing bounty, including the warden’s double share', async () => {
    for (const [rank, pay] of [[1, 4], [3, 8]] as const) {
      const t = await T.start(T.quiet, 61, ['Initially Set oak_owed(party) to 4. Initially Assert oak_putdown(oak_rats).',
        `Initially Set rankIn(party, oak_co) to ${rank}.`]);
      await t.play('^Claim from Finnan the bounty on the rats$');
      expect(T.n(t, 'quantity', 'party', 'gold')).toBe(61 + pay);
      const receipt = `Finnan rubs the rats off the board, and counts ${pay} coin out of the Company's box.`;
      expect(t.campaign.history.at(-1)?.response).toBe(receipt);
      expect(T.told(t)).toContain(`${pay} coin`);
      expect(T.n(t, 't__oak_owed', 'party')).toBe(0);
    }
  });
  it('always has work: a job chalked, then the next, and the standing bounty once they are done', async () => {
    const t = await T.start();
    const jobs = TownTally.jobs(T.town(T.quiet));
    // Not asked for before the keeper has said what the matter is (OR-423); then the first job, and the Company.
    expect(T.labels(t)).not.toContain('Ask Finnan what work there is');
    await t.play(matter, work);
    expect([T.holds(t, 't__oak_taken', 't__oak_job1'), asks(t)]).toEqual([true, []]);
    // Asked again with the job in hand, the keeper names the standing bounty: never nothing.
    await t.play(work);
    expect(T.told(t)).toMatch(
      /Nothing chalked\. The Stair Company pays for every band put down in the barrow\. 2 coin a band on the first/);
    // Done (by whatever its kind asks), paid: the next is chalked and asked for.
    for (let k = 1; k <= 3; k++) {
      const job = jobs[k - 1]!;
      if (k > 1) { await t.play(work); }
      expect(T.aims(t).length).toBe(1);
      // By the way's row, as the page's player goes: "To the green", "Down to the stair under the fallen stones".
      const go = async (...rooms: string[]) => {
        for (const r of rooms) { await t.play(`^(To|Down to|Up to|Back to|Out to|In to|Back up to|On to) ${T.names[r]}$`); }
      };
      await go('oak_green', 'oak_ud');
      if (job.kind === 'lamp') { await t.play("^Fill and light the Company's lamp"); }
      else {
        await t.play('?^a torch: Light');
        await go(...['oak_ud_a', 'oak_ud_b', 'oak_ud_c'].slice(0, ['oak_ud_a', 'oak_ud_b', 'oak_ud_c'].indexOf(job.room) + 1));
        await t.play(job.kind === 'mark' ? "^Chalk .*'s mark" : '^Search here', ...job.kind === 'lost' ? ['tally-stick'] : []);
      }
      expect([k, T.holds(t, 't__oak_done', `t__oak_job${k}`)]).toEqual([k, true]);
      const coin = T.n(t, 'quantity', 'party', 'gold');
      const back = { oak_ud_a: ['oak_ud'], oak_ud_b: ['oak_ud_a', 'oak_ud'], oak_ud_c: ['oak_ud_b', 'oak_ud_a', 'oak_ud'] };
      await go(...(back as Record<string, string[]>)[t.where()!.replace('t__', '')] ?? [], 'oak_green', 'oak_taproom');
      await t.play('^(Tell|Give) Finnan');
      expect(T.n(t, 'quantity', 'party', 'gold')).toBe(coin + job.pay);
      // What to do next, between one job paid and the next taken: an aim toward the keeper.
      expect(T.aims(t)).toContain('Ask Finnan what work is chalked on the board.');
      if (k === 1) { expect(asks(t).length).toBe(1); await t.play('^Ask Finnan about', '^Pay Finnan 10 coin to join'); }
    }
    expect(T.n(t, 'deedsFor', 'party', 't__oak_co')).toBe(3);
    // Three deeds recorded and the first level reached: a delver, chalked at the board, and the work a level down.
    expect(T.n(t, 't__oak_deepest', 'party')).toBeGreaterThanOrEqual(1);
    await t.play('^Wait a while');
    expect(T.rank(t)).toBe(2);
    await t.play('^Ask Finnan what lies below your tally');
    expect(T.told(t)).toMatch(/Below the first level is the halls/);
    await t.play(work);
    expect(T.told(t)).toMatch(/in the halls/);
    // A delver's duty: a day after the rank, a party of the Company's own overdue; left two days, a shirking that holds
    // back the board's work until it is paid off.
    // Slept out in the loft the Company's own have, up the ladder from the board; called on when next at it.
    const night = () => t.play('^Up to the loft|^To the loft', '^Sleep in your own room', '^(To|Down to|Back to|Back down to) Finnan\'s house');
    for (let i = 0; i < 3 && !T.holds(t, 't__oak_duty', 'party'); i++) { await night(); }
    expect(T.holds(t, 't__oak_duty', 'party')).toBe(true);
    for (let i = 0; i < 4 && !T.holds(t, 't__oak_co_shirked', 'party'); i++) { await night(); }
    expect(T.holds(t, 't__oak_co_shirked', 'party')).toBe(true);
    await t.play(work);
    expect(T.told(t)).toMatch(/Not while the duty you left stands on the board/);
    await t.play('^Pay Finnan 5 coin for the duty you left');
    expect(T.holds(t, 't__oak_co_shirked', 'party')).toBe(false);
  });
  it('lets the shrine-keeper speak for one she is warm to, for nothing', async () => {
    const t = await T.start(undefined, 0, ['Initially Set standingWith(oak_priest, party) to 3.', below]);
    await t.play(matter, work, '^Ask Finnan about', '^To the green', '^To the shrine', '^Ask Samwise to speak for you');
    expect([T.rank(t), T.holds(t, 'keepsRoom', 'party', 't__oak_room')]).toEqual([1, true]);
  });
  it('makes rank a world fact: a fee or a vouching, a bed of one\'s own, and a rise on three deeds', async () => {
    const t = await T.start(undefined, 30, [below]);
    await t.play(matter, work, '^Ask Finnan about', '^Pay Finnan 10 coin to join');
    expect(T.rank(t)).toBe(1);
    expect(T.holds(t, 'keepsRoom', 'party', 't__oak_room')).toBe(true);
    expect(T.holds(t, 'grateful', 't__oak_merchant', 'party')).toBe(true);
    expect(T.n(t, 'quantity', 'party', 'gold')).toBe(20);
    // A job of the second tier is for the Company's own: closed to a stranger, open to a tally-hand.
    const stranger = await T.start();
    expect(T.holds(stranger, 't__oak_may', 'party', 't__oak_job4')).toBe(false);
    expect(T.holds(t, 't__oak_may', 'party', 't__oak_job4')).toBe(true);
  });
  it('is never empty: asked with nothing chalked, the keeper names the standing bounty', async () => {
    const lines = T.kyr().replace(/Initially Assert oak_posted\(oak_job1\)\./, '');
    expect(lines).toContain('Topic oak_bounty_ask with oak_innkeeper "Ask {oak_innkeeper} what work there is" when oak_heard(actor) and not (oak_posted(?j) and not oak_taken(?j))');
    // Said short (the four depths' fees in one sentence had been a run-on of 48 words: test/first-hour-speakers).
    expect(TownTally.bounty(4)).toBe('2 coin a band on the first level, and more the deeper it is');
  });
  it('sends nobody to a deep whose way down is lost, and chalks its first job once the company has stood there', async () => {
    const t = await T.sealed();
    await t.play(matter, work);
    expect(T.told(t)).toContain("'None in the barrow: the way down is lost,' says Finnan. 'There's other work on the well-post.'");
    expect([T.holds(t, 't__oak_taken', 't__oak_job1'), T.aims(t)]).toEqual([false, []]);
    // One question of the work there is, whatever the answer.
    expect(T.labels(t).filter(l => /what work there is/.test(l)).length).toBe(1);
    await t.play('^To the green$', '^Down to the stair under the fallen stones$');
    expect(T.aims(t)).toContain('Ask Finnan what work is chalked on the board.');
    await t.play('^(To|Back to|Up to|Out to) the green$', "^(To|In to|Back to) Finnan's house$", work);
    expect([T.holds(t, 't__oak_taken', 't__oak_job1'), T.told(t)]).toEqual([true, expect.stringMatching(/\d+ coin/)]);
  });
  it('gates by station: a commoner the humble jobs and no rank past the first, a house nothing beneath it', async () => {
    const first = (kind: string) => Array.from({ length: 80 }, (_, i) => `s${i}`)
      .find(k => TownTally.jobs(T.town(k))[0]!.kind === kind)!;
    const as = (station: string) => [`Initially Assert stationOf(party, station_${station}).`];
    // A heroic first job (a band) is not a hired hand's; the lamp is, and is beneath a house.
    const hand = await T.start(first('slay'), 30, as('commoner'));
    await hand.play(matter, work);
    expect(T.told(hand)).toMatch(/That is a delver's work, not a hireling's/);
    expect(T.holds(hand, 't__oak_taken', 't__oak_job1')).toBe(false);
    const lamp = await T.start(first('lamp'), 30, as('commoner'));
    await lamp.play(matter, work);
    expect(T.holds(lamp, 't__oak_taken', 't__oak_job1')).toBe(true);
    const lord = await T.start(first('lamp'), 30, as('aristocrat'));
    await lord.play(matter, work);
    expect(T.told(lord)).toMatch(/Not work for one of your house/);
    // The Company takes a commoner, who rises no further on any number of deeds.
    const lines = T.kyr(T.quiet, 30, as('commoner'));
    expect(lines).toMatch(
      /Rule oak_co_delver heard at oak_taproom when rankIn\(party, oak_co\) == 1 and not lowly\(party\)/);
  });
});
describe('the standing bounty', () => {
  // OR-11180: a rule had been written here for each band of the deep, forty-two on s0 and sixty on s4.
  it('pays by one rule that names no band, each once, what it is said to be worth', async () => {
    const tallies = (bands: number) => TownTally.lines({ ...T.town(T.quiet), bands: Array.from({ length: bands },
      (_, i) => T.bands.map(b => ({ ...b, id: `${b.id}${i}` }))).flat() }).filter(l => /^\s*Rule \w+_tally/.test(l));
    expect([tallies(1).length, tallies(1)]).toEqual([1, tallies(9)]);
    // Two of them gone at once, one of the two killed after it was driven off; and one that nobody has a price on.
    const t = await T.start(T.quiet, 30, ['Initially Set oak_worth(oak_rats) to 2.', 'Initially Set oak_worth(oak_ghouls) to 5.',
      'Initially Set oak_worth(oak_wyrm) to 10.',
      'Rule spec_gone when at(party, oak_green) once { Slay oak_rats. Slay oak_shades. Assert routed(oak_ghouls). }',
      'Rule spec_after when at(party, oak_shrine) once { Slay oak_ghouls. }']);
    // Owed in the moment after, as the rules are asked in their order; and no more for the ghouls once they are killed.
    const owed = async (...doors: string[]) => { await t.play(...doors); return T.n(t, 't__oak_owed', 'party'); };
    expect([await owed('^To the green', '^To the shrine'), await owed('^To the green', '^To the shrine')]).toEqual([7, 7]);
    expect(T.holds(t, 'dead', 't__oak_ghouls')).toBe(true);
    expect(['rats', 'ghouls', 'wyrm'].map(b => T.n(t, 't__oak_worth', `t__oak_${b}`))).toEqual([0, 0, 10]);
    // And the claim says for whom it is made: "the bands you put down" had been one grey render, and the goblins the
    // company had let be (returner-v3-3, P190; OR-13479).
    const claims = () => T.labels(t).filter(l => l.startsWith('Claim from Finnan'));
    await t.play('^To the green', '^To Finnan');
    expect(claims()).toEqual(['Claim from Finnan the bounty on the ghouls and one more']);
    expect(t.screen.paying).toEqual(['t__oak_bounty_claim']);
    await t.play('^Claim from Finnan');
    expect(claims()).toEqual([]);
  });
});
