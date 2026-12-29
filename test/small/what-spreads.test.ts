import { describe, expect, it } from 'bun:test';
import { Runner } from '../../src/cli/runner';
import { TinyCrypt } from '../support/tiny-crypt';
import type { Tiny } from '../support/tiny';

const lit = 'Item lamp "a torch" is torch in party.';
const at = async (foe = 'badger', more = '') => {
  const t = await TinyCrypt.start({ foe }, ['warrior'], more);
  for (const [way, to] of [['lane', 'green'], ['shrine_door', 'shrine'], ['crypt_stair', 'crypt']]) {
    await t.perform(`go(t__${way === 'lane' ? way : `v_${way}`},t__v_${to})`); show(t);
  }
  return t;
};
const show = (t: Tiny) => {
  const said = new Runner(t.session).said();
  console.log(t.where(), said.scene.lines, '');
  console.log('  seen', t.screen.observed.map(o => o.text), 'fb', JSON.stringify(t.leaf?.feedback?.immediate?.map((x: {text: string}) => x.text)), JSON.stringify(t.leaf?.feedback?.observations?.map((x: {text: string}) => x.text)));
  console.log('  smoke', ['crypt', 'crypt_bones', 'crypt_vault', 'shrine', 'green'].map(p => t.world.number({ kind: 'call', name: 'strongAt', args: ['t__v_crypt_hassocks', 'smoke', `t__v_${p}`] })), t.world.number({ kind: 'call', name: 'watch', args: ['clock'] }), t.where('v_crypt_foe'), t.world.one('state', 't__v_crypt_hassocks'));
  if (0) console.log('   ', JSON.stringify(t.glance.acts.map(a => a.label)), t.campaign.offered().map(o => o.id).filter(o => !/^(put_item|unequip|light_item|wait_|equip)/.test(o)).join(' '));
};
describe('probe', () => {
  it('x', async () => {
    const t = await at('badger', lit);
    await t.perform('light_item(party,t__party_1__torch,torch,t__member_party_1)'); show(t);
    await t.perform('burn(t__v_crypt_hassocks)'); show(t);
    await t.perform('go(t__v_crypt_stair,t__v_shrine)'); show(t);
    await t.perform('change_thing(party,t__v_crypt_lid_shut,t__v_crypt_lid,t__raised,t__shut)' + '').catch(e => console.log(String(e))); show(t);
    await t.perform('wait'); show(t); await t.perform('wait'); show(t);
    await t.perform('go(t__v_crypt_stair,t__v_crypt)'); show(t);
  });
});
