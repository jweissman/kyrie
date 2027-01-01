import { describe, expect, it } from 'bun:test';
import { FindsFirst } from '../../src/presentation/finds-first';
import type { Promoted } from '../../src/presentation/glance-types';
import { Guarded } from '../../src/presentation/guarded';
import type { Candidate } from '../../src/presentation/promotion';
import { Tiny } from '../support/tiny';
import { HonestPlayer } from '../support/honest-player';
import type { CreatureStore } from '../../src/creature-store';

// What lies here for the taking is had before the company goes on (OR-13070). With a way on for the aim on nearly every
// page, a find had been the second row and never the first: s0's warrior went through a king's treasury so, past his
// torc, a golden idol, a ring of protection and a mantle of charisma, and came up as poor as she went down.
const barrow = (...facts: string[]) => `
  Place mound "the mound" is room indoors. Place cist "the cist" is room indoors.
  Place mill "the old mill" is region outdoors. Place weir "the weir" is region outdoors.
  Passage bank "the bank" is path between mill and weir taking 60 minutes.
  Passage crawl "the crawl" is path between mound and cist. Passage road "the road" is road between cist and mill taking 60 minutes.
  Company party "You" of 2 at mound.
  Objective far when not been(party, mill) toward mill "Go to {mill}.".
  Objective on when not been(party, weir) toward weir "Go to {weir}.".
  ${facts.join('\n  ')}
  Goal false.`;
const torc = 'Item torc is aquamarine at cist.';
const start = async (...facts: string[]) => {
  const t = await Tiny.start(barrow(...facts), { horizon: ['services', 'inhabitants', 'people'],
    party: ['Wenna', 'Thea'].map(name => ({ name, raceId: 'human', classId: 'warrior' })), unread: true });
  await t.play('^To the cist');
  expect(t.where()).toBe('t__cist');
  return t.follow('far');
};
const four = (t: Tiny) => t.glance.acts.map(a => `${a.continues ? '*' : ''}${a.label}`);
// One of the company brought to so many hit points.
const brought = (t: Tiny, n: number, hp: number): Tiny => {
  const store = (t.campaign as unknown as { creatures: CreatureStore }).creatures;
  const lease = store.acquire([...t.campaign.readout.partyIds]);
  try { lease.creatures[n]!.state.hp = hp; lease.commit(lease.creatures); } finally { lease.release(); }
  t.campaign.refreshProjection();
  return t.look();
};

describe('what lies here for the taking', () => {
  it('is led before the way on, and the way on, still gold, after it', async () => {
    const t = await start(torc);
    expect(four(t).slice(0, 2)).toEqual(['Look at an aquamarine', '*To the old mill']);
    const h = new HonestPlayer(t.session), been: string[] = [];
    for (let i = 0; i < 4 && been.at(-1) !== 't__mill'; i++) { expect(await h.step()).toBe(true); been.push(t.where()!); }
    expect(been).toEqual(['t__cist', 't__mill']);
  });
  it('is not where there is none, nor where it is somebody\'s own', async () => {
    expect(four(await start())[0]).toBe('*To the old mill');
    const t = await start(torc, 'Person hob "Hob" at mill { Role "a miller". Ancestry human. Peaceable. Pronouns he. }',
      'Initially Assert owns(hob, torc).');
    expect(four(t)[0]).toBe('*To the old mill');
  });
  it('waits while one of the company is down', async () => {
    const t = brought(await start(torc), 1, 0);
    expect(four(t).slice(0, 2)).toEqual(['*Bind Thea\'s wounds', 'Look at an aquamarine']);
  });
  it('is led once: gone on from, it stands second to the way on from then', async () => {
    const t = (await start(torc)).follow('on');
    expect(t.glance.acts.slice(0, 2).map(a => a.label)).toEqual(['Look at an aquamarine', 'To the old mill']);
    await t.play('^To the old mill');
    await t.play('^To the cist|^Back to the cist');
    expect(t.glance.acts.slice(0, 2).map(a => a.label)).toEqual(['To the old mill', 'Look at an aquamarine']);
  });
  // At a haulage shaft's foot the line said "Your aim's way on is to the haulage way, at a risk", and the star-iron had
  // put that row, the last of the four, off the page (OR-13421; test/gold-rounds-c, talirawe's warrior).
  it('puts another off the four than the row the page\'s own line names', async () => {
    const t = await start(torc), screen = t.screen, here = screen.place.id;
    const row = (choice: string) => ({ choice, label: `To ${choice}`, exit: choice, why: 'toward', whys: [], facets: [],
      tier: 2, aspects: [], marks: [] }) as unknown as Promoted;
    const find = { choice: 'torc', label: 'torc', kind: 'study', order: 0, marks: [], whys: ['spoils'] } as Candidate;
    const s = { threat: false, warned: false, dark: false, settled: false, open: false };
    const led = (said?: string) => FindsFirst.led(['hall', 'stair', 'yard', 'haulage'].map(row), [find],
      { campaign: t.campaign, here, screen, s }, said ? { kind: 'frontier', said } : undefined).map(a => a.choice);
    expect(led()).toEqual(['torc', 'hall', 'stair', 'yard']);
    expect(led(Guarded.risky('To haulage', true))).toEqual(['torc', 'hall', 'stair', 'haulage']);
  });
});
// What the page puts first is what it leads with (OR-13261): a pile's one act stood first of the four while the lead
// under it was the first find by itself, so that whoever followed the lead took five finds of the founder's vault by
// five presses, each asked for behind More to do here….
const vault = `
  Place vault "the vault" is room.
  Place stair "the stair" is room.
  Passage up "the steps" is path between vault and stair.
  Company party "You" of 1 at vault.
  Item idol "a golden idol" is golden_idol at vault.
  Item crown "a broken crown" is broken_crown at vault.
  Item coil "a coil of rope" is rope at vault.
  Goal false.`;
const lying = (t: Tiny) => t.campaign.offered().filter(o => o.schema === 'take_item').length;
describe('a pile of finds', () => {
  it('is what the page leads with, as it is the first of its rows', async () => {
    const t = await Tiny.start(vault, { horizon: ['belongings'] }), { acts, offer } = t.leaf.glance!;
    expect(lying(t)).toBeGreaterThan(1);
    expect(acts[0]?.command).toMatch(/^take_pile\(/);
    expect(offer!.primary[0]?.choice).toBe(acts[0]!.choice);
    // What it is to the company is what its finds are, and none of them is led beside it.
    expect(acts[0]!.aspects).toContain('payoff');
    expect(acts.filter(a => a.command?.startsWith('take_item('))).toEqual([]);
  });
  it('is taken up in one press by whoever takes the lead', async () => {
    const t = await Tiny.start(vault, { horizon: ['belongings'] }), before = t.campaign.history.length;
    await new HonestPlayer(t.session).step();
    expect(t.campaign.history.length - before).toBe(1);
    expect(lying(t)).toBe(0);
  });
});
