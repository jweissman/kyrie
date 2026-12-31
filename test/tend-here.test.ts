import { describe, expect, it } from 'bun:test';
import { PlaySession } from '../src/session/play-session';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { ScreenModel } from '../src/ui/screen-model';
import { SceneModel } from '../src/presentation/scene';
import type { CreatureStore } from '../src/creature-store';
import companies from '../data/campaigns/companies.json';
import type { CreatureGenerationContext } from '../src/content';
import type { Frame } from '../src/creation/protocol';
import { Runner } from '../src/cli/runner';
import { MenuTree } from '../src/frame/menu-tree';
import { PlaceMarks } from '../src/frame/place-marks';
import { Played } from './support/played';

// A hurt companion is tended where the company stands, by whatever of the company would mend them (play 9: the bard
// came out of a fight at half her strength, the herbs in the pack's book and the cleric's cure on her sheet, and the
// place offered neither: M17-88).
class Hurt {
  static async start() {
    const members = companies.companies.find(c => c.id === 'fellowship')!.members as CreatureGenerationContext[];
    return PlaySession.start('test/fixtures/march/serewater-march.campaign.json', 'serewater', NodeBundleSource.shared,
      members);
  }
  static wound(s: PlaySession, id: string, hp: number) {
    const lease = (s.campaign as unknown as { creatures: CreatureStore }).creatures.acquire([id]);
    try { lease.creatures[0]!.state.hp = hp; lease.commit(lease.creatures); } finally { lease.release(); }
  }
  static tending(s: PlaySession) {
    return SceneModel.build(ScreenModel.build(s.campaign)).you.filter(c => c.id.startsWith('mend:'));
  }
}

describe('a hurt companion', () => {
  it('is tended from the place: each cure and remedy the company has for them, by whoever would give it', async () => {
    const s = await Hurt.start();
    expect(Hurt.tending(s)).toEqual([]);
    const elen = ScreenModel.build(s.campaign).party.find(m => m.name === 'Elen')!;
    Hurt.wound(s, elen.id, 3);
    await Played.leg(s, 'wait');
    const [tend, ...others] = Hurt.tending(s);
    expect(others).toEqual([]);
    expect(tend).toMatchObject({ label: 'Tend yourself', note: 'badly hurt' });
    // Dori's drawn spells hold Cure Light Wounds since the draw by rank (srd-proving-cases.md, case 11).
    expect(tend!.children!.map(c => c.label)).toEqual(['Dori: cast Cure Light Wounds', 'Dori: cast Cure Minor Wounds',
      'Dori: use bandages', 'Dori: use healing herbs']);
    await Played.leg(s, tend!.children![0]!.command!);
    const after = ScreenModel.build(s.campaign).party.find(m => m.name === 'Elen')!;
    expect(after.hp).toBeGreaterThan(3);
    expect(Hurt.tending(s)[0]?.note ?? 'mended').not.toBe('badly hurt');
  }, 60000);
  // "Giles Hale: cast Cure Minor Wounds" said nothing of Joyce, near death, and no row of the page had the gold that
  // was on tending her (impatient-presser-v3-13, P149 to P151; OR-13638).
  it('is one row by their name, what mends them best said under it, with the gold of the aim that waits on it', async () => {
    const s = await Hurt.start(), who = ScreenModel.build(s.campaign).party.find(m => m.name === 'Elen')!;
    Hurt.wound(s, who.id, 1);
    await Played.leg(s, 'wait');
    const r = new Runner(s);
    r.said();
    const row = (waits: boolean) => {
      const leaf = structuredClone(r.leaf!), tend = leaf.glance!.acts.find(a => a.choice.startsWith('mend:'))!;
      if (waits) { Object.assign(tend, { continues: true, aspects: ['undertaking'] }); }
      const frame = { screen: ScreenModel.build(s.campaign), leaf } as Frame;
      const place = MenuTree.question(frame, { kind: 'place' }).place!, c = place.rows.find(x => x.id === tend.choice)!;
      // Drawn by whose hurt it is too: the page had drawn its title, "Dori: cast Cure Light Wounds", over those words.
      expect(place.depths![c.id]!.title).toBe(c.label);
      return [c.label, c.note, c.command === tend.command, PlaceMarks.tone(MenuTree.kept(frame), c)];
    };
    expect(row(false)).toEqual(['Tend yourself', 'Dori: cast Cure Light Wounds', true, undefined]);
    expect(row(true)).toEqual(['Tend yourself', 'Dori: cast Cure Light Wounds', true, 'gold']);
  }, 60000);
});
