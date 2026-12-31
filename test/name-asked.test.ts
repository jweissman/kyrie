import { describe, expect, it } from 'bun:test';
import { GraveTable } from './support/grave-table';
import type { Tiny } from './support/tiny';

// The name asked for (data/situations/name-asked; OR-13789, DR-628): a voice behind the crypt's broken wall asks for
// the name of somebody living, and gives for it the first name of whoever keeps the way down. Each way it
// can end leaves something of its own in the world, and none of them bars the way on.
const stage = `Stage u "what waits under the church" of name-asked at v_crypt_vault {
  floor bound to v_crypt. leader bound to v_keeper. neighbour bound to v_smith. }`;
const has = (t: Tiny, relation: string, ...of: string[]) => t.journey.holds(relation, ...of);
const lets = (t: Tiny) => has(t, 'tolerates', GraveTable.leader, 'party');
const down = async (calling: string): Promise<Tiny> => {
  const t = await GraveTable.start(stage, { callings: [calling] });
  return t.play(...GraveTable.down);
};
const asked = async (calling = 'warrior') => (await down(calling)).play('Hear it out');
// A night over them on the green, and the morning after it.
const night = ['Wait until dark', 'Wait until first light'];

describe('the name asked for', () => {
  it('is asked at the wall, with four answers, and going on down is among the four rows before it and after', async () => {
    const below = (t: Tiny) => GraveTable.rows(t).some(r => /^(To the ledge|Set out through the broken wall)/.test(r));
    for (const calling of ['warrior', 'cleric']) {
      const t = await down(calling), seen = [GraveTable.rows(t)];
      expect(t.journey.latest).toContain('I want to ask you for something small');
      await t.play(calling === 'cleric' ? 'Light a candle' : 'Light a torch');
      seen.push(GraveTable.rows(t));
      expect(seen.map(rows => [rows.length, rows.includes('Talk to the voice behind the wall')])).toEqual([[4, true], [4, true]]);
      expect(below(t)).toBe(true);
      await t.play('Hear it out');
      const acts = t.campaign.offered().filter(o => /^tu__(gives|reads|owns|keeps_back)\(/.test(o.id));
      expect([acts.length, below(t)]).toEqual([4, true]);
    }
    for (const end of ['Give it Nan Pell', 'Read it one off', 'Give it your own name', 'Give it no name']) {
      const t = await asked();
      await t.play(end);
      expect([end, below(t)]).toEqual([end, true]);
    }
  }, 20000);
  it('gives a neighbour\'s name for the keeper\'s own, who stands aside for it for good', async () => {
    const t = await asked();
    await t.play('Give it Nan Pell');
    // And where the keeper is, which the page had said nobody had told the company (OR-14019).
    expect(t.journey.holds('knowsWhereabouts', 'party', GraveTable.leader)).toBe(true);
    await t.play('ledge');
    expect(lets(t)).toBe(false);
    await t.play('Call the burned man by the name of');
    expect([lets(t), has(t, 'able', GraveTable.leader)]).toEqual([true, true]);
    await t.play('vault', ...GraveTable.up, ...night, ...GraveTable.down.slice(1), 'ledge');
    expect(lets(t)).toBe(true);
  });
  it('has the one it named called by night, met by day, and let sleep once the name is taken back', async () => {
    const t = await asked();
    await t.play('Give it Nan Pell', ...GraveTable.up, ...night);
    await t.play('To the smithy');
    expect(t.journey.latest).toContain('I was called in the night');
    await t.play('Tell Nan Pell that it was you');
    expect(t.journey.latest).toContain('Was it a good bargain?');
    await t.play('To the green', ...GraveTable.down.slice(1), 'Give it your own name for');
    await t.play(...GraveTable.up, 'To the smithy');
    expect(t.journey.latest).toContain('I have slept');
  });
  it('is seen on the crypt\'s steps by a company that never goes to whoever it named', async () => {
    const t = await asked();
    await t.play('Give it Nan Pell', ...GraveTable.up, ...night, 'To the church', 'Down to the crypt');
    expect(t.journey.latest).toContain('A lamp stands at the foot of the steps');
  });
  it('lets a company that gave its own name by for a day, and no longer', async () => {
    const t = await asked();
    await t.play('Give it your own name', 'ledge', 'Call the burned man', 'vault');
    expect(lets(t)).toBe(true);
    await t.play(...GraveTable.up, ...night, 'Wait until dark', ...GraveTable.down.slice(1), 'ledge');
    expect([lets(t), t.journey.latest.includes('A name comes back to you, and it is yours')]).toEqual([false, true]);
  });
  it('is ended by a name off the floor, which is clean of dust after, and buys nothing', async () => {
    const t = await asked();
    await t.play('Read it one off', 'bone-house', 'To the crypt');
    expect([has(t, 'at', 'tu__voice', 't__v_crypt_vault'), has(t, 'knows', 'party', 'tu__told')]).toEqual([false, false]);
  });
  it('refused, asks once more when the company stands there again, and then no more', async () => {
    const t = await asked();
    await t.play('Give it no name', 'bone-house', 'vault');
    expect(t.journey.latest).toContain('Have you thought of somebody?');
    await t.play('Answer the voice', 'Give it no name');
    expect(has(t, 'at', 'tu__voice', 't__v_crypt_vault')).toBe(false);
  });
  it('is stilled by the words for the dead, and whoever it had the name of sleeps', async () => {
    const t = await asked('cleric');
    await t.play('Give it Nan Pell', ...GraveTable.up, ...night, ...GraveTable.down.slice(1), 'Say the words for the dead');
    expect(has(t, 'at', 'tu__voice', 't__v_crypt_vault')).toBe(false);
    await t.play(...GraveTable.up, 'To the smithy');
    expect(t.journey.latest).toContain('I have slept');
  });
});
