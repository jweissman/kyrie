import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// A flame falls with whoever bears it (OR-11588), and that is one account: it is out while they are down, which the
// dark says, burns no further, and burns again once they are up. A mage's candle had half an hour left at 12:42; she
// fell, and it was "pitch dark" with no word of why; and at 1:18, in the same dark, "Your candle burns down to nothing"
// (impatient-presser-v3-10, P84-P103; OR-13156). An unlit adit, two of the company, a candle lit, its bearer down.
const adit = `
  Place adit "the old adit" is room underground. Initially Assert unlit(adit).
  Company party "You" of 2 at adit.
  Goal false.`;
const party = ['Alma', 'Bertil'].map(name => ({ name, raceId: 'human' as const, classId: 'warrior' as const }));
class Fallen {
  static hp(t: Tiny, who: number, hp: number): Tiny {
    const lease = t.campaign.creatureStore.acquire([t.campaign.readout.partyIds[who]!]);
    try { lease.creatures[0]!.state.hp = hp; lease.commit(lease.creatures); } finally { lease.release(); }
    t.campaign.refreshProjection();
    return t.look();
  }
  static told(t: Tiny): string[] { return (t.leaf.exchange?.lines ?? []).map(l => l.text); }
  static dark(t: Tiny): string | undefined { return t.screen.observed.find(o => o.id === 'darkness')?.text; }
}

describe('a light whose bearer falls', () => {
  it('is out while they are down, and the dark says whose it was', async () => {
    const t = await Tiny.start(adit, { party, horizon: ['belongings'], unread: true });
    await t.perform('light_item(t__party_1__torch)');
    expect(t.screen.expedition.light).toMatch(/^your torch, .* left/);
    Fallen.hp(t, 0, 0);
    expect(Fallen.dark(t))
      .toBe('You have fallen, and your torch is out. It is pitch dark. Without a light you can see nothing.');
    expect(t.screen.expedition.flame).toBeUndefined();
    expect(t.screen.expedition.light).toMatch(/^your torch, fallen and out with .* left/);
    const { light } = t.screen.expedition;
    for (let i = 0; i < 2; i++) {
      await t.perform('wait_hour');
      expect(Fallen.told(t)).not.toContain('Your torch gutters out.');
    }
    expect(t.screen.expedition.light).toBe(light);
    Fallen.hp(t, 0, 3);
    expect(Fallen.dark(t)).toBeUndefined();
    await t.perform('wait_hour');
    expect(Fallen.told(t)).toContain('Your torch gutters out.');
  });
  it('says so of a companion by name', async () => {
    const t = await Tiny.start(adit, { party, horizon: ['belongings'] });
    Fallen.hp(t, 0, 0);
    await t.perform('light_item(t__party_2__torch)');
    Fallen.hp(t, 1, 0);
    Fallen.hp(t, 0, 3);
    expect(Fallen.dark(t)).toStartWith('Bertil has fallen, and the torch is out. It is pitch dark.');
  });
});
