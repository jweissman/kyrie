import { describe, expect, it } from 'bun:test';
import { Creation } from '../../web/engine/creation';
import { EngineForesight } from '../../web/engine/engine-foresight';
import { EngineCreation } from '../../web/engine/engine-creation';
import { EngineStarts } from '../../web/engine/engine-starts';
import { ReaderOpening } from '../../web/reader/reader-opening';
import { Circumstances } from '../../src/creation/circumstances';
import { CreationFlow } from '../../src/creation/creation-flow';
import type { Member, Setting } from '../../src/creation/protocol';

// How a new life begins (OR-10895; the owner, 28 December: "Get rid of oubliette opening (ideally: it stays but is
// gated by perks)"; DR-376): where its reason for coming has it, on the way into its town; and in the oubliette under
// the mill only where the player took the perk that means it. "These debt openings have got to go" (6 December) holds.
const drawn = async (seed: string): Promise<Setting> => {
  const creation = new Creation(), made = new EngineCreation();
  return new EngineForesight(creation, made, new EngineStarts(creation, () => undefined)).drawn(seed);
};
const begin = (r: Setting, seed: string, party: Member[]) => EngineStarts.at({ campaign: Creation.generated, seed,
  party, origin: r.origins![0]!.id } as Parameters<typeof EngineStarts.at>[0]);
describe('how a new life of the reference game begins', () => {
  it('is on the way into its town, whatever its calling and its name, never on the debt', async () => {
    const setting = await drawn('s0');
    // The perk is offered here as everywhere (OR-153), and it alone begins a life elsewhere than its reason would.
    expect(Object.keys(setting.begun ?? {})).toEqual(['condemned']);
    expect(begin(setting, 's0', setting.party)?.opening).toBeUndefined();
    const reasons = new Set<string>();
    for (const classId of ['warrior', 'mage', 'monk', 'thief', 'ranger'] as const) {
      for (const standing of [undefined, 'commoner', 'aristocrat']) {
        const m = { ...setting.party[0]!, classId, ...standing ? { standing } : {} } as Member;
        const open = Circumstances.fitting(setting, m).map(o => o.id);
        expect([classId, standing, open.length > 0]).toEqual([classId, standing, true]);
        open.forEach(id => reasons.add(id));
      }
    }
    expect(setting.origins!.map(o => o.id)).toContain('debt');
    expect(reasons).not.toContain('debt');
    expect(reasons.size).toBeGreaterThan(2);
  }, 60000);
});
describe('the condemned', () => {
  it('is chosen, never dealt, and begins and is told in the oubliette', async () => {
    const setting = await drawn('kite'), catalog = Creation.catalog(), one = setting.party[0]!;
    const flow = new CreationFlow(setting, catalog, one);
    expect(flow.steps().find(s => s.id === 'perk')!.cards.map(c => c.id)).toContain('condemned');
    const dealt = Array.from({ length: 60 }, (_, i) => new CreationFlow(setting, catalog,
      { ...one, perk: undefined, name: `Name ${i}` }).member.perk);
    expect(new Set(dealt).size).toBeGreaterThan(3);
    expect(dealt).not.toContain('condemned');
    flow.choose('perk', 'condemned');
    expect(begin(setting, 'kite', [flow.member])?.opening).toBe('oubliette');
    expect(begin(setting, 'kite', [{ ...flow.member, perk: 'haggler' }])?.opening).toBeUndefined();
    // Told the dark it begins in as it sets out, not the road its reason would have brought it by (OR-8021).
    const origin = setting.origins![0]!.id, told = ReaderOpening.told(setting, origin, 'condemned');
    expect([told?.title, told?.dark]).toEqual(['The mill at the ford', true]);
    expect(told!.beats.at(-1)).toStartWith('\'Wake up!\'');
    expect(ReaderOpening.told(setting, origin, 'haggler')?.dark).toBeUndefined();
  }, 60000);
});
