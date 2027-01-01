import { describe, expect, it } from 'bun:test';
import { AwaitedStagings } from '../src/campaign/awaited-stagings';
import { TableDraws } from '../src/campaign/table-draws';
import { KyrTemplates } from '../src/world/kyr-template';
import { Village } from '../src/world/village';
import { GraveTable } from './support/grave-table';

// What waits under a village's church for a company that has been below and come home (village.kyrt's `under`;
// OR-13789, DR-628), as the author writes it: any situation that stands on the vault's own ground, drawn as the company
// stands on the crypt's steps, and one more after a second homecoming.
describe('what waits under the church', () => {
  it('is nothing on the first going-down, and one story of the table\'s after a homecoming', async () => {
    const t = await GraveTable.start(KyrTemplates.group(Village.template, 'under',
      { t: 'v', leader: 'v_keeper', below: 'v_keeper', called: 'v_smith', other: 'v_innkeeper', thread: '' }, 'under').join('\n  '));
    // Of what the village holds back, those alone that are drawn from a table: a story of its own asks none.
    const waits = () => AwaitedStagings.waiting(t.campaign).flatMap(r => r.asks ? [[r.id, r.asks.on]] : []);
    await t.play(...GraveTable.down);
    expect([TableDraws.drawn(t.campaign), waits()]).toEqual([[], [['tvunder', 'grave'], ['tvunderagain', 'grave']]]);
    await t.play(...GraveTable.up, 'To the church');
    expect(TableDraws.drawn(t.campaign)).toEqual([]);
    await t.play('Down to the crypt');
    expect(TableDraws.drawn(t.campaign).map(d => d.id)).toEqual(['tvunder']);
    expect(waits()).toEqual([['tvunderagain', 'grave']]);
    await t.play('bone-house', 'vault');
    // Whichever it was, somebody of it is there.
    expect(['voice', 'boy'].map(who => t.where(`tvunder__${who}`))).toContain('t__v_crypt_vault');
  });
});
