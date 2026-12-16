import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Tiny } from './support/tiny';
import { PlayTool } from '../src/cli/play-tool';
import { EngineHost } from '../web/engine/engine-host';
import type { Frame } from '../src/creation/protocol';
import { Journey } from '../src/session/journey';
import type { PlaySession } from '../src/session/play-session';
import './support/hosts-let-go';

// BRIEF §5D's last proof: a non-Westernesse scenario coexists with a Westernesse campaign in one process. The allotment
// society (test/fixtures/boundary/allotment.kyr, on the kernel alone) and a life in the reference country (s0), begun
// and played in turn in one process: neither's world, receipts or canon reaches the other, and each plays as it would
// alone (campaign isolation, AGENTS.md's standing rulings).
const kyr = readFileSync(join(import.meta.dir, 'fixtures/boundary/allotment.kyr'), 'utf8');
const canon = /^(imbar|dun_ri)$|^plane_(fire|water|air|earth)/;

const society = () => Tiny.start(kyr, { own: true, currency: 'pound', night: 'none', horizon: [],
  party: [{ name: 'Robin Ashe', raceId: 'human', classId: 'commoner', outfit: 'own' }] });
const westernesse = async () =>
  (await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/warrior/Wenna']))).journey;

describe('a scenario of its own beside a Westernesse life, in one process', () => {
  it('keeps each to itself: each, played among the other, is the game it is alone', async () => {
    const alone = await society();
    await alone.play('To the plots', 'Talk to Stan Mullery', 'Ask Stan Mullery about plot 14', 'Take your leave');
    const westAlone = await westernesse();
    // Re-pinned on purpose: OR-8722's rename in the library's Common (Oakhythe is Streamhold).
    await westAlone.play('To the landing at Streamhold', 'To Finnan\'s house');

    const allotment = await society(), west = await westernesse();
    await allotment.play('To the plots');
    await west.play('To the landing at Streamhold');
    await allotment.play('Talk to Stan Mullery', 'Ask Stan Mullery about plot 14');
    await west.play('To Finnan\'s house');
    await allotment.play('Take your leave');

    expect(allotment.journey.session.canonical()).toBe(alone.journey.session.canonical());
    expect(west.session.canonical()).toBe(westAlone.session.canonical());
    expect(allotment.journey.session.receipts.length).toBe(alone.journey.session.receipts.length);
    // The society holds nothing of the canon's, and the Westernesse life keeps its own.
    expect(allotment.campaign.module.entities.map(e => e.id).filter(id => canon.test(id))).toEqual([]);
    expect(allotment.campaign.installed).toEqual(['t']);
    expect(west.campaign.module.entities.some(e => canon.test(e.id))).toBe(true);
  }, 90000);
});

// BRIEF.md §11.6, the portable platform: the shipped non-Westernesse scenario (data/campaigns/tethys.campaign.json,
// the door's second world) through the one public lifecycle every client plays by (platform-separation.md: install →
// create or resume → frame → submit → receipt and frame → checkpoint), the engine host's own requests as the page
// sends them: its setting asked, a life begun with the company its author made, its frame's rows pressed by their
// words, its receipts kept, its checkpoint taken up again in another host as the same game, and played on. No canon
// is installed in it. test/small/boundary-tethys plays the fixture's expedition on the fragment harness; this is the
// campaign a player opens (here, beside the coexistence, not in test/small: the spec files that start a whole world
// are held to a count). The exit instrument (scripts/health/exit.ts) reads this spec for condition 6.
const campaign = 'data/campaigns/tethys.campaign.json';
const rows = (f: Frame) => f.question?.place?.rows ?? [];
const press = (host: EngineHost, f: Frame, label: string) => {
  const row = rows(f).find(r => r.label === label);
  expect(row?.command, `${label} among ${rows(f).map(r => r.label).join(' | ')}`).toBeDefined();
  return host.handle({ kind: 'perform', command: row!.command! }) as Promise<Frame>;
};
const session = (host: EngineHost) => (host as unknown as { session: PlaySession }).session;
describe('Tethys through the public lifecycle', () => {
  it('is begun, played, kept and taken up again as the same game, with no canon installed', async () => {
    const host = new EngineHost(() => undefined);
    const setting = await host.handle({ kind: 'setting', campaign }) as { title: string; party: never[] };
    expect(setting.title).toBe('Tethys: The Ship That Answered');
    let frame = await host.handle({ kind: 'begin', campaign, seed: 'halcyon', party: setting.party }) as Frame;
    expect(frame.screen.place.name).toBe('Halcyon\'s docking ring');
    const c = session(host).campaign;
    expect(c.installed).toEqual(['halcyon']);
    expect(c.module.entities.map(e => e.id).filter(id => canon.test(id))).toEqual([]);
    // Nor Imbar's sun nor its gold (boundary-leaks' L3 and L4, repaired on the platform and taken up by the scenario
    // it ships: OR-9220): a sealed station keeps no night to wait for, and the purse holds credits.
    expect(Journey.of(session(host), false).choices().map(x => x.label).filter(l => /until dark|first light/i.test(l)))
      .toEqual([]);
    expect(c.module.entities.find(e => e.id === 'gold')?.name).toBe('credit');
    // Submitted by the words the frame offers; a receipt kept for it, and the next frame its consequence.
    frame = await press(host, frame, 'To the station concourse');
    expect(frame.screen.place.name).toBe('the station concourse');
    const receipts = await host.handle({ kind: 'receipts' }) as unknown[];
    expect(receipts.length).toBeGreaterThan(0);
    // Kept as the page keeps it, and taken up again in another host: the same game, and it goes on.
    const saved = await host.handle({ kind: 'checkpoint' }) as string;
    const again = new EngineHost(() => undefined);
    const resumed = await again.handle({ kind: 'resume', saved }) as Frame;
    expect(resumed.screen.place.name).toBe('the station concourse');
    expect(rows(resumed).map(r => r.label)).toEqual(rows(frame).map(r => r.label));
    expect(session(again).canonical()).toBe(session(host).canonical());
    const back = await press(again, resumed, 'To Halcyon\'s docking ring');
    expect(back.screen.place.name).toBe('Halcyon\'s docking ring');
    expect(session(again).campaign.module.entities.map(e => e.id).filter(id => canon.test(id))).toEqual([]);
  }, 60000);
});
