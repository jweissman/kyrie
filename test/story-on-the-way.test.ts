import { describe, expect, it } from 'bun:test';
import { GraveTable } from './support/grave-table';
import { OneCast as C } from './support/one-cast';

// A journey stops where a story begins to the company's face (OR-13852; StoryBegun), and the page there has the row
// for it. A led life was taken from the shop to the mine mouth by way of the green, where the smith hailed it about
// her word, and of the vault, where a boy was dying: it stopped at neither, and he was dead of being left before a
// page was shown.
describe('a journey past where a story begins', () => {
  it('stops where somebody of it is dying, and he may be sat down by', async () => {
    const t = await GraveTable.start(`Stage u "what waits under the church" of came-after at v_crypt_vault when v_homes(party) >= 1 {
      floor bound to v_crypt. neighbour bound to v_smith. }`);
    await t.play(...GraveTable.down, 'ledge', 'vault', ...GraveTable.up, 'To the church', 'Down to the crypt', 'Light a torch');
    await t.perform('travel:t__deep');
    expect([t.where(), t.where('tu__boy'), t.session.journeyed!.stopped]).toEqual(['t__v_crypt_vault', 't__v_crypt_vault', 'Is somebody there']);
    expect(GraveTable.rows(t).join('\n')).toContain('Talk to ');
    await t.play('Sit down by');
    expect(t.where('tu__boy')).toBe('t__v_crypt_vault');
  });
  it('stops where somebody of it calls to the company, once, and goes on by them after', async () => {
    const t = await C.start();
    await t.play(...C.once, ...C.again, '>t__v_shop');
    await t.perform('travel:t__v_crypt_bones');
    expect([t.where(), t.session.journeyed!.stopped]).toEqual(['t__v_green', 'Pernel calls to you from the forge']);
    expect(GraveTable.rows(t).join('\n')).toMatch(/Pernel|smithy/);
    await t.perform('travel:t__v_crypt_bones');
    expect(t.where()).toBe('t__v_crypt_bones');
  });
  it('and there offers to take up what he wants, but not in turn with what she had to tell him', async () => {
    const t = await C.start('one', `Objective v_tell when been(party, v_shop) toward v_smith "Tell {v_smith} about the fen.".`);
    await t.play(...C.once, ...C.again, '>t__v_shop');
    C.follow(t, 't__v_tell');
    await t.perform('travel:t__v_smithy');
    // What somebody there has spoken of, to be taken up before the rest (HeldLead.raised).
    const spoken = () => t.glance.acts.filter(a => a.weighs && a.choice.startsWith('follow:')).map(a => a.aim);
    const his = spoken();
    expect([t.where(), his.length]).toEqual(['t__v_green', 1]);
    C.follow(t, his[0]!);
    // Whatever other work stands beside the way on then (HeldLead.besides), it is never the one just put by.
    expect(spoken()).not.toContain('t__v_tell');
    expect(GraveTable.rows(t)).toContain('To the smithy');
  });
});
