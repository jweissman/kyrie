import { describe, expect, it } from 'bun:test';
import { EngineHost } from '../web/engine/engine-host';
import type { Frame, Request } from '../src/creation/protocol';
import { SettingPort } from '../src/ports/setting-port';
import { CharacterSheets } from '../src/presentation/character-sheet';
import { ModuleWriter } from 'kyr-lang';

// The opening (the owner, 5 December): first a glancing introduction to the setting, so that a stray remark in play is
// not the first the player hears of the Realm, the jewels or the Mathematical Age; then the origin's own beats; then
// the moments of the life's forming, each a choice creation did not fix, written to the world as a fact the sheet
// reads back. The road meeting is no longer its spine.
describe('the opening', () => {
  it('tells the setting first, then forms the life, each answer a fact the sheet reads', async () => {
    const host = new EngineHost(() => undefined), ask = (r: Request) => host.handle(r) as Promise<Frame>;
    let frame = await ask({ kind: 'begin', campaign: 'world', seed: 'kite', origin: 'order', apart: true,
      party: [{ name: 'Aud', raceId: 'human', classId: 'warrior' }] } as Request);
    const told = frame.question!.opening!.told, intro = SettingPort.introduction;
    expect(intro.length).toBeGreaterThanOrEqual(3);
    expect(told.setting).toBe(intro.length);
    const said = told.beats.slice(0, intro.length).join(' ');
    for (const word of ['Thousand-Faceted Realm', 'Imbar', 'Nine jewels', 'Mathematical Age']) {
      expect(said).toContain(word);
    }
    expect(told.beats.slice(intro.length).join(' ')).toContain('letter');
    expect(told.moments?.map(m => m.id)).toEqual(['origin__form_trade', 'origin__form_bond', 'origin__form_mark']);
    const chosen = ['origin__form_trade_ledger', 'origin__form_bond_sister', 'origin__form_mark_doors'];
    const campaign = (host as unknown as { session: { campaign: import('../src/campaign/campaign').Campaign } })
      .session.campaign;
    for (let i = 0; i < 24 && frame.question?.focus.kind === 'opening'; i++) {
      const o = frame.question.opening!;
      const row = o.page.kind === 'meeting' ? o.rows.find(r => chosen.includes(r.command!))! : o.rows[0]!;
      frame = await ask({ kind: 'perform', command: row.command! } as Request);
    }
    expect(frame.question?.focus.kind).toBe('place');
    for (const fact of ['origin__formed_ledger', 'origin__formed_sister', 'origin__formed_doors']) {
      expect(campaign.world.test(ModuleWriter.call('knows', 'party', fact))).toBe(true);
    }
    const id = campaign.readout.creatures[0]!.id;
    const past = CharacterSheets.past(campaign, id);
    expect(past?.once).toBe("clerk at a merchant's ledger");
    expect(past?.lines).toContain('You count the doors of every room you enter.');
    // Settled once: offered no more.
    expect(campaign.offered().some(o => /form_/.test(o.id))).toBe(false);
  }, 120000);
});
